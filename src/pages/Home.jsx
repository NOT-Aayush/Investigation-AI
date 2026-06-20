import { useState, useCallback } from "react";
import Querybox from "../components/Querybox";
import Reportbox from "../components/Reportbox";
import EvidencePanel from "../components/EvidencePanel";
import { investigate } from "../api/investigation";
import "../css/Home.css";

let nextId = 1;
const makeId = () => nextId++;

const Home = () => {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const [messages, setMessages] = useState([]);

  const handleInvestigate = useCallback(
    async (prompt) => {
      const userMessage = {
        id: makeId(),
        role: "user",
        content: prompt,
        files: files.map((f) => ({ name: f.name, size: f.size })),
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setLoading(true);

      try {
        const result = await investigate(prompt, files);
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: "assistant",
            content: result.data,
            status: "ok",
            timestamp: Date.now(),
          },
        ]);
      } catch (error) {
        console.error(error);
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: "assistant",
            content:
              "Investigation failed. The evidence server may be offline, or the request couldn't be processed. Please try again.",
            status: "error",
            timestamp: Date.now(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [files]
  );

  return (
    <div className="home-page">
      <EvidencePanel files={files} setFiles={setFiles} />

      <div className="chat-column">
        <Reportbox messages={messages} loading={loading} />
        <Querybox setFiles={setFiles} onSubmit={handleInvestigate} loading={loading} />
      </div>
    </div>
  );
};

export default Home;
