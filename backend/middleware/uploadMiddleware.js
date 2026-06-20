import fs from "fs";
import path from "path";
import multer from "multer";

// Resolve uploads/ relative to project root (parent of backend/), not CWD —
// otherwise the path depends on where `node` was launched.
const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Strip path separators, null bytes, and leading dots. Multer does not do
// this for us — a hostile client could send "../../etc/passwd" as originalname.
const safeName = (name) =>
    path
        .basename(name)
        .replace(/[\x00-\x1f<>:"/\\|?*]/g, "_")
        .replace(/^\.+/, "_")
        .slice(0, 200) || "file";

const ALLOWED_EXT = new Set([
    "pdf", "docx", "xlsx", "csv", "txt",
    "jpg", "jpeg", "png",
]);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) =>
        cb(null, `${Date.now()}-${safeName(file.originalname)}`),
});

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).slice(1).toLowerCase();
    if (ALLOWED_EXT.has(ext)) {
        cb(null, true);
    } else {
        cb(null, false); // silently drop; processEvidence already ignores unknowns
    }
};

export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 25 * 1024 * 1024, // 25 MB per file
        files: 5,
    },
});
