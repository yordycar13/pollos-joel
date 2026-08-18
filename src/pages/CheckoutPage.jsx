import { useState } from "react";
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
  UserRound,
  Ticket,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { createOrder } from "../lib/supabase";
import { fmtBs, SERVICE_LABELS } from "../lib/utils";
import Logo from "../components/Logo";
import Reveal from "../components/Reveal";

export default function CheckoutPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { cartItems, cartTotal, clearCart, toast } = useApp();

  const service = ["mesa", "pickup", "delivery"].includes(params.get("service"))
    ? params.get("service")
    : "mesa";
  const table = parseInt(params.get("table"), 10) || 1;

  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [timing, setTiming] = useState("prepaid");
  const [postMethod, setPostMethod] = useState("cash");
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);

  if (cartItems.length === 0 && !placing) {
    return <Navigate to={`/menu${location.search}`} replace />;
  }

  // Pre-pago siempre es QR (el comprobante lo valida caja).
  const method = timing === "prepaid" ? "qr" : postMethod;

  const validate = () => {
    const e = {};
    if (!lastName.trim())
      e.lastName = "Tu apellido va en el ticket: así te llamamos por nombre.";
    else if (lastName.trim().length < 2)
      e.lastName = "Contanos un apellido un poquito más largo.";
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
        customer_name: lastName.trim().toUpperCase() || null,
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
    }
  };

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) {
      toast("warn", "Faltan datos en el formulario.");
      return;
    }
    placeOrder();
  };

  const backHref = `/menu${location.search}`;

  return (
    <div className="min-h-screen bg-paper pb-24">
      {/* header */}
      <header className="bg-brand-red text-cream shadow-[0_4px_0_#7f1d1d]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link
            to={backHref}
            className="group flex items-center gap-2 text-sm font-bold uppercase tracking-wider"
          >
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
            {/* ticket: apellido */}
            <section className="overflow-hidden rounded-xl border-2 border-brand-red-deep bg-cream">
              <div className="stripes-yellow flex items-center gap-2 px-5 py-2">
                <Ticket className="w-4 h-4 text-brand-red" />
                <p className="font-display text-sm uppercase tracking-[0.16em] text-ink">
                  Tu ticket de turno
                </p>
              </div>
              <div className="p-5">
                <label
                  htmlFor="lastName"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft"
                >
                  <UserRound className="w-3.5 h-3.5 text-brand-red" />
                  Apellido (obligatorio)
                </label>
                <input
                  id="lastName"
                  type="text"
                  placeholder="Ej: ROJAS"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value.toUpperCase())}
                  className={`input-field text-lg font-extrabold uppercase tracking-widest ${
                    errors.lastName ? "has-error" : ""
                  }`}
                />
                {errors.lastName ? (
                  <p className="animate-drop mt-1 text-xs font-bold text-brand-red">
                    {errors.lastName}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs font-semibold text-ink-soft">
                    Tu ticket se verá así:{" "}
                    <span className="rounded bg-ink px-1.5 py-0.5 font-display text-brand-yellow">
                      T-### EL {lastName.trim() || "APELLIDO"}
                    </span>{" "}
                    — te llamamos por tu apellido.
                  </p>
                )}
              </div>
            </section>

            {/* modalidad / contacto */}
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
                  <label
                    htmlFor="phone"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft"
                  >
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
                    <p className="animate-drop mt-1 text-xs font-bold text-brand-red">
                      {errors.phone}
                    </p>
                  )}
                </div>

                {service === "delivery" && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="address"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft"
                    >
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
                      <p className="animate-drop mt-1 text-xs font-bold text-brand-red">
                        {errors.address}
                      </p>
                    )}
                  </div>
                )}

                <div className={service === "delivery" ? "sm:col-span-2" : ""}>
                  <label
                    htmlFor="notes"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-ink-soft"
                  >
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
              <p className="mb-4 flex items-start gap-1.5 text-sm font-semibold text-ink-soft">
                <ShieldCheck className="mt-0.5 w-4 h-4 shrink-0 text-leaf" />
                En ambos casos la comanda pasa a cocina cuando Caja verifica tu pago.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setTiming("prepaid")}
                  aria-pressed={timing === "prepaid"}
                  className={`relative cursor-pointer rounded-xl border-2 p-4 text-left transition-all duration-150 ${
                    timing === "prepaid"
                      ? "border-brand-red bg-brand-red text-cream shadow-[0_5px_0_#7f1d1d]"
                      : "border-line bg-paper hover:border-brand-red"
                  }`}
                >
                  {timing === "prepaid" && (
                    <span className="animate-pop absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-brand-yellow text-ink">
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                  )}
                  <Zap className={`w-6 h-6 ${timing === "prepaid" ? "text-brand-yellow" : "text-brand-red"}`} />
                  <p className="mt-2 font-display text-lg uppercase tracking-wide">
                    Pre-pago{" "}
                    <span className="align-middle rounded bg-brand-yellow px-1.5 py-0.5 text-[11px] font-body font-extrabold text-ink">
                      con QR
                    </span>
                  </p>
                  <p className={`text-xs font-semibold ${timing === "prepaid" ? "text-cream/85" : "text-ink-soft"}`}>
                    Pagás ahora con tu app bancaria y mostrás el comprobante en Caja.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTiming("postpaid")}
                  aria-pressed={timing === "postpaid"}
                  className={`relative cursor-pointer rounded-xl border-2 p-4 text-left transition-all duration-150 ${
                    timing === "postpaid"
                      ? "border-brand-red bg-brand-red text-cream shadow-[0_5px_0_#7f1d1d]"
                      : "border-line bg-paper hover:border-brand-red"
                  }`}
                >
                  {timing === "postpaid" && (
                    <span className="animate-pop absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-brand-yellow text-ink">
                      <Check className="w-4 h-4" strokeWidth={3} />
                    </span>
                  )}
                  <Clock3 className={`w-6 h-6 ${timing === "postpaid" ? "text-brand-yellow" : "text-brand-red"}`} />
                  <p className="mt-2 font-display text-lg uppercase tracking-wide">
                    Post-pago
                  </p>
                  <p className={`text-xs font-semibold ${timing === "postpaid" ? "text-cream/85" : "text-ink-soft"}`}>
                    Pagás en Caja al recoger o recibir tu pedido.
                  </p>
                </button>
              </div>
            </section>

            {/* método de pago */}
            <section className="rounded-xl border-2 border-line bg-cream p-5">
              <h2 className="mb-3 font-display text-xl uppercase tracking-wide">
                ¿Con qué pagás?
              </h2>
              {timing === "prepaid" ? (
                <div className="flex items-center gap-3 rounded-lg border-2 border-dashed border-brand-yellow-deep bg-cobre-soft px-4 py-3">
                  <QrCode className="w-7 h-7 shrink-0 text-brand-red" />
                  <p className="text-sm font-bold text-ink">
                    QR de tu app bancaria. En la siguiente pantalla te mostramos
                    el QR del local y el monto exacto:{" "}
                    <span className="font-display text-brand-red">{fmtBs(cartTotal)}</span>
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: "cash", icon: Banknote, label: "Efectivo" },
                    { key: "card", icon: CreditCard, label: "Tarjeta" },
                  ].map(({ key, icon: Icon, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPostMethod(key)}
                      aria-pressed={postMethod === key}
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 py-3.5 transition-all duration-150 ${
                        postMethod === key
                          ? "-translate-y-0.5 border-brand-red-deep bg-brand-yellow text-ink shadow-[0_4px_0_#ca8a04]"
                          : "border-line bg-paper text-ink-soft hover:border-brand-red hover:text-ink"
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="text-xs font-extrabold uppercase tracking-wider">
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            <button
              type="submit"
              disabled={placing}
              className="btn-chunky flex w-full items-center justify-center gap-2.5 rounded-xl bg-brand-red py-4 font-display text-xl uppercase tracking-wider text-cream disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {placing ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" /> Enviando a caja…
                </>
              ) : (
                <>
                  <Ticket className="w-6 h-6 text-brand-yellow" />
                  {timing === "prepaid" ? "Generar mi ticket y pagar con QR" : "Generar mi ticket"}
                </>
              )}
            </button>
          </form>
        </Reveal>

        {/* ============ resumen ============ */}
        <Reveal delay={120}>
          <aside className="lg:sticky lg:top-6">
            <div className="overflow-hidden rounded-xl border-2 border-line bg-cream">
              <div className="stripes-red px-5 py-3 text-cream">
                <p className="font-display text-lg uppercase tracking-wider">Tu cuenta</p>
              </div>
              <ul className="divide-y divide-dashed divide-line px-5">
                {cartItems.map(({ product, qty }) => (
                  <li key={product.id} className="flex items-baseline justify-between gap-3 py-2.5">
                    <span className="text-sm font-bold">
                      <span className="mr-1.5 rounded bg-brand-red px-1.5 py-0.5 font-display text-xs text-brand-yellow">
                        {qty}×
                      </span>
                      {product.name}
                    </span>
                    <span className="font-display text-sm text-brand-red">
                      {fmtBs(product.price * qty)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex items-end justify-between border-t-2 border-dashed border-line px-5 py-4">
                <span className="text-sm font-extrabold uppercase tracking-wider text-ink-soft">
                  Total
                </span>
                <span className="font-display text-3xl text-brand-red">{fmtBs(cartTotal)}</span>
              </div>
              <div className="halftone-red border-t border-line bg-brand-yellow/30 px-5 py-3">
                <p className="text-xs font-bold leading-relaxed text-ink">
                  {timing === "prepaid"
                    ? "1. Pagá el QR · 2. Mostrá el comprobante en Caja · 3. Te llamamos por tu apellido cuando sea tu turno."
                    : "Pasá por Caja con tu número de ticket cuando te llamemos. Ahí pagás y retirás."}
                </p>
              </div>
            </div>
          </aside>
        </Reveal>
      </main>
    </div>
  );
}
