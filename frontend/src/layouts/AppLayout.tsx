import { History, Home, MapPin, ShieldCheck, Siren, Users } from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSos } from "../hooks/useSos";

const links = [
  { to: "/", label: "Home", icon: Home },
  { to: "/journey", label: "Journey", icon: MapPin },
  { to: "/sos", label: "SOS", icon: Siren },
  { to: "/contacts", label: "Contacts", icon: Users },
  { to: "/history", label: "History", icon: History },
];

export default function AppLayout() {
  const sos = useSos();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen md:flex">
      <header className="flex items-center gap-2 bg-white p-4 shadow-card md:hidden">
        <ShieldCheck className="text-plum" aria-hidden />
        <span className="font-semibold text-plum">Safety Check-in</span>
      </header>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex bg-white p-2 shadow-card md:sticky md:top-0 md:h-screen md:w-60 md:flex-col md:gap-1 md:p-4"
      >
        <div className="hidden items-center gap-2 p-3 md:flex">
          <ShieldCheck className="text-plum" aria-hidden />
          <span className="font-semibold text-plum">Safety Check-in</span>
        </div>
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => {
              const base =
                "flex flex-1 flex-col items-center gap-1 rounded-xl p-2 text-xs font-medium md:flex-none md:flex-row md:gap-3 md:p-3 md:text-base";
              if (to === "/sos") return `${base} bg-sos text-white ${isActive ? "ring-4 ring-rose" : ""}`;
              return `${base} ${isActive ? "bg-lavender text-plum" : "text-charcoal"}`;
            }}
          >
            <Icon size={22} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="mx-auto w-full max-w-4xl p-4 pb-28 md:p-10">
        {sos.state === "counting" && pathname !== "/sos" && (
          <Link to="/sos" className="mb-4 block rounded-xl bg-sos p-4 font-bold text-white">
            SOS sends in {sos.left}s. Tap to cancel.
          </Link>
        )}
        <Outlet context={sos} />
      </main>
    </div>
  );
}
