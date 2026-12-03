import { NavLink, useLocation } from "react-router-dom";

export default function Sidebar({ sections, children, background }) {
  const { pathname } = useLocation();
  return (
    <aside tabIndex={0} aria-label="Dashboard sidebar"
      className={"min-h-0 min-w-0 max-h-[40dvh] overflow-y-auto overscroll-y-contain p-4 text-white lg:max-h-none " + (background || (children ? "bg-[#082f61]" : "bg-[#062b57]"))}>
      <nav aria-label="Dashboard" className="flex flex-wrap gap-1 lg:flex-col">
        <NavLink to="." end className={linkClass}>Dashboard</NavLink>
        {sections.map(([path, label, icon, end, alternate]) => (
          <NavLink key={path} to={path} end={end}
            className={({ isActive }) => linkClass({ isActive: isActive || Boolean(alternate && pathname.endsWith("/" + alternate)) })}>{icon && <span className="mr-2" aria-hidden="true">{icon}</span>}{label}</NavLink>
        ))}
      </nav>
      {children}
    </aside>
  );
}

function linkClass({ isActive }) {
  return "rounded-md px-3 py-2 text-sm no-underline hover:bg-white/15 " +
    (isActive ? "bg-white/20 font-bold text-white" : "text-slate-100");
}
