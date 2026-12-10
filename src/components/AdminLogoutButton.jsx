import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, LogOut } from "lucide-react";
import { signOutAdmin } from "../lib/adminAuth";

export default function AdminLogoutButton({ compact = false }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await signOutAdmin();
      navigate("/admin/login", { replace: true });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      title="Cerrar sesión"
      className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-[#463222] text-paper/80 transition-colors hover:border-brand-red hover:text-brand-red disabled:cursor-not-allowed disabled:opacity-50 ${
        compact ? "h-9 w-9" : "px-3 py-2 text-xs font-extrabold uppercase tracking-wider"
      }`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
      {!compact && "Salir"}
    </button>
  );
}