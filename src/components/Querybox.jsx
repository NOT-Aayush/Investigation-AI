import { useRef, useState } from "react";
import "../css/Querybox.css";
import { FiPaperclip, FiSend } from "react-icons/fi";

const Querybox = ({ setFiles, onSubmit, loading }) => {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const [input, setInput] = useState("");

  const handleChange = (e) => {
    setInput(e.target.value);
    const ta = textareaRef.current;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 150) + "px";
  };

  const handleSubmit = async () => {
    if (loading) return;
    if (!input.trim()) return;
    await onSubmit(input);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "24px";
  };

  const handleFiles = (e) => {
    const newFiles = Array.from(e.target.files);
    setFiles((prev) => [...(prev || []), ...newFiles]);
    e.target.value = "";
  };

  return (
    <div className="chat-box">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden-file-input"
        onChange={handleFiles}
      />

      <button
        type="button"
        className="icon-btn"
        onClick={() => fileInputRef.current?.click()}
        aria-label="Attach evidence files"
      >
        <FiPaperclip />
      </button>

      <textarea
        rows={1}
        disabled={loading}
        ref={textareaRef}
        className="input-box"
        placeholder="Ask about the evidence..."
        value={input}
        onChange={handleChange}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
        }}
      />

      <button
        type="button"
        disabled={loading || !input.trim()}
        className="icon-btn submit-btn"
        onClick={handleSubmit}
        aria-label="Send message"
      >
        {loading ? <div className="spinner" /> : <FiSend />}
      </button>
    </div>
  );
};

export default Querybox;
