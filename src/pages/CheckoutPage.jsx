import { useMemo, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Zap,
  Clock3,
  QrCode,
  Banknote,
  CreditCard,
  Check,
  Loader2,
  MapPin,
  Phone,
  StickyNote,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { createOrder } from "../lib/supabase";
import { fmtBs, SERVICE_LABELS } from "../lib/utils";
import Logo from "../components/Logo";
import Reveal from "../components/Reveal";

/* ---------- QR simulado (determinístico, decorativo) ---------- */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function FakeQR({ seed, cells = 21, className = "" }) {
  const grid = useMemo(() => {
    const g = [];
    const inFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);
    for (let r = 0; r < cells; r++) {
      const row = [];
      for (let c = 0; c < cells; c++) {
        if (inFinder(r, c)) {
          const rr = r >= cells - 7 ? r - (cells - 7) : r;
          const cc = c >= cells - 7 ? c - (cells - 7) : c;
          const ring = rr === 0 || rr === 6 || cc === 0 || cc === 6;
          const core = rr >= 2 && rr <= 4 && cc >= 2 && cc <= 4;
          row.push(ring || core);
        } else {
          row.push(hashStr(`${seed}:${r}:${c}`) % 100 < 44);
        }
      }
      g.push(row);
    }
    return g;
  }, [seed, cells]);

  return (
    <svg viewBox={`0 0 ${cells} ${cells}`} className={className} shapeRendering="crispEdges" aria-label="Código QR de pago">
      <rect width={cells} height={cells} fill="#fffcf3" />
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#26160e" /> : null
        )
      )}
    </svg>
  );
}

const METHOD_META = {
  qr: { icon: QrCode, label: "QR" },
  cash: { icon: Banknote, label: "Efectivo" },
  card: { icon: CreditCard, label: "Tarjeta" },
};

export default function CheckoutPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { cartItems, cartTotal, clearCart, toast } = useApp();

  const service = ["mesa", "pickup", "delivery"].includes(params.get("service"))
    ? params.get("service")
    : "mesa";
  const table = parseInt(params.get("table"), 10) || 1;

  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [timing, setTiming] = useState("prepaid");
  const [method, setMethod] = useState("qr");
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [qrModal, setQrModal] = useState(false);
  const [confirmingQr, setConfirmingQr] = useState(false);

  if (cartItems.length === 0 && !placing) {
    return <Navigate to={`/menu${location.search}`} replace />;
  }

  const validate = () => {
    const e = {};
    if (service !== "mesa") {
      if (!phone.trim()) e.phone = "Necesitamos tu celular para avisarte.";
      else if (phone.replace(/\D/g, "").length < 7)
        e.phone = "Ese número se ve corto. Revisalo.";
    } else if (phone.trim() && phone.replace(/\D/g, "").length < 7) {
      e.phone = "Ese número se ve corto. Revisalo.";
    }
    if (service === "delivery" && !address.trim())
      e.address = "Contanos a dónde llevamos tu pedido.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const placeOrder = async () => {
    setPlacing(true);
    try {
      const order = await createOrder({
        service_type: service,
        table_number: service === "mesa" ? table : null,
        customer_phone: phone.trim() || null,
        customer_address: service === "delivery" ? address.trim() : null,
        payment_timing: timing,
        payment_method: method,
        notes: notes.trim() || null,
        items: cartItems.map(({ product, qty }) => ({
          product_id: product.id,
          name: product.name,
          quantity: qty,
          unit_price: product.price,
        })),
      });
      clearCart();
      navigate(`/success?order=${encodeURIComponent(order.id)}`, {
        replace: true,
      });
    } catch (err) {
      console.error(err);
      toast("err", "No pudimos registrar tu pedido. Probá de nuevo.");
      setPlacing(false);
      setQrModal(false);
      setConfirmingQr(false);
    }
  };

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) {
      toast("warn", "Faltan datos en el formulario.");
      return;
    }
    if (timing === "prepaid" && method === "qr") {
      setQrModal(true);
      return;
    }
    placeOrder();
  };

  const confirmQrPayment = () => {
    setConfirmingQr(true);
    setTimeout(() => placeOrder(), 1400);
  };

  const backHref = `/menu${location.search}`;

  return (
    <div className="min-h-screen bg-paper pb-24">
      {/* header */}
      <header className="bg-brand-red text-cream shadow-[0_4px_0_#7f1d1d]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to={backHref} className="group flex items-center gap-2 font-bold uppercase tracking-wider text-sm">
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            Volver al menú
          </Link>
          <span className="flex items-center gap-2 font-display text-lg uppercase tracking-wider">
            <Logo className="h-8 w-8" /> Pago del pedido
          </span>
        </div>
      </header>

      <main className="mx-auto mt-7 grid max-w-5xl gap-7 px-4 lg:grid-cols-[1fr_380px]">
        {/* ============ formulario ============ */}
        <Reveal>
          <form onSubmit={onSubmit} className="space-y-6" noValidate>
            {/* modalidad */}
            <section className="rounded-xl border-2 border-line bg-cream p-5">
              <h2 className="mb-3 font-display text-xl uppercase tracking-wide">
                ¿Dónde te encontramos?
              </h2>
              <div className="mb-4 flex flex-wrap gap-2">
                <span className="rounded-md bg-ink px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-yellow">
                  {SERVICE_LABELS[service]}
                  {service === "mesa" ? ` · Mesa ${table}` : ""}
                </span>
                {service === "pickup" && (
                  <span className="flex items-center gap-1.5 rounded-md bg-cobre-soft px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-cobre">
                    <MapPin className="w-3.5 h-3.5" /> Recogés en Av. del Sabor #214
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className={service === "mesa" ? "sm:col-span-2" : ""}>
                  <label htmlFor="phone" className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                    <Phone className="w-3.5 h-3.5 text-brand-red" />
                    Celular {service === "mesa" ? "(opcional)" : ""}
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="7XX-XXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`input-field ${errors.phone ? "has-error" : ""}`}
                  />
                  {errors.phone && (
                    <p className="animate-drop mt-1 text-xs font-bold text-brand-red">{errors.phone}</p>
                  )}
                </div>

                {service === "delivery" && (
                  <div className="sm:col-span-2">
                    <label htmlFor="address" className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                      <MapPin className="w-3.5 h-3.5 text-brand-red" />
                      Dirección de entrega
                    </label>
                    <input
                      id="address"
                      type="text"
                      placeholder="Calle, número, zona y referencia"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={`input-field ${errors.address ? "has-error" : ""}`}
                    />
                    {errors.address && (
                      <p className="animate-drop mt-1 text-xs font-bold text-brand-red">{errors.address}</p>
                    )}
                  </div>
                )}

                <div className={service === "delivery" ? "sm:col-span-2" : ""}>
                  <label htmlFor="notes" className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                    <StickyNote className="w-3.5 h-3.5 text-brand-red" />
                    Nota para cocina (opcional)
                  </label>
                  <textarea
                    id="notes"
                    rows={2}
                    placeholder="Sin ají, extra crocante, timbre 2…"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="input-field resize-none"
                  />
                </div>
              </div>
            </section>

            {/* momento de pago */}
            <section className="rounded-xl border-2 border-line bg-cream p-5">
              <h2 className="mb-1 font-display text-xl uppercase tracking-wide">
                ¿Cuándo pagás?
              </h2>
              <p className="mb-4 text-sm font-semibold text-ink-soft">
                Con pre-pago tu pedido entra a cocina al instante.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTiming("prepaid")}
                  aria-pressed={timing === "prepaid"}
                  className={`relative rounded-xl border-2 p-4 text-left transition-all duration-150 cursor-pointer ${
                    timing === "prepaid"
                      ? "border-brand-red bg-brand-red text-cream shadow-[0_5px_0_#7f1d1d]"
                      : "border-line bg-paper hover:border-brand-red"
                  }`}
                >
                  {timing === "prepaid" && (
                    <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-brand-yellow text-ink animate-pop">
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                  )}
                  <Zap className={`w-6 h-6 ${timing === "prepaid" ? "text-brand-yellow" : "text-brand-red"}`} />
                  <p className="mt-2 font-display text-lg uppercase tracking-wide">
                    Pre-pago <span className="text-[11px] align-middle rounded bg-brand-yellow px-1.5 py-0.5 font-body font-extrabold text-ink">recomendado</span>
                  </p>
                  <p className={`text-xs font-semibold ${timing === "prepaid" ? "text-cream/85" : "text-ink-soft"}`}>
                    Pagás ahora y el pedido va directo a cocina.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTiming("postpaid")}
                  aria-pressed={timing === "postpaid"}
                  className={`relative rounded-xl border-2 p-4 text-left transition-all duration-150 cursor-pointer ${
                    timing === "postpaid"
                      ? "border-brand-red bg-brand-red text-cream shadow-[0_5px_0_#7f1d1d]"
                      : "border-line bg-paper hover:border-brand-red"
                  }`}
                >
                  {timing === "postpaid" && (
                    <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-brand-yellow text-ink animate-pop">
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                  )}
                  <Clock3 className={`w-6 h-6 ${timing === "postpaid" ? "text-brand-yellow" : "text-brand-red"}`} />
                  <p className="mt-2 font-display text-lg uppercase tracking-wide">Post-pago</p>
                  <p className={`text-xs font-semibold ${timing === "postpaid" ? "text-cream/85" : "text-ink-soft"}`}>
                    Pagás al recibir o recoger. Caja confirma tu pago antes de cocina.
                  </p>
                </button>
              </div>
            </section>

            {/* método de pago */}
            <section className="rounded-xl border-2 border-line bg-cream p-5">
              <h2 className="mb-3 font-display text-xl uppercase tracking-wide">
                ¿Con qué pagás?
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(METHOD_META).map(([key, { icon: Icon, label }]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMethod(key)}
                    aria-pressed={method === key}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border-2 py-3.5 transition-all duration-150 cursor-pointer ${
                      method === key
                        ? "border-brand-red-deep bg-brand-yellow text-ink shadow-[0_4px_0_#ca8a04] -translate-y-0.5"
                        : "border-line bg-paper text-ink-soft hover:border-brand-red hover:text-ink"
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-xs font-extrabold uppercase tracking-wider">{label}</span>
                  </button>
                ))}
              </div>
              {timing === "postpaid" && method !== "qr" && (
                <p className="animate-drop mt-3 rounded-lg bg-cobre-soft px-3 py-2 text-xs font-bold text-cobre">
                  Pagás en caja al recoger o al repartidor cuando llegue tu pedido.
                </p>
              )}
            </section>

            <button
              type="submit"
              disabled={placing}
              className="btn-chunky flex w-full items-center justify-center gap-2.5 rounded-xl bg-brand-red py-4 font-display text-xl uppercase tracking-wider text-cream disabled:opacity-60 cursor-pointer"
            >
              {placing ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" /> Enviando a cocina…
                </>
              ) : timing === "prepaid" && method === "qr" ? (
                <>
                  <QrCode className="w-6 h-6 text-brand-yellow" /> Pagar {fmtBs(cartTotal)} con QR
                </>
              ) : (
                <>Confirmar pedido · {fmtBs(cartTotal)}</>
              )}
            </button>
          </form>
        </Reveal>

        {/* ============ resumen ticket ============ */}
        <Reveal delay={120} className="lg:sticky lg:top-6 lg:self-start">
          <aside className="overflow-hidden rounded-xl border-2 border-line bg-cream">
            <div className="stripes-red px-5 py-3 text-cream">
              <p className="font-display text-lg uppercase tracking-wider">
                Tu cuenta
              </p>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-brand-yellow">
                {SERVICE_LABELS[service]}
                {service === "mesa" ? ` · Mesa ${table}` : ""}
              </p>
            </div>
            <ul className="divide-y divide-dashed divide-line px-5 py-3">
              {cartItems.map(({ product, qty }) => (
                <li key={product.id} className="flex items-baseline justify-between gap-3 py-2.5">
                  <span className="text-sm font-bold">
                    <span className="mr-1.5 inline-block rounded bg-brand-red px-1.5 py-0.5 font-display text-xs text-brand-yellow align-middle">
                      {qty}×
                    </span>
                    {product.name}
                  </span>
                  <span className="shrink-0 font-display text-sm text-brand-red">
                    {fmtBs(product.price * qty)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t-2 border-dashed border-line bg-paper px-5 py-4">
              <div className="flex items-end justify-between">
                <span className="text-sm font-extrabold uppercase tracking-wider text-ink-soft">Total</span>
                <span className="font-display text-3xl text-brand-red">{fmtBs(cartTotal)}</span>
              </div>
              <p className="mt-2 text-[11px] font-semibold leading-relaxed text-ink-soft">
                {timing === "prepaid"
                  ? "Al confirmar, tu pedido entra a cocina de inmediato."
                  : "Tu pedido quedará pendiente de pago hasta que caja lo confirme."}
              </p>
            </div>
          </aside>
        </Reveal>
      </main>

      {/* ============ modal QR ============ */}
      {qrModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/70" onClick={() => !confirmingQr && setQrModal(false)} />
          <div className="animate-pop relative w-full max-w-sm overflow-hidden rounded-2xl border-2 border-brand-red-deep bg-cream shadow-2xl">
            <div className="stripes-red flex items-center justify-between px-5 py-3 text-cream">
              <p className="font-display text-lg uppercase tracking-wider">Pago con QR</p>
              <button
                onClick={() => !confirmingQr && setQrModal(false)}
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-red-deep/60 hover:bg-brand-red-deep cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col items-center px-6 py-6">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-ink-soft">
                Escaneá con tu banca móvil
              </p>
              <p className="my-1 font-display text-3xl text-brand-red">{fmtBs(cartTotal)}</p>
              <div className="animate-rise rounded-xl border-2 border-line bg-paper p-3">
                <FakeQR seed={`pj-${cartTotal}-${timing}-${method}`} className="h-44 w-44" />
              </div>
              <p className="mt-3 text-center text-xs font-semibold text-ink-soft">
                QR de demostración — en producción aquí va tu QR de caja
                {service === "mesa" ? ` (Mesa ${table})` : ""}.
              </p>
              <button
                onClick={confirmQrPayment}
                disabled={confirmingQr}
                className="btn-chunky btn-chunky-yellow mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-yellow py-3 font-display text-lg uppercase tracking-wider text-ink disabled:opacity-70 cursor-pointer"
              >
                {confirmingQr ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Verificando pago…
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" strokeWidth={3} /> Ya escaneé y pagué
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
