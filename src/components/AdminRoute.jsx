import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { getAdminSession } from "../lib/adminAuth";

export default function AdminRoute({ children }) {
  const location = useLocation();
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const session = await getAdminSession();
        if (active) setAuthenticated(Boolean(session));
      } catch (error) {
        console.error(error);
        if (active) setAuthenticated(false);
      } finally {
        if (active) setChecking(false);
      }
    };

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-night text-paper">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-9 w-9 animate-spin text-brand-yellow" />
          <p className="font-display text-lg uppercase tracking-wider text-[#9c8265]">
            Verificando acceso…
          </p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return (
    <div className="relative">
      <div className="pointer-events-none fixed right-4 top-4 z-50 hidden items-center gap-2 rounded-full border border-leaf/30 bg-night/90 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#86efac] shadow-lg sm:flex">
        <ShieldCheck className="h-3.5 w-3.5" /> Acceso verificado
      </div>
      {children}
    </div>
  );
}