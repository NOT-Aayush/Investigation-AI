import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { FiSearch, FiAlertTriangle, FiPaperclip } from "react-icons/fi";
import "../css/Reportbox.css";

const formatTime = (ts) =>
  new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const EmptyState = () => (
  <div className="report-placeholder">
    <div className="placeholder-icon">
      <FiSearch />
    </div>
    <h2>Start your investigation</h2>
    <p>
      Attach evidence on the left, then ask a question below to get started.
    </p>
  </div>
);

const TypingIndicator = () => (
  <div className="message-row assistant">
    <div className="avatar assistant-avatar">
      <FiSearch />
    </div>
    <div className="bubble assistant-bubble typing-bubble">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  </div>
);

const Message = ({ message }) => {
  const isUser = message.role === "user";
  const isError = message.status === "error";

  return (
    <div className={isUser ? "message-row user" : "message-row assistant"}>
      {!isUser && (
        <div className={isError ? "avatar assistant-avatar error" : "avatar assistant-avatar"}>
          {isError ? <FiAlertTriangle /> : <FiSearch />}
        </div>
      )}

      <div className="bubble-stack">
        {!!message.files?.length && (
          <div className="attachment-chips">
            {message.files.map((f, i) => (
              <span className="attachment-chip" key={i}>
                <FiPaperclip /> {f.name}
              </span>
            ))}
          </div>
        )}

        <div
          className={
            isUser
              ? "bubble user-bubble"
              : isError
              ? "bubble assistant-bubble error-bubble"
              : "bubble assistant-bubble"
          }
        >
          {isUser ? (
            <p className="user-text">{message.content}</p>
          ) : (
            <div className="markdown-body">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        <span className={isUser ? "msg-time user-time" : "msg-time"}>
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
};

const Reportbox = ({ messages, loading }) => {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading]);

  return (
    <div className="report-box" ref={scrollRef}>
      {messages.length === 0 && !loading ? (
        <EmptyState />
      ) : (
        <div className="message-list">
          {messages.map((m) => (
            <Message key={m.id} message={m} />
          ))}
          {loading && <TypingIndicator />}
        </div>
      )}
    </div>
  );
};

export default Reportbox;
