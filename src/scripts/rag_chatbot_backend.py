"""
rag_chatbot_backend.py  (ChromaDB version)
==========================================
Simple RAG chatbot that reads a PDF — text, tables, and images —
and lets you chat with it. Identifies IPs, vehicle IDs (VINs),
and phone numbers automatically.

Vector store: ChromaDB (persists to ./chroma_db, survives restarts,
and stores the chunk text + entities alongside the vectors).

OCR pipeline (tries in order, uses first that works):
  1. GLM-OCR via Z.AI API  (set ZAI_API_KEY — best quality, $0.03/M tokens)
  2. GLM-OCR via local Ollama  (ollama pull glm-ocr)
  3. LLaVA via Ollama  (ollama pull llava — offline fallback)

INSTALL:
  pip install flask flask-cors pymupdf pdfplumber numpy requests pillow chromadb

RUN:
  python rag_chatbot_backend.py    # http://localhost:8000
"""

from __future__ import annotations
import io, re, uuid, os, base64, json
import requests
import fitz          # PyMuPDF
import pdfplumber
import chromadb
from flask import Flask, request, jsonify
from flask_cors import CORS

# ── config ────────────────────────────────────────────────────────────────
OLLAMA        = "http://localhost:11434"
EMBED_MODEL   = "nomic-embed-text"
CHAT_MODEL    = "llama3"
OLLAMA_OCR    = "glm-ocr"          # try this first in Ollama
OLLAMA_VISION = "llava"            # fallback vision model
ZAI_API_KEY   = os.getenv("ZAI_API_KEY", "")
ZAI_BASE      = "https://api.z.ai/v1"
MAX_IMGS      = 10
CHUNK_SIZE    = 700
CHUNK_OVERLAP = 120

# persistent vector DB (creates ./chroma_db on first run)
CHROMA   = chromadb.PersistentClient(path="./chroma_db")
SESSIONS: dict[str, dict] = {}     # fast in-memory cache; rebuilt from Chroma on miss

# ── entity patterns ───────────────────────────────────────────────────────
IP_RE    = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
VIN_RE   = re.compile(r"\b[A-HJ-NPR-Z0-9]{17}\b")       # ISO 3779 VIN
PHONE_RE = re.compile(r"(\+?\d[\d\s().\-]{7,}\d)")

def extract_entities(text: str) -> dict:
    raw_ips = IP_RE.findall(text)
    valid_ips = [ip for ip in raw_ips
                 if all(0 <= int(o) <= 255 for o in ip.split("."))]
    phones = [re.sub(r"[.\s]+$", "", p.strip())          # tidy trailing junk
              for p in PHONE_RE.findall(text)
              if p.strip() not in raw_ips
              and 8 <= len(re.sub(r"\D", "", p)) <= 15]    # sane digit count
    vins = VIN_RE.findall(text.upper())
    return {
        "ip":    sorted(set(valid_ips)),
        "vin":   sorted(set(vins)),
        "phone": sorted(set(phones)),
    }

# ── GLM-OCR / vision calls ────────────────────────────────────────────────
def _b64(img_bytes: bytes) -> str:
    return base64.b64encode(img_bytes).decode()

def ocr_via_zai_api(img_bytes: bytes) -> str | None:
    if not ZAI_API_KEY:
        return None
    try:
        payload = {
            "model": "glm-ocr",
            "messages": [{"role": "user", "content": [
                {"type": "image_url",
                 "image_url": {"url": f"data:image/png;base64,{_b64(img_bytes)}"}},
                {"type": "text",
                 "text": "Extract ALL text from this image. Preserve table "
                         "structure in Markdown. Include every number and identifier."}
            ]}],
            "max_tokens": 2048,
        }
        r = requests.post(f"{ZAI_BASE}/chat/completions", json=payload,
                          headers={"Authorization": f"Bearer {ZAI_API_KEY}"}, timeout=60)
        return r.json()["choices"][0]["message"]["content"].strip()
    except Exception:
        return None

def ocr_via_ollama(img_bytes: bytes, model: str) -> str | None:
    try:
        r = requests.post(f"{OLLAMA}/api/generate", json={
            "model": model,
            "prompt": "Extract ALL text from this image. Preserve tables. "
                      "Include every number, ID, and code.",
            "images": [_b64(img_bytes)], "stream": False,
        }, timeout=120)
        return r.json().get("response", "").strip() or None
    except Exception:
        return None

def ocr_image(img_bytes: bytes) -> str:
    for fn in (ocr_via_zai_api,
               lambda b: ocr_via_ollama(b, OLLAMA_OCR),
               lambda b: ocr_via_ollama(b, OLLAMA_VISION)):
        out = fn(img_bytes)
        if out:
            return out
    return ""

# ── PDF parsing ───────────────────────────────────────────────────────────
def parse_pdf(pdf_bytes: bytes) -> tuple[str, list[str], list[str]]:
    """Returns (raw_text, table_texts, image_ocr_texts)."""
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    raw_text = "\n".join(page.get_text() for page in doc)

    img_texts = []
    for page in doc:
        for img_info in page.get_images(full=True):
            if len(img_texts) >= MAX_IMGS:
                break
            try:
                ocr = ocr_image(doc.extract_image(img_info[0])["image"])
                if ocr:
                    img_texts.append(f"[Image OCR]\n{ocr}")
            except Exception:
                pass
    doc.close()

    table_texts = []
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                for table in page.extract_tables():
                    if not table:
                        continue
                    rows = []
                    for i, row in enumerate(table):
                        cells = [str(c or "").strip() for c in row]
                        rows.append("| " + " | ".join(cells) + " |")
                        if i == 0:
                            rows.append("|" + "---|" * len(cells))
                    table_texts.append("[Table]\n" + "\n".join(rows))
    except Exception:
        pass

    return raw_text, table_texts, img_texts

# ── chunking + embedding ──────────────────────────────────────────────────
def chunk(text: str) -> list[str]:
    text = re.sub(r"\s*\n\s*\n+", "\n\n", text)
    out, i = [], 0
    while i < len(text):
        out.append(text[i:i + CHUNK_SIZE].strip())
        i += CHUNK_SIZE - CHUNK_OVERLAP
    return [c for c in out if c]

def embed(text: str) -> list[float] | None:
    try:
        r = requests.post(f"{OLLAMA}/api/embeddings",
                          json={"model": EMBED_MODEL, "prompt": text}, timeout=60)
        return r.json().get("embedding")
    except Exception:
        return None

# ── Chroma store + session handling ───────────────────────────────────────
def store_in_chroma(sid: str, chunks: list[str], entities: dict) -> int:
    """Embed chunks and store them (with text + entities) in a Chroma collection."""
    col = CHROMA.get_or_create_collection(
        name=f"case_{sid}",
        metadata={"entities": json.dumps(entities)})   # entities persist too
    ids, docs, vecs = [], [], []
    for i, c in enumerate(chunks):
        v = embed(c)
        if v:                                  # skip chunks whose embedding failed
            ids.append(f"c{i}"); docs.append(c); vecs.append(v)
    if vecs:
        col.add(ids=ids, documents=docs, embeddings=vecs)
    return len(vecs)

def get_session(sid: str) -> dict | None:
    """Return a session from memory, or rebuild it from the persisted Chroma collection."""
    if sid in SESSIONS:
        return SESSIONS[sid]
    try:
        col = CHROMA.get_collection(f"case_{sid}")     # raises if it doesn't exist
        got = col.get()
        sess = {
            "id": sid,
            "chunks": got["documents"],
            "entities": json.loads(col.metadata.get("entities", "{}")),
        }
        SESSIONS[sid] = sess
        return sess
    except Exception:
        return None

def retrieve(session: dict, query: str, k: int = 4) -> list[str]:
    """Vector search via Chroma; lexical fallback if embeddings/Chroma unavailable."""
    sid, chunks = session["id"], session["chunks"]
    q_vec = embed(query)
    if q_vec:
        try:
            col = CHROMA.get_collection(f"case_{sid}")
            n = min(k, col.count() or k)
            res = col.query(query_embeddings=[q_vec], n_results=n)
            docs = res["documents"][0]
            if docs:
                return docs
        except Exception:
            pass
    # lexical fallback
    qt = set(re.findall(r"\w+", query.lower()))
    return sorted(chunks,
        key=lambda c: len(qt & set(re.findall(r"\w+", c.lower()))),
        reverse=True)[:k]

# ── LLM answer ────────────────────────────────────────────────────────────
def answer(question: str, ctx: list[str]) -> str:
    context = "\n---\n".join(ctx)
    prompt = (
        "You are a document analyst. Answer using ONLY the context below. "
        "If the answer is not there, say so. Use tables and image text too.\n\n"
        f"CONTEXT:\n{context}\n\nQUESTION: {question}\n\nANSWER:"
    )
    try:
        r = requests.post(f"{OLLAMA}/api/generate",
                          json={"model": CHAT_MODEL, "prompt": prompt, "stream": False},
                          timeout=120)
        return r.json().get("response", "").strip() or "(no response from LLM)"
    except Exception:
        return f"(LLM offline) Most relevant passage:\n\n{ctx[0] if ctx else 'none'}"

# ── Flask API ─────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)

@app.post("/upload")
def upload():
    if "file" not in request.files:
        return jsonify({"error": "no file"}), 400
    pdf_bytes = request.files["file"].read()
    try:
        raw_text, table_texts, img_texts = parse_pdf(pdf_bytes)
    except Exception as e:
        return jsonify({"error": f"PDF parse failed: {e}"}), 400

    combined = "\n\n".join(([raw_text] if raw_text.strip() else []) + table_texts + img_texts)
    chunks   = chunk(combined)
    entities = extract_entities(combined)

    sid = uuid.uuid4().hex[:12]
    stored = store_in_chroma(sid, chunks, entities)
    SESSIONS[sid] = {"id": sid, "chunks": chunks, "entities": entities}

    return jsonify({
        "session_id":  sid,
        "chunks":      len(chunks),
        "stored_vectors": stored,
        "tables":      len(table_texts),
        "images_ocrd": len(img_texts),
        "entities":    entities,
    })

@app.post("/chat")
def chat():
    body     = request.get_json(force=True)
    sid      = body.get("session_id")
    question = (body.get("message") or "").strip()
    session  = get_session(sid)
    if not session:
        return jsonify({"error": "unknown session — upload a PDF first"}), 400
    if not question:
        return jsonify({"error": "empty message"}), 400
    return jsonify({"reply": answer(question, retrieve(session, question))})

if __name__ == "__main__":
    print("RAG chatbot  →  http://localhost:8000")
    print(f"GLM-OCR API  : {'active' if ZAI_API_KEY else 'no key — using Ollama'}")
    print("Vector store : ChromaDB (./chroma_db, persistent)")
    app.run(port=8000)
