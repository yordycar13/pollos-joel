import { useEffect, useRef, useState } from "react";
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
  LogOut,
  QrCode,
  ShieldCheck,
  X,
  Ban,
} from "lucide-react";
import confetti from "canvas-confetti";
import { getOrder } from "../lib/supabase";
import {
  fmtBs,
  pad4,
  fmtTurn,
  SERVICE_LABELS,
  prefersReducedMotion,
} from "../lib/utils";
import OrderQR from "../components/OrderQR";
import Logo from "../components/Logo";

/* ---------- tonos de aviso (WebAudio) ---------- */
function playChime(kind) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes =
      kind === "listo" ? [660, 880, 1100] : [520, 780]; // turno: 2 tonos · listo: 3 tonos
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + i * 0.18 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.36);
    });
  } catch (e) {
    /* silencioso */
  }
}

/* número de turno que se "decodifica" en pantalla */
function useScramble(finalText) {
  const [display, setDisplay] = useState(finalText);
  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplay(finalText);
      return;
    }
    const len = finalText.length;
    const start = performance.now();
    const dur = 900;
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const fixed = Math.floor(p * len);
      let out = finalText.slice(0, fixed);
      for (let i = fixed; i < len; i++) {
        out += finalText[i] === "-" || finalText[i] === " " ? finalText[i] : Math.floor(Math.random() * 10);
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
  { key: "recibido", label: "En caja", icon: ShieldCheck },
  { key: "cocina", label: "En cocina", icon: ChefHat },
  { key: "listo", label: "Listo", icon: BellRing },
  { key: "entregado", label: "Entregado", icon: PackageCheck },
];

const stepIndex = (o) => {
  if (!o) return 0;
  if (o.kitchen_status === "preparing") return 1;
  if (o.kitchen_status === "ready") return 2;
  if (o.kitchen_status === "delivered") return 3;
  return 0;
};

/* QR comprobante: resume todo el pedido para reclamos */
function summaryPayload(o) {
  const when = new Date(o.created_at).toLocaleString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const items = (o.items || [])
    .map((it) => `${it.quantity}× ${it.name || it.product?.name} — ${fmtBs(it.unit_price * it.quantity)}`)
    .join("\n");
  const methodTxt =
    o.payment_method === "qr"
      ? `QR (${o.payment_timing === "prepaid" ? "pre-pago" : "post-pago"})`
      : o.payment_method === "cash"
      ? "Efectivo"
      : "Tarjeta";
  return [
    "POLLOS JOEL — COMPROBANTE DE PEDIDO",
    `Turno: ${fmtTurn(o.turn_number)} — EL ${o.customer_name || "CLIENTE"}`,
    `Orden: #${pad4(o.order_number)} · ${SERVICE_LABELS[o.service_type]}${
      o.service_type === "mesa" && o.table_number ? ` · Mesa ${o.table_number}` : ""
    }`,
    `Fecha: ${when}`,
    `Pago: ${methodTxt} · ${o.payment_status === "paid" ? "VERIFICADO EN CAJA" : "PENDIENTE"}`,
    "--------------------------------",
    items,
    "--------------------------------",
    `TOTAL: ${fmtBs(o.total_amount)}`,
    "Presente este QR ante cualquier reclamo.",
  ].join("\n");
}

/* QR de pago: lo escanea el cliente con su app bancaria */
function payPayload(o) {
  return [
    "POLLOS JOEL · PAGO QR",
    `Orden #${pad4(o.order_number)} · Turno ${fmtTurn(o.turn_number)}`,
    `Cliente: EL ${o.customer_name || "CLIENTE"}`,
    `Monto: ${fmtBs(o.total_amount)}`,
  ].join("\n");
}

export default function SuccessPage() {
  const [params] = useSearchParams();
  const orderId = params.get("order");
  const [order, setOrder] = useState(null);
  const [state, setState] = useState("loading");
  const [notif, setNotif] = useState(null);
  const prev = useRef({ payment: null, kitchen: null });

  const turnText = useScramble(order ? fmtTurn(order.turn_number) : "T-000");

  useEffect(() => {
    let alive = true;
    let timer = null;
    const stopped = { current: false };
    if (!orderId) {
      setState("missing");
      return;
    }

    const load = async (first = false) => {
      try {
        const o = await getOrder(orderId);
        if (!alive) return;
        if (!o) {
          stopped.current = true;
          setState("missing");
          return;
        }
        const p = prev.current;

        // transición: pago verificado por caja => "es tu turno"
        if (
          !first &&
          p.payment !== "paid" &&
          o.payment_status === "paid"
        ) {
          playChime("turno");
          if (!prefersReducedMotion()) {
            confetti({
              particleCount: 120,
              spread: 75,
              origin: { y: 0.5 },
              colors: ["#DC2626", "#FACC15", "#fffcf3", "#b91c1c"],
            });
          }
          setNotif({
            type: "turno",
            msg:
              o.service_type === "mesa"
                ? `¡Pago verificado! Tu pedido va en camino a tu mesa.`
                : o.service_type === "delivery"
                ? `¡Pago verificado! Tu pedido ya está en preparación.`
                : `¡Es tu turno ${o.customer_name || ""}! Pasá por Caja con tu ticket.`,
          });
        }
        // transición: pedido listo
        if (!first && p.kitchen !== "ready" && o.kitchen_status === "ready") {
          playChime("listo");
          setNotif({
            type: "listo",
            msg: `¡Tu pedido está LISTO${o.customer_name ? `, ${o.customer_name}` : ""}! Mostrá tu ticket para retirarlo.`,
          });
        }

        prev.current = {
          payment: o.payment_status,
          kitchen: o.kitchen_status,
        };
        setOrder(o);
        setState("ready");
      } catch (e) {
        if (alive && first) {
          stopped.current = true;
          setState("missing");
        }
      } finally {
        if (alive && !stopped.current) {
          timer = setTimeout(() => load(false), 4000);
        }
      }
    };

    load(true);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  if (state === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-brand-red" />
          <p className="font-display text-xl uppercase tracking-wider text-ink-soft">
            Imprimiendo tu ticket…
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
  const verifying = order.payment_status === "verifying";
  const cancelled = order.kitchen_status === "cancelled";
  const current = cancelled ? -1 : stepIndex(order);
  const ServiceIcon =
    order.service_type === "delivery"
      ? Bike
      : order.service_type === "pickup"
      ? ShoppingBag
      : UtensilsCrossed;
  const when = new Date(order.created_at).toLocaleString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="relative min-h-screen bg-paper py-10">
      <div className="halftone-red pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />

      {/* notificación con tono */}
      {notif && (
        <div className="animate-drop fixed inset-x-0 top-4 z-[80] flex justify-center px-4">
          <div
            role="status"
            className={`flex max-w-md items-center gap-3 rounded-xl border-2 px-5 py-3.5 shadow-xl ${
              notif.type === "turno"
                ? "border-brand-red-deep bg-brand-yellow text-ink"
                : "border-leaf bg-leaf-soft text-leaf"
            }`}
          >
            <BellRing className="w-6 h-6 shrink-0 animate-flicker" />
            <p className="text-sm font-extrabold leading-snug">{notif.msg}</p>
            <button
              onClick={() => setNotif(null)}
              aria-label="Cerrar aviso"
              className="ml-1 shrink-0 cursor-pointer rounded-full p-1 transition-colors hover:bg-ink/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="animate-ticket relative mx-auto w-full max-w-lg px-4">
        {/* ============ EL TICKET ============ */}
        <article className="overflow-hidden rounded-2xl border-2 border-line bg-cream shadow-[0_24px_60px_-24px_rgba(127,29,29,0.45)]">
          <header className="stripes-red relative px-6 py-4 text-center text-cream">
            <Logo className="mx-auto h-10 w-10 drop-shadow" />
            <h1 className="mt-1 font-display text-xl uppercase tracking-wider">
              Ticket de turno
            </h1>
          </header>

          {/* número de turno + apellido */}
          <div className="px-6 pt-5 text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.3em] text-ink-soft">
              Tu turno es
            </p>
            <p className="font-display text-[5.2rem] leading-none text-brand-red tabular-nums drop-shadow-[0_5px_0_rgba(127,29,29,0.18)]">
              {turnText}
            </p>
            <p className="mt-1 font-display text-3xl uppercase tracking-[0.18em] text-ink">
              EL {order.customer_name || "CLIENTE"}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                <ServiceIcon className="w-4 h-4" />
                {SERVICE_LABELS[order.service_type]}
                {order.service_type === "mesa" && order.table_number
                  ? ` · Mesa ${order.table_number}`
                  : ""}
              </span>
              <span className="rounded-full bg-paper px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                Orden #{pad4(order.order_number)}
              </span>
              {cancelled ? (
                <span className="flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-red">
                  <Ban className="w-4 h-4" /> Pedido anulado
                </span>
              ) : verifying ? (
                <span className="flex items-center gap-1.5 rounded-full bg-cobre-soft px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-cobre">
                  <Clock3 className="w-4 h-4 animate-pulse" /> Pago QR por verificar
                </span>
              ) : paid ? (
                <span className="flex items-center gap-1.5 rounded-full bg-leaf-soft px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-leaf">
                  <CheckCircle2 className="w-4 h-4" /> Pago verificado en caja
                </span>
              ) : (
                <span className="flex items-center gap-1.5 rounded-full bg-cobre-soft px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-cobre">
                  <Clock3 className="w-4 h-4" /> Pagás en caja al retirar
                </span>
              )}
            </div>
          </div>

          {/* ============ pago pendiente: QR para pagar ============ */}
          {!cancelled && verifying && (
            <div className="mx-6 mt-6 rounded-xl border-2 border-dashed border-brand-yellow-deep bg-brand-yellow/25 p-5 text-center">
              <p className="flex items-center justify-center gap-2 font-display text-lg uppercase tracking-wide text-ink">
                <QrCode className="w-5 h-5 text-brand-red" /> Pagá ahora con tu app bancaria
              </p>
              <div className="mt-3 flex justify-center">
                <OrderQR value={payPayload(order)} size={170} label={`Monto exacto: ${fmtBs(order.total_amount)}`} />
              </div>
              <ol className="mx-auto mt-4 max-w-xs space-y-1.5 text-left text-sm font-bold text-ink">
                <li><span className="mr-1.5 rounded bg-brand-red px-1.5 font-display text-brand-yellow">1</span> Escaneá este QR con tu app del banco.</li>
                <li><span className="mr-1.5 rounded bg-brand-red px-1.5 font-display text-brand-yellow">2</span> Pagá {fmtBs(order.total_amount)} y guardá la captura.</li>
                <li><span className="mr-1.5 rounded bg-brand-red px-1.5 font-display text-brand-yellow">3</span> Mostrá la captura en Caja: apenas la validen, tu pedido entra a cocina.</li>
              </ol>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cobre">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Esperando validación de caja…
              </p>
            </div>
          )}

          {!cancelled && !verifying && !paid && (
            <div className="mx-6 mt-6 rounded-xl border-2 border-dashed border-cobre bg-cobre-soft p-4 text-center">
              <p className="text-sm font-bold text-cobre">
                Pagá en Caja cuando te llamemos:{" "}
                <strong className="font-display">{fmtTurn(order.turn_number)} EL {order.customer_name || "CLIENTE"}</strong>
                {order.payment_method === "card" ? " · con tarjeta" : " · en efectivo"}.
              </p>
            </div>
          )}

          {/* progreso cocina */}
          {!cancelled && (
            <div className="mt-6 px-6">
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
                              ? "animate-ring border-brand-red bg-brand-red text-brand-yellow"
                              : "border-line bg-paper text-ink-soft"
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span
                          className={`whitespace-nowrap text-[10px] font-extrabold uppercase tracking-wide ${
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
          )}

          {/* detalle */}
          <div className="relative mt-6 border-y-2 border-dashed border-line py-4">
            <span className="ticket-notch -left-3 -top-3" />
            <span className="ticket-notch -right-3 -top-3" />
            <span className="ticket-notch -bottom-3 -left-3" />
            <span className="ticket-notch -bottom-3 -right-3" />
            <ul className="divide-y divide-dashed divide-line px-6">
              {(order.items || []).map((it, i) => (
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
              <span className="font-display text-3xl text-brand-red">{fmtBs(order.total_amount)}</span>
            </div>
          </div>

          {/* ============ QR comprobante (tras validar el pago) ============ */}
          {paid && !cancelled && (
            <div className="mx-6 mt-5 rounded-xl border-2 border-leaf bg-leaf-soft p-5 text-center">
              <p className="flex items-center justify-center gap-2 font-display text-lg uppercase tracking-wide text-leaf">
                <ShieldCheck className="w-5 h-5" /> Comprobante para reclamos
              </p>
              <div className="mt-3 flex justify-center">
                <OrderQR value={summaryPayload(order)} size={190} label="Escanealo: resume todo tu pedido" />
              </div>
              <p className="mt-3 text-xs font-bold leading-relaxed text-ink-soft">
                {when} · {order.payment_method === "qr" ? "Pagado con QR" : order.payment_method === "cash" ? "Pagado en efectivo" : "Pagado con tarjeta"} ·{" "}
                Orden #{pad4(order.order_number)} · Turno {fmtTurn(order.turn_number)} EL {order.customer_name || "CLIENTE"}
              </p>
            </div>
          )}

          {order.notes && (
            <p className="px-6 pt-4 text-sm font-semibold italic text-ink-soft">
              Nota: “{order.notes}”
            </p>
          )}

          <p className="px-6 py-5 text-center text-xs font-bold uppercase tracking-[0.18em] text-ink-soft">
            Mantené esta pantalla abierta: te avisamos con sonido cuando sea tu
            turno y cuando tu pedido esté listo.
          </p>
        </article>

        {/* acciones */}
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="btn-chunky btn-chunky-dark flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 font-display text-lg uppercase tracking-wider text-brand-yellow sm:w-auto"
          >
            <LogOut className="w-5 h-5" /> Salir
          </Link>
          <Link
            to={`/menu?service=${order.service_type}${
              order.table_number ? `&table=${order.table_number}` : ""
            }`}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-brand-red px-6 py-3 font-display text-lg uppercase tracking-wider text-brand-red transition-all hover:-translate-y-0.5 hover:bg-brand-red hover:text-cream sm:w-auto"
          >
            <RotateCcw className="w-5 h-5" /> Otro pedido
          </Link>
        </div>
      </div>
    </div>
  );
}
