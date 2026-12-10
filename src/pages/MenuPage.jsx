import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  QrCode,
  ShoppingBag,
  Bike,
  CalendarDays,
  Crown,
  Lock,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { DAYS, todayIdx } from "../lib/utils";
import Logo from "../components/Logo";
import Ticker from "../components/Ticker";
import Reveal from "../components/Reveal";
import CategoryFilter from "../components/CategoryFilter";
import ProductCard from "../components/ProductCard";
import Cart from "../components/Cart";

const SERVICE_META = {
  mesa: { icon: QrCode, label: (t) => `Mesa ${t}` },
  pickup: { icon: ShoppingBag, label: () => "Para llevar" },
  delivery: { icon: Bike, label: () => "Delivery" },
};

const TICKER_ITEMS = [
  "Lechón al horno · solo jueves",
  "Pato al spiedo · solo domingos",
  "Porciones extra con tu pollo",
  "Pagá con QR, efectivo o tarjeta",
  "Caja verifica tu pago y entra a cocina",
];

const CAT_PATHS = {
  flame: "M12 2c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1 .3-1.9.8-2.7C9.5 8.6 10 9.7 11 10c-.4-2.7.2-5.6 1-8z",
  drumstick: "M15.5 3a5.5 5.5 0 0 0-5.4 6.6L6 13.7a2.8 2.8 0 1 0 2 2l4.1-4.1A5.5 5.5 0 1 0 15.5 3z",
  crown: "M3 7l4 4 5-6 5 6 4-4v11H3V7z",
  serving: "M4 15h16M5 15a7 7 0 0 1 14 0M12 5v3M3 19h18",
  cup: "M6 4h12l-1.5 16h-9L6 4zM6 8h12",
};

function CatIcon({ icon }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={CAT_PATHS[icon] || CAT_PATHS.flame} />
    </svg>
  );
}

function ServiceChip({ service, table }) {
  const meta = SERVICE_META[service] || SERVICE_META.mesa;
  const Icon = meta.icon;
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-brand-red-deep/70 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-yellow">
      <Icon className="w-3.5 h-3.5" />
      {meta.label(table)}
    </span>
  );
}

export default function MenuPage() {
  const [params] = useSearchParams();
  const service = ["mesa", "pickup", "delivery"].includes(params.get("service"))
    ? params.get("service")
    : "mesa";
  const table = parseInt(params.get("table"), 10) || 1;

  const {
    categories,
    products,
    loading,
    loadError,
    addToCart,
    decItem,
    hasChicken,
    cartCount,
    cartItems,
  } = useApp();

  const tIdx = todayIdx();
  const [activeCat, setActiveCat] = useState("all");
  const [dayIdx, setDayIdx] = useState(tIdx);

  const counts = useMemo(() => {
    const c = { all: products.length };
    for (const cat of categories) {
      c[cat.id] = products.filter((p) => p.category_id === cat.id).length;
    }
    return c;
  }, [categories, products]);

  const sections = useMemo(
    () =>
      categories
        .map((cat) => ({
          cat,
          prods: products.filter((p) => p.category_id === cat.id),
        }))
        .filter((s) => s.prods.length > 0)
        .filter((s) => activeCat === "all" || s.cat.id === activeCat),
    [categories, products, activeCat]
  );

  const qtyById = useMemo(() => {
    const m = {};
    for (const { product, qty } of cartItems) m[product.id] = qty;
    return m;
  }, [cartItems]);

  const day = DAYS[dayIdx];
  const isSpecialDay = dayIdx === 3 || dayIdx === 6;
  const browsingOtherDay = dayIdx !== tIdx;

  return (
    <div className="min-h-screen bg-paper pb-32">
      {/* ================= header + controles (bloque sticky) ================= */}
      <div className="sticky top-0 z-30">
        <header className="bg-brand-red text-cream shadow-[0_4px_0_#7f1d1d]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <Link to="/" className="group flex items-center gap-2.5">
              <Logo className="h-10 w-10 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
              <span className="leading-none">
                <span className="block font-display text-xl uppercase tracking-wider sm:text-2xl">
                  Pollos Joel
                </span>
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.3em] text-brand-yellow">
                  Broaster · Spiedo
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <ServiceChip service={service} table={table} />
              <span className="hidden items-center gap-1.5 rounded-full bg-brand-red-deep/70 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-yellow sm:flex">
                <CalendarDays className="w-3.5 h-3.5" />
                {DAYS[tIdx].label}
              </span>
            </div>
          </div>
          <Ticker
            items={TICKER_ITEMS}
            className="border-t border-brand-red-deep bg-brand-yellow py-1.5 text-brand-red"
          />
        </header>

        <div className="border-b-2 border-line bg-paper/95 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl space-y-3 px-4 py-3">
            <CategoryFilter
              categories={categories}
              active={activeCat}
              onChange={setActiveCat}
              counts={counts}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-ink-soft">
                Menú del día:
              </span>
              <div className="flex gap-1">
                {DAYS.map((d, i) => {
                  const active = dayIdx === i;
                  const isToday = i === tIdx;
                  return (
                    <button
                      key={d.key}
                      onClick={() => setDayIdx(i)}
                      aria-pressed={active}
                      title={d.label}
                      className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border-2 font-display text-sm transition-all duration-150 ${
                        active
                          ? "border-brand-red-deep bg-brand-red text-brand-yellow shadow-[0_3px_0_#7f1d1d]"
                          : "border-line bg-cream text-ink hover:-translate-y-0.5 hover:border-brand-red"
                      }`}
                    >
                      {d.letter}
                      {isToday && (
                        <span
                          className={`absolute -bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
                            active ? "bg-brand-yellow" : "bg-brand-red"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              {browsingOtherDay && (
                <button
                  onClick={() => setDayIdx(tIdx)}
                  className="flex cursor-pointer items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide text-brand-yellow transition-transform hover:-translate-y-0.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Volver a hoy ({DAYS[tIdx].short})
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================= banners de día ================= */}
      {isSpecialDay && !loading && (
        <div className="mx-auto mt-5 max-w-6xl px-4">
          <Reveal>
            <div className="flex items-center gap-3 rounded-xl border-2 border-brand-red-deep bg-brand-yellow px-4 py-3 shadow-[0_5px_0_#ca8a04]">
              <Crown className="animate-flicker w-6 h-6 shrink-0 text-brand-red" />
              <p className="font-display text-sm uppercase tracking-wider text-ink sm:text-base">
                {dayIdx === 3
                  ? "¡Hoy es jueves! El Lechón al Horno sale hasta agotar."
                  : "¡Hoy es domingo! El Pato al Spiedo gira solo por hoy."}
              </p>
            </div>
          </Reveal>
        </div>
      )}
      {browsingOtherDay && (
        <div className="mx-auto mt-4 max-w-6xl px-4">
          <p className="rounded-lg border-2 border-dashed border-cobre bg-cobre-soft px-4 py-2 text-sm font-bold text-cobre">
            Estás viendo el menú del {day.label.toLowerCase()}. Los productos que
            no se sirven ese día aparecen marcados.
          </p>
        </div>
      )}

      {/* ================= contenido ================= */}
      <main className="mx-auto max-w-6xl px-4">
        {loadError && (
          <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border-2 border-brand-red bg-cream p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-brand-red" />
            <p className="font-display text-xl uppercase">{loadError}</p>
            <button
              onClick={() => window.location.reload()}
              className="btn-chunky cursor-pointer rounded-lg bg-brand-red px-5 py-2.5 font-display uppercase tracking-wider text-cream"
            >
              Reintentar
            </button>
          </div>
        )}

        {loading && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-xl border-2 border-line bg-cream"
              >
                <div className="aspect-4/3 bg-line" />
                <div className="space-y-2.5 p-4">
                  <div className="h-5 w-2/3 rounded bg-line" />
                  <div className="h-3.5 w-full rounded bg-line/70" />
                  <div className="h-8 w-1/2 rounded bg-line/70" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading &&
          !loadError &&
          sections.map(({ cat, prods }) => (
            <section key={cat.id} className="mt-9">
              <Reveal className="mb-4 flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-ink text-brand-yellow shadow-[0_3px_0_#14100b]">
                  <CatIcon icon={cat.icon} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl uppercase tracking-wide text-ink sm:text-3xl">
                    {cat.name}
                  </h2>
                  <p className="text-sm font-semibold text-ink-soft">{cat.description}</p>
                </div>
                <span className="rounded-full border-2 border-line bg-cream px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-ink-soft">
                  {prods.length} {prods.length === 1 ? "opción" : "opciones"}
                </span>
              </Reveal>

              {cat.id === "c-extras" && !hasChicken && (
                <div className="animate-rise mb-4 flex items-start gap-2.5 rounded-lg border-2 border-dashed border-cobre bg-cobre-soft px-4 py-3">
                  <Lock className="mt-0.5 w-4 h-4 shrink-0 text-cobre" />
                  <p className="text-sm font-bold text-cobre">
                    Para sumar porciones extra necesitás al menos un Pollo a la
                    Broaster o al Spiedo en tu pedido
                    {cartCount > 0 ? " (todavía no hay ninguno)" : ""}.
                  </p>
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {prods.map((p, i) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    index={i}
                    dayIdx={dayIdx}
                    qty={qtyById[p.id] || 0}
                    onAdd={addToCart}
                    onDec={decItem}
                  />
                ))}
              </div>
            </section>
          ))}

        {!loading && !loadError && sections.length === 0 && (
          <div className="mt-14 flex flex-col items-center gap-3 text-center">
            <Crown className="w-12 h-12 text-line" />
            <p className="font-display text-2xl uppercase text-ink-soft">
              Nada por aquí este día
            </p>
            <p className="max-w-sm text-sm font-semibold text-ink-soft">
              Los especiales salen según el día: Lechón al Horno los jueves y
              Pato al Spiedo los domingos.
            </p>
          </div>
        )}
      </main>

      {/* ================= footer ================= */}
      <footer className="mt-16 bg-ink text-paper">
        <div className="stripes-yellow h-2.5" aria-hidden="true" />
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
          <div>
            <p className="font-display text-2xl uppercase tracking-wider text-brand-yellow">
              Pollos Joel
            </p>
            <p className="text-sm font-semibold text-paper/70">
              Direccion del Local #000 · Mar–Dom 11:00–22:00 · WhatsApp 712-34567
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-wider">
            <Link
              to="/admin/products"
              className="rounded-lg border-2 border-paper/25 px-3.5 py-2 text-paper/80 transition-colors hover:border-brand-yellow hover:text-brand-yellow"
            >
              Panel Admin
            </Link>
            <Link
              to="/"
              className="rounded-lg bg-brand-yellow px-3.5 py-2 text-ink transition-transform hover:-translate-y-0.5"
            >
              Cambiar modalidad
            </Link>
          </div>
        </div>
      </footer>

      <Cart />
    </div>
  );
}
