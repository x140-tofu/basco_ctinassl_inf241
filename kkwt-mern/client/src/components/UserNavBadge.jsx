import { Link } from "react-router-dom";

export default function UserNavBadge({ user, variant = "plum" }) {
  if (!user) {
    return (
      <Link
        to="/signup"
        className={`pill-btn ${variant === "white" ? "btn-white" : "btn-plum"}`}
      >
        Sign Up
      </Link>
    );
  }

  const label = user.displayName?.trim() || user.username;

  return (
    <Link
      to="/profile"
      className={`nav-user-badge ${variant === "white" ? "on-dark" : ""}`}
      title="Go to Profile"
    >
      <div className="nav-user-avatar">
        {user.profileImage ? (
          <img src={user.profileImage} alt={label} />
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="8" r="4.2" />
            <path d="M4.5 20.5c0-4.1 3.4-7.5 7.5-7.5s7.5 3.4 7.5 7.5" />
          </svg>
        )}
      </div>
      <span className="nav-user-name">{label}</span>
    </Link>
  );
}