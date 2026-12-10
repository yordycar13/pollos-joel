// @ts-nocheck — las páginas viven en .jsx (sin tipos); el build de Vite no corre tsc.
import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { CheckCircle2, AlertTriangle, XCircle, Lock } from "lucide-react";
import { AppProvider, useApp } from "./context/AppContext";
import Launcher from "./pages/Launcher";
import MenuPage from "./pages/MenuPage";
import CheckoutPage from "./pages/CheckoutPage";
import SuccessPage from "./pages/SuccessPage";
import AdminProducts from "./pages/AdminProducts";
import AdminOrders from "./pages/AdminOrders";
import AdminLogin from "./pages/AdminLogin";
import AdminRoute from "./components/AdminRoute";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ToastHost() {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-90 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`animate-drop pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border-2 px-4 py-2.5 text-sm font-bold shadow-lg ${
            t.type === "ok"
              ? "border-leaf bg-[#f0fdf4] text-leaf"
              : t.type === "warn"
              ? "border-cobre bg-cobre-soft text-cobre"
              : "border-brand-red bg-[#fef2f2] text-brand-red"
          }`}
        >
          {t.type === "ok" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : t.type === "warn" ? (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 shrink-0" />
          )}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* Alerta dura de regla de negocio (ej: extras sin pollo en el carrito) */
function RuleAlertHost() {
  const { ruleAlert, closeRuleAlert } = useApp();
  if (!ruleAlert) return null;
  return (
    <div className="fixed inset-0 z-85 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-ink/50" onClick={closeRuleAlert} />
      <div
        key={ruleAlert.id}
        role="alertdialog"
        aria-label={ruleAlert.title}
        className="animate-rise relative w-full max-w-sm overflow-hidden rounded-xl border-2 border-brand-red-deep bg-cream shadow-2xl"
      >
        <div className="stripes-red h-2.5" />
        <div className="p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-red text-brand-yellow shadow-[0_3px_0_#7f1d1d]">
              <Lock className="w-6 h-6" />
            </span>
            <div>
              <h2 className="font-display text-lg uppercase leading-tight tracking-wide text-ink">
                {ruleAlert.title}
              </h2>
              <p className="mt-1.5 text-sm font-semibold leading-snug text-ink-soft">
                {ruleAlert.msg}
              </p>
            </div>
          </div>
          <button
            onClick={closeRuleAlert}
            className="btn-chunky mt-4 w-full cursor-pointer rounded-lg bg-brand-red py-2.5 font-display text-base uppercase tracking-wider text-cream"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="noise-layer" aria-hidden="true" />
        <ToastHost />
        <RuleAlertHost />
        <Routes>
          <Route path="/" element={<Launcher />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin/products"
            element={
              <AdminRoute>
                <AdminProducts />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <AdminRoute>
                <AdminOrders />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
