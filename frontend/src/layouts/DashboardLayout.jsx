import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout({ title, sections, dashboardClass = "bg-[#f7f9fc]", search, headerActions, sidebarContent, sidebarClass, footer }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const main = useRef(null);

  useEffect(() => {
    main.current?.scrollTo({ top: 0, behavior: "instant" });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className={"min-h-dvh lg:grid lg:h-dvh lg:grid-rows-[auto_minmax(0,1fr)] " + dashboardClass}>
      <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
        <Link to="/" className="brand">
          <img src="/assets/images/logo.png" alt="" />
          <span className="min-w-0">
            <strong className="block">LibBrigade</strong>
            <span className="block text-sm text-slate-600">{title}</span>
          </span>
        </Link>
        {search && <div className="order-last w-full sm:max-w-md lg:order-none lg:w-auto lg:flex-1">{search}</div>}
        <div className="flex flex-wrap items-center gap-3">
          {headerActions}
          <span className="text-sm text-slate-700">{user.name || user.institutionalId || title}</span>
          <button className="login-button rounded-md px-4 py-2" type="button" onClick={handleLogout}>Logout</button>
        </div>
      </header>
      <div className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)]">
        <Sidebar sections={sections} background={sidebarClass}>{sidebarContent}</Sidebar>
        <main ref={main} tabIndex={0} aria-label="Dashboard content"
          className="min-h-0 min-w-0 p-5 sm:p-8 lg:overflow-y-auto"><Outlet />{footer}</main>
      </div>
    </div>
  );
}
