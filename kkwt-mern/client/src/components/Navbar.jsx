import { NavLink, Link } from "react-router-dom";
import UserNavBadge from "./UserNavBadge";

export default function Navbar({ variant = "light", user, cartCount = 0 }) {
  const isPlum = variant === "plum";

  return (
    <header className={`navbar ${isPlum ? "navbar-plum navbar-centered-logo" : "navbar-light"}`}>
      {isPlum && <div className="nav-spacer" />}

      <Link to="/" className="brand-logo">
        <img
          src="/images/logo.png"
          alt="KKWT Logo"
          className="logo-img"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <span>KKWT</span>
      </Link>

      <nav className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/shop">Shop{cartCount > 0 ? ` (${cartCount})` : ""}</NavLink>

        <UserNavBadge user={user} variant={isPlum ? "white" : "plum"} />
      </nav>
    </header>
  );
}