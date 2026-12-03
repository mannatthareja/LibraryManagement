import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="ml-0!">
      <div className="footer-container">
        <div>
          <h3>LibBrigade</h3>
          <p>University Library Management System</p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <Link to="/"> Home </Link>
          <Link to="/#library-info">Library Info</Link>
          <Link to="/#contact">Contact</Link>
        </div>
        <div>
          <h4>Library</h4>
          <p>Central Library, University Campus</p>
          <p>Mon-Sat: 8:00 AM-8:00 PM</p>
        </div>
      </div>
      <div className="copyright">© 2026 LibBrigade. All rights reserved.</div>

    </footer>
  );
}
