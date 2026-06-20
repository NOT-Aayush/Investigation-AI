import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Records from "./pages/Records";
import Settings from "./pages/Settings";
import NavBar from "./components/NavBar";
import './css/App.css'
import Logs from "./pages/Logs";

function App() {
  return (
    <div className="app-layout">
      <NavBar />

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Home />} />
          {/* Not yet linked in the navbar — still under active development */}
          <Route path="/logs" element={<Logs />} />
          <Route path="/records" element={<Records />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
