import { Link } from "react-router-dom";
import announcements from "../data/announcements";

function AnnouncementList({ items }) {
  if (!items.length) return <p className="empty-message">There are no library announcements at the moment.</p>;
  return items.map(({ id, title, message, date }) => (
    <article key={id} className="announcement-item">
      <h3>{title}</h3>
      <p>{message}</p>
      <time dateTime={date} className="announcement-time">
        {new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
          day: "numeric", month: "short", year: "numeric",
        })}
      </time>
    </article>
  ));
}

export default function LandingPage() {
  return (
    <div className="page-layout public-page-layout grid! grid-cols-1! lg:grid-cols-[260px_minmax(0,1fr)]!">
      <aside className="sidebar order-last block! min-h-0! w-full! lg:order-first">
        <div className="sidebar-section">
          <div className="sidebar-title">
            <h3>ANNOUNCEMENTS</h3>
            <span>📢</span>
          </div>
          <div className="announcement-list"><AnnouncementList items={announcements.slice(0, 3)} /></div>

          <a href="#announcements" className="sidebar-view-button block text-center">
            View All →
          </a>
        </div>

        <div className="sidebar-section quick-links-section">
          <div className="sidebar-title">
            <h3>QUICK LINKS</h3>
            <span>🔗</span>
          </div>

          <div className="quick-links">
            <a href="#library-timings">
              <span>◷</span>
              Library Timings
            </a>

            <a href="#library-info">
              <span>🛡</span>
              Rules & Policies
            </a>

            <a href="#catalog">
              <span>📖</span>
              Library Catalog
            </a>

            <a href="#library-info">
              <span>ⓘ</span>
              About Library
            </a>

            <a href="#contact">
              <span>☎</span>
              Contact Us
            </a>

            <a href="#contact">
              <span>?</span>
              Help / Support
            </a>
          </div>
        </div>
      </aside>

      <main className="main-content min-w-0">
        <section className="hero">
          <div className="hero-text">
            <p className="hero-label">UNIVERSITY LIBRARY</p>

            <h1>Your University Library, Online</h1>

            <p>Find library services, important information, and support in one place.</p>

            <p>Sign in with your university account to browse books, manage loans, and review your fines.</p>

            <Link to="/login" className="hero-login-button">
              Login to Library →
            </Link>
          </div>

          <div className="hero-visual">
            <div className="book-stack">
              <span>📚</span>
            </div>

            <div className="plant">🌿</div>
          </div>
        </section>

        <section className="quick-access">
          <div className="section-heading">
            <span> LIBRARY SERVICES </span>
          </div>

          <div className="quick-access-grid">
            <div className="access-card explore-card">
              <div className="access-icon">🔍</div>
              <div>
                <h3>USE YOUR LIBRARY ACCOUNT</h3>
                <ul>
                  <li>Search the book collection</li>
                  <li>Request available books</li>
                  <li>Manage your library activity</li>
                </ul>
                <Link to="/login"> Explore Now → </Link>
              </div>
            </div>
            <div className="access-card information-card">
              <div className="access-icon">ℹ</div>
              <div>
                <h3>LIBRARY INFORMATION</h3>

                <ul>
                  <li>Opening hours</li>
                  <li>Location and contact details</li>
                  <li>Facilities and policies</li>
                </ul>
                <a href="#library-info"> View Details → </a>
              </div>
            </div>
            <div className="access-card update-card">
              <div className="access-icon">🔔</div>
              <div>
                <h3>STAY UPDATED</h3>
                <ul>
                  <li>Holiday and closure notices</li>
                  <li>Workshops and events</li>
                  <li>Important service updates</li>
                </ul>
                <a href="#announcements"> View Announcements → </a>
              </div>
            </div>
          </div>
        </section>

        <section className="announcements-section" id="announcements" aria-labelledby="announcements-heading">
          <div className="section-heading">
            <span id="announcements-heading"> LIBRARY ANNOUNCEMENTS </span>
          </div>
          <div className="public-announcement-list"><AnnouncementList items={announcements} /></div>
        </section>

        <section className="recent-books public-catalog-notice block!" id="catalog">
          <div className="section-heading">
            <span> EXPLORE THE CATALOGUE </span>
          </div>

          <div id="bookContainer" className="catalogue-notice">
            <h2>Sign in to browse and manage library resources</h2>
            <p>Use your university account to search books, check availability, and review your loans.</p>
          </div>

          <div className="view-more">
            <Link to="/login"> View More Books → </Link>
          </div>
        </section>

        <section className="library-info" id="library-info">
          <div className="library-info-intro">
            <span> LIBRARY INFORMATION </span>
            <h2>Your academic resource centre</h2>
            <p>
              The university library supports learning, teaching, and research.
              LibBrigade is its online service portal, where eligible students
              and staff can sign in to search the collection, request books, and
              review borrowing activity.
            </p>
          </div>
          <div className="library-about">
            <div className="info-icon">🏛</div>
            <div>
              <h3>Resources and services</h3>
              <p>
                The library is a shared academic space for students, faculty, and
                staff. It brings together course reading, reference material,
                research resources, and guidance from the library team.
              </p>
            </div>
          </div>
          <div className="library-detail" id="library-timings">
            <div className="info-icon">◷</div>
            <div>
              <h3>Library Timings</h3>
              <p>Monday to Saturday: 8:00 AM to 8:00 PM</p>
              <p>Sunday: Closed</p>
              <p>Holiday and examination schedules may vary.</p>
            </div>
          </div>
          <div className="library-detail">
            <div className="info-icon">📍</div>

            <div>
              <h3>Location and support</h3>

              <p>Central Library, University Campus</p>
              <p>Visit the help desk for support with membership, borrowing,
                renewals, reservations, and access to library resources.</p>
            </div>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <h2>Contact Library</h2>
          <p>
            For help with your account, borrowing, or library services, contact
            the university library administration or visit the help desk.
          </p>
        </section>

      </main>
    </div>
  );
}
