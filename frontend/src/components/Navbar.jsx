import { Link, NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="navbar">    
      <div className="navbar-container">
        <Link to="/" className="brand">
          <img src="/assets/images/logo.png" alt="LibBrigade Logo" />
          <div className="brand-text">
            <h2>LibBrigade</h2>
            <p>University Library Portal</p>
          </div>
        </Link>
        <nav className="navigation flex-wrap justify-center">
          <NavLink to="/" end>Home</NavLink>
          <Link to="/#library-info">Library Info</Link>
          <Link to="/#contact">Contact</Link>
          <Link to="/login" className="login-button"> Login </Link>
        </nav>
      </div>
    </header>
  );
}
