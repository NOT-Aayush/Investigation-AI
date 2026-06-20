import { useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiFile,
  FiImage,
  FiVideo,
  FiFileText,
  FiFolder,
  FiX
} from "react-icons/fi";

import "../css/EvidencePanel.css";

const getIcon = (file) => {
  const ext = file.name.split(".").pop().toLowerCase();

  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext))
    return <FiImage />;

  if (["mp4", "avi", "mkv", "mov"].includes(ext))
    return <FiVideo />;

  if (["pdf", "doc", "docx", "txt"].includes(ext))
    return <FiFileText />;

  return <FiFile />;
};

const formatSize = (size) => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024)
    return `${(size / 1024).toFixed(1)} KB`;

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const EvidencePanel = ({ files, setFiles }) => {
  const [collapsed, setCollapsed] = useState(false);

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className={collapsed ? "evidence-panel collapsed" : "evidence-panel"}>
      <div className="evidence-header">
        {!collapsed && (
          <span className="evidence-title">
            <FiFolder /> Evidence
            {files.length > 0 && <span className="evidence-count">{files.length}</span>}
          </span>
        )}
        <button
          className="collapse-btn"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand evidence panel" : "Collapse evidence panel"}
        >
          {collapsed ? <FiChevronRight /> : <FiChevronLeft />}
        </button>
      </div>

      <div className="evidence-list">
        {files.length === 0 && !collapsed && (
          <p className="evidence-empty">No files attached yet. Use the paperclip in the message box to add evidence.</p>
        )}

        {files.map((file, index) => (
          <div key={`${file.name}-${index}`} className="file-card" title={file.name}>
            <div className="file-icon">{getIcon(file)}</div>

            {!collapsed && (
              <>
                <div className="file-info">
                  <p>{file.name}</p>
                  <small>{formatSize(file.size)}</small>
                </div>

                <button
                  className="remove-btn"
                  onClick={() => removeFile(index)}
                  aria-label={`Remove ${file.name}`}
                >
                  <FiX />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default EvidencePanel;
