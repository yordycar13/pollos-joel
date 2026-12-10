import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Loader2,
  CheckCircle2,
  ChefHat,
  UtensilsCrossed,
  Bike,
  ShoppingBag,
  RefreshCw,
  Banknote,
  ClipboardList,
  QrCode,
  Bell,
  BellOff,
  Ban,
  Clock3,
} from "lucide-react";
import { fetchOrders, confirmPayment, setKitchenStatus } from "../lib/supabase";
import {
  fmtBs,
  pad4,
  fmtTurn,
  SERVICE_LABELS,
  KITCHEN_LABELS,
  KITCHEN_FLOW,
  prefersReducedMotion,
} from "../lib/utils";
import Logo from "../components/Logo";
import AdminLogoutButton from "../components/AdminLogoutButton";
import { useApp } from "../context/AppContext";

const FILTERS = [
  { key: "all", label: "Todos" },
  { key: "verifying", label: "QR por verificar" },
  { key: "unpaid", label: "Por cobrar" },
  { key: "preparing", label: "En cocina" },
  { key: "ready", label: "Listos" },
  { key: "delivered", label: "Entregados" },
];

/* tono de aviso para la caja (pedido nuevo) */
function playBell() {
  if (prefersReducedMotion()) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.34);
    });
  } catch (e) {
    /* silencioso */
  }
}

function ServiceIcon({ type, className }) {
  if (type === "delivery") return <Bike className={className} />;
  if (type === "pickup") return <ShoppingBag className={className} />;
  return <UtensilsCrossed className={className} />;
}

export default function AdminOrders() {
  const { toast } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const knownIds = useRef(null);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = (await fetchOrders()) || [];
        // campanita: pedido nuevo (no en el primer load)
        if (knownIds.current !== null) {
          const fresh = data.filter((o) => !knownIds.current.has(o.id));
          if (fresh.length > 0 && soundRef.current) playBell();
        }
        knownIds.current = new Set(data.map((o) => o.id));
        setOrders(data);
      } catch (e) {
        console.error(e);
        if (!silent) toast("err", "No se pudieron cargar los pedidos.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 12000);
    return () => clearInterval(t);
  }, [load]);

  const onVerify = async (o) => {
    setBusyId(o.id);
    try {
      const updated = await confirmPayment(o.id);
      setOrders((os) => os.map((x) => (x.id === o.id ? { ...x, ...updated } : x)));
      toast("ok", `${fmtTurn(o.turn_number)} EL ${o.customer_name || "CLIENTE"}: pago verificado → a cocina`);
    } catch (e) {
      console.error(e);
      toast("err", "No se pudo verificar el pago.");
    } finally {
      setBusyId(null);
    }
  };

  const onKitchen = async (o, status) => {
    setBusyId(o.id);
    try {
      const updated = await setKitchenStatus(o.id, status);
      setOrders((os) => os.map((x) => (x.id === o.id ? { ...x, ...updated } : x)));
      toast("ok", `${fmtTurn(o.turn_number)}: ${KITCHEN_LABELS[status]}`);
    } catch (e) {
      console.error(e);
      toast("err", "No se pudo actualizar el estado.");
    } finally {
      setBusyId(null);
    }
  };

  const onCancel = async (o) => {
    if (!window.confirm(`¿Anular el pedido ${fmtTurn(o.turn_number)} de EL ${o.customer_name || "CLIENTE"}?`)) return;
    setBusyId(o.id);
    try {
      const updated = await setKitchenStatus(o.id, "cancelled");
      setOrders((os) => os.map((x) => (x.id === o.id ? { ...x, ...updated } : x)));
      toast("warn", `${fmtTurn(o.turn_number)} anulado.`);
    } catch (e) {
      console.error(e);
      toast("err", "No se pudo anular el pedido.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = orders.filter((o) => {
    if (filter === "all") return o.kitchen_status !== "cancelled";
    if (filter === "verifying") return o.payment_status === "verifying" && o.kitchen_status !== "cancelled";
    if (filter === "unpaid") return o.payment_status === "unpaid" && o.kitchen_status !== "cancelled";
    return o.kitchen_status === filter;
  });

  const verifyingCount = orders.filter((o) => o.payment_status === "verifying" && o.kitchen_status !== "cancelled").length;

  return (
    <div className="min-h-screen bg-night text-paper">
      <header className="border-b border-[#3a2817] bg-night-soft">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" />
            <div>
              <h1 className="font-display text-2xl uppercase tracking-wider text-brand-yellow">Panel Admin</h1>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#9c8265]">Caja y cocina</p>
            </div>
          </div>
          <nav className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
            <Link
              to="/admin/products"
              className="rounded-lg border-2 border-[#463222] px-4 py-2 text-paper/80 transition-colors hover:border-brand-yellow hover:text-brand-yellow"
            >
              Productos
            </Link>
            <span className="rounded-lg bg-brand-yellow px-4 py-2 text-ink">Pedidos</span>
            <button
              onClick={() => setSoundOn((s) => !s)}
              aria-pressed={soundOn}
              title={soundOn ? "Silenciar avisos" : "Activar avisos"}
              className={`flex cursor-pointer items-center gap-1.5 rounded-lg border-2 px-3 py-2 transition-colors ${
                soundOn
                  ? "border-brand-yellow text-brand-yellow"
                  : "border-[#463222] text-[#8a7358] hover:border-[#8a7358]"
              }`}
            >
              {soundOn ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => load()}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#463222] px-4 py-2 text-paper/80 transition-colors hover:border-brand-yellow hover:text-brand-yellow"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Actualizar
            </button>
            <AdminLogoutButton />
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* filtros */}
        <div className="mb-5 flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            const isVerifying = f.key === "verifying";
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                aria-pressed={active}
                className={`cursor-pointer rounded-full border-2 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider transition-all duration-150 ${
                  active
                    ? isVerifying
                      ? "border-cobre bg-cobre text-night shadow-[0_3px_0_#92400e]"
                      : "border-brand-yellow bg-brand-yellow text-ink shadow-[0_3px_0_#ca8a04]"
                    : isVerifying
                    ? "border-cobre/60 text-cobre hover:border-cobre"
                    : "border-[#463222] text-[#d6b98c] hover:border-brand-yellow hover:text-brand-yellow"
                }`}
              >
                {f.label}
                {isVerifying && verifyingCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-night/20 px-1.5 py-0.5">{verifyingCount}</span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-24">
            <Loader2 className="w-7 h-7 animate-spin text-brand-yellow" />
            <span className="font-display text-lg uppercase tracking-wider text-[#9c8265]">
              Leyendo la comanda…
            </span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[#463222] py-20 text-center">
            <ClipboardList className="w-12 h-12 text-[#463222]" />
            <p className="font-display text-2xl uppercase text-[#9c8265]">Sin pedidos aquí</p>
            <p className="text-sm font-semibold text-[#6b5540]">
              Los pedidos nuevos aparecen solos cada 12 segundos y suena la campanita.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((o) => {
              const verifying = o.payment_status === "verifying";
              const unpaid = o.payment_status === "unpaid";
              const cancelled = o.kitchen_status === "cancelled";
              const busy = busyId === o.id;
              const nextStatus =
                KITCHEN_FLOW[Math.min(Math.max(KITCHEN_FLOW.indexOf(o.kitchen_status), 0) + 1, 3)];
              return (
                <article
                  key={o.id}
                  className={`grid grid-cols-1 gap-4 rounded-xl border-2 p-4 lg:grid-cols-[auto_1fr_auto] ${
                    verifying
                      ? "border-cobre/70 bg-[#2a1d10]"
                      : cancelled
                      ? "border-[#3a2817] bg-night-soft opacity-60"
                      : "border-[#3a2817] bg-night-soft"
                  }`}
                >
                  {/* turno + servicio */}
                  <div className="flex items-center gap-3 lg:w-32 lg:flex-col lg:items-start lg:gap-1.5">
                    <div>
                      <p className="font-display text-3xl leading-none text-brand-yellow">{fmtTurn(o.turn_number)}</p>
                      <p className="mt-0.5 font-display text-sm uppercase tracking-[0.18em] text-paper">
                        EL {o.customer_name || "CLIENTE"}
                      </p>
                    </div>
                    <span className="flex items-center gap-1.5 rounded-md bg-[#241812] px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#d6b98c]">
                      <ServiceIcon type={o.service_type} className="w-3.5 h-3.5" />
                      {SERVICE_LABELS[o.service_type]}
                      {o.service_type === "mesa" && o.table_number ? ` · M${o.table_number}` : ""}
                    </span>
                    <p className="text-[11px] font-bold text-[#9c8265]">
                      {new Date(o.created_at).toLocaleTimeString("es-BO", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {/* items + contacto */}
                  <div className="min-w-0">
                    <ul className="flex flex-wrap gap-x-4 gap-y-1">
                      {(o.items || []).map((it, i) => (
                        <li key={i} className="text-sm font-bold text-paper/90">
                          <span className="mr-1 rounded bg-brand-red px-1.5 py-0.5 font-display text-xs text-brand-yellow">
                            {it.quantity}×
                          </span>
                          {it.name || it.product?.name || "Producto"}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs font-semibold text-[#9c8265]">
                      {o.customer_phone && <span>Tel: {o.customer_phone}</span>}
                      {o.customer_address && <span>Dir: {o.customer_address}</span>}
                      {o.notes && <span className="italic">“{o.notes}”</span>}
                    </div>
                    <p className="mt-1 font-display text-lg text-paper">
                      {fmtBs(o.total_amount)}
                      <span className="ml-2 font-body text-[11px] font-extrabold uppercase tracking-wider text-[#9c8265]">
                        {o.payment_method === "qr" ? "vía QR" : o.payment_method === "cash" ? "efectivo" : "tarjeta"}
                      </span>
                    </p>
                  </div>

                  {/* estado + acciones */}
                  <div className="flex flex-col items-start justify-center gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {cancelled ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-brand-red/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red">
                          <Ban className="w-3.5 h-3.5" /> Anulado
                        </span>
                      ) : verifying ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-cobre/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-cobre">
                          <QrCode className="w-3.5 h-3.5" /> QR por verificar
                        </span>
                      ) : unpaid ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-cobre/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-cobre">
                          <Clock3 className="w-3.5 h-3.5" /> Por cobrar
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 rounded-full bg-leaf/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#86efac]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Pagado
                        </span>
                      )}
                      <span className="flex items-center gap-1.5 rounded-full bg-[#241812] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#d6b98c]">
                        <ChefHat className="w-3.5 h-3.5" /> {KITCHEN_LABELS[o.kitchen_status]}
                      </span>
                    </div>
                    {!cancelled && (
                      <div className="flex flex-wrap gap-2">
                        {(verifying || unpaid) && (
                          <button
                            onClick={() => onVerify(o)}
                            disabled={busy}
                            className="btn-chunky btn-chunky-yellow flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-yellow px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-ink disabled:opacity-60"
                          >
                            {busy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : verifying ? (
                              <QrCode className="w-4 h-4" />
                            ) : (
                              <Banknote className="w-4 h-4" />
                            )}
                            {verifying ? "Verificar comprobante QR" : "Confirmar pago"}
                          </button>
                        )}
                        {o.kitchen_status !== "delivered" && (
                          <button
                            onClick={() => onKitchen(o, nextStatus)}
                            disabled={busy || verifying || unpaid}
                            title={verifying || unpaid ? "Primero verificá el pago" : ""}
                            className="flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#463222] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-paper/80 transition-colors hover:border-brand-yellow hover:text-brand-yellow disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChefHat className="w-4 h-4" />→ {KITCHEN_LABELS[nextStatus]}
                          </button>
                        )}
                        <button
                          onClick={() => onCancel(o)}
                          disabled={busy}
                          className="flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#463222] px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-[#8a7358] transition-colors hover:border-brand-red hover:text-brand-red disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Ban className="w-4 h-4" /> Anular
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
