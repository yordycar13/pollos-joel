import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  ChefHat,
  BellRing,
  PackageCheck,
  Loader2,
  UtensilsCrossed,
  Bike,
  ShoppingBag,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import confetti from "canvas-confetti";
import { getOrder } from "../lib/supabase";
import { fmtBs, pad4, SERVICE_LABELS, prefersReducedMotion } from "../lib/utils";
import Logo from "../components/Logo";

/* número de orden que se "decodifica" */
function useScrambleNumber(finalText) {
  const [display, setDisplay] = useState(finalText);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplay(finalText);
      return;
    }
    const len = finalText.length;
    const start = performance.now();
    const dur = 950;
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const fixed = Math.floor(p * len);
      let out = finalText.slice(0, fixed);
      for (let i = fixed; i < len; i++) {
        out += finalText[i] === " " ? " " : Math.floor(Math.random() * 10);
      }
      setDisplay(out);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finalText]);
  return display;
}

const STEPS = [
  { key: "recibido", label: "Recibido", icon: CheckCircle2 },
  { key: "cocina", label: "En cocina", icon: ChefHat },
  { key: "listo", label: "Listo", icon: BellRing },
  { key: "entregado", label: "Entregado", icon: PackageCheck },
];

function stepIndex(status) {
  switch (status) {
    case "preparing": return 1;
    case "ready": return 2;
    case "delivered": return 3;
    default: return 0; // pending
  }
}

export default function SuccessPage() {
  const [params] = useSearchParams();
  const orderId = params.get("order");
  const [order, setOrder] = useState(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    let alive = true;
    if (!orderId) {
      setState("missing");
      return;
    }
    getOrder(orderId)
      .then((o) => {
        if (!alive) return;
        if (!o) {
          setState("missing");
          return;
        }
        setOrder(o);
        setState("ready");
        if (o.payment_status === "paid" && !prefersReducedMotion()) {
          setTimeout(() => {
            confetti({
              particleCount: 130,
              spread: 80,
              origin: { y: 0.55 },
              colors: ["#DC2626", "#FACC15", "#fffcf3", "#b91c1c"],
            });
          }, 350);
        }
      })
      .catch(() => alive && setState("missing"));
    return () => {
      alive = false;
    };
  }, [orderId]);

  const number = useScrambleNumber(
    order ? `#${pad4(order.order_number)}` : "#0000"
  );

  if (state === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-brand-red" />
          <p className="font-display text-xl uppercase tracking-wider text-ink-soft">
            Buscando tu ticket…
          </p>
        </div>
      </div>
    );
  }

  if (state === "missing") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="flex max-w-sm flex-col items-center gap-4 rounded-xl border-2 border-line bg-cream p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-cobre" />
          <p className="font-display text-2xl uppercase">No encontramos ese pedido</p>
          <p className="text-sm font-semibold text-ink-soft">
            Puede que el link haya caducado. Volvé al menú y armá tu pedido de nuevo.
          </p>
          <Link
            to="/"
            className="btn-chunky rounded-lg bg-brand-red px-5 py-2.5 font-display uppercase tracking-wider text-cream"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    );
  }

  const paid = order.payment_status === "paid";
  const current = stepIndex(order.kitchen_status);
  const ServiceIcon =
    order.service_type === "delivery"
      ? Bike
      : order.service_type === "pickup"
      ? ShoppingBag
      : UtensilsCrossed;

  return (
    <div className="relative min-h-screen bg-paper py-10">
      <div className="halftone-red pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />

      {/* ticket */}
      <div className="animate-ticket relative mx-auto w-full max-w-lg px-4">
        <article className="overflow-hidden rounded-2xl border-2 border-line bg-cream shadow-[0_24px_60px_-24px_rgba(127,29,29,0.45)]">
          {/* cabecera */}
          <header className="stripes-red relative px-6 py-5 text-center text-cream">
            <Logo className="mx-auto h-12 w-12 drop-shadow" />
            <h1 className="mt-1 font-display text-2xl uppercase tracking-wider">
              ¡Pedido recibido!
            </h1>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-brand-yellow">
              Pollos Joel · gracias por tu preferencia
            </p>
          </header>

          {/* número */}
          <div className="px-6 pt-6 text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-ink-soft">
              Tu número de orden
            </p>
            <p className="font-display text-7xl leading-tight text-brand-red tabular-nums drop-shadow-[0_4px_0_rgba(127,29,29,0.18)]">
              {number}
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider ${
                  paid ? "bg-leaf-soft text-leaf" : "bg-cobre-soft text-cobre"
                }`}
              >
                {paid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Pago confirmado
                  </>
                ) : (
                  <>
                    <Clock3 className="w-4 h-4" /> Pendiente de pago en caja
                  </>
                )}
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                <ServiceIcon className="w-4 h-4" />
                {SERVICE_LABELS[order.service_type]}
                {order.service_type === "mesa" && order.table_number
                  ? ` · Mesa ${order.table_number}`
                  : ""}
              </span>
            </div>
          </div>

          {/* progreso cocina */}
          <div className="mt-6 px-6">
            {!paid && (
              <p className="mb-4 rounded-lg border-2 border-dashed border-cobre bg-cobre-soft px-3 py-2 text-center text-xs font-bold text-cobre">
                Tu pedido espera la confirmación de caja. Apenas pagues, entra a cocina.
              </p>
            )}
            <ol className="flex items-center">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                const done = i < current;
                const active = i === current;
                return (
                  <li key={s.key} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
                    <div className="flex flex-col items-center gap-1.5">
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                          done
                            ? "border-leaf bg-leaf text-cream"
                            : active
                            ? "border-brand-red bg-brand-red text-brand-yellow animate-ring"
                            : "border-line bg-paper text-ink-soft"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap ${
                          active ? "text-brand-red" : done ? "text-leaf" : "text-ink-soft"
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <span
                        className={`mx-1.5 mb-5 h-1 flex-1 rounded-full transition-colors duration-500 ${
                          i < current ? "bg-leaf" : "bg-line"
                        }`}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* detalle con muescas */}
          <div className="relative mt-6 border-y-2 border-dashed border-line py-4">
            <span className="ticket-notch -left-3 -top-3" />
            <span className="ticket-notch -right-3 -top-3" />
            <span className="ticket-notch -bottom-3 -left-3" />
            <span className="ticket-notch -bottom-3 -right-3" />
            <ul className="divide-y divide-dashed divide-line px-6">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="text-sm font-bold">
                    <span className="mr-1.5 rounded bg-brand-red px-1.5 py-0.5 font-display text-xs text-brand-yellow">
                      {it.quantity}×
                    </span>
                    {it.name || it.product?.name || "Producto"}
                  </span>
                  <span className="font-display text-sm text-brand-red">
                    {fmtBs(it.unit_price * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex items-end justify-between px-6">
              <span className="text-sm font-extrabold uppercase tracking-wider text-ink-soft">Total</span>
              <span className="font-display text-3xl text-brand-red">
                {fmtBs(order.total_amount)}
              </span>
            </div>
          </div>

          {/* datos de entrega */}
          <div className="space-y-1.5 px-6 py-4 text-sm font-semibold text-ink-soft">
            {order.service_type === "mesa" && (
              <p>Llevamos tu pedido a la <strong className="text-ink">Mesa {order.table_number}</strong>.</p>
            )}
            {order.service_type === "pickup" && (
              <p>Recogé en <strong className="text-ink">Av. del Sabor #214</strong> mostrando tu número.</p>
            )}
            {order.service_type === "delivery" && order.customer_address && (
              <p>Entrega: <strong className="text-ink">{order.customer_address}</strong></p>
            )}
            {order.customer_phone && <p>Te avisamos al <strong className="text-ink">{order.customer_phone}</strong>.</p>}
            {order.notes && <p className="italic">Nota: “{order.notes}”</p>}
          </div>
        </article>

        {/* acciones */}
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to={`/menu?service=${order.service_type}${
              order.table_number ? `&table=${order.table_number}` : ""
            }`}
            className="btn-chunky flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-brand-red px-6 py-3 font-display text-lg uppercase tracking-wider text-cream"
          >
            <RotateCcw className="w-5 h-5" /> Hacer otro pedido
          </Link>
          <Link
            to="/"
            className="flex w-full sm:w-auto items-center justify-center rounded-xl border-2 border-ink px-6 py-3 font-display text-lg uppercase tracking-wider text-ink transition-all hover:-translate-y-0.5 hover:bg-ink hover:text-brand-yellow"
          >
            Cambiar modalidad
          </Link>
        </div>
        <p className="mt-5 text-center text-xs font-bold uppercase tracking-[0.2em] text-ink-soft">
          ¿Algo con tu pedido? Llamá al 712-34567 y decí tu número de orden.
        </p>
      </div>
    </div>
  );
}
