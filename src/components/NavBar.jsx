import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { FiMenu, FiX, FiSearch } from "react-icons/fi";
import "../css/NavBar.css";

function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
        <span className="brand-mark">
          <FiSearch />
        </span>
        <span className="brand-text">
          Investigation<span className="brand-accent">Panel</span>
        </span>
      </Link>

      <button
        className="navbar-toggle"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        onClick={() => setMenuOpen((v) => !v)}
      >
        {menuOpen ? <FiX /> : <FiMenu />}
      </button>

      <div className={menuOpen ? "navbar-links open" : "navbar-links"}>
        <Link
          to="/"
          className={location.pathname === "/" ? "nav-link active" : "nav-link"}
          onClick={() => setMenuOpen(false)}
        >
          Investigate
        </Link>
      </div>
    </nav>
  );
}

export default NavBar;
