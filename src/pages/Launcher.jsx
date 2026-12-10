import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  QrCode,
  ShoppingBag,
  Bike,
  Minus,
  Plus,
  ArrowRight,
  Clock,
  MapPin,
  Phone,
  KeyRound,
} from "lucide-react";
import Logo from "../components/Logo";
import Ticker from "../components/Ticker";
import Reveal from "../components/Reveal";
import { DAYS, todayIdx } from "../lib/utils";

const TICKER_ITEMS = [
  "Pollo broaster crocante",
  "Al spiedo frente al fuego",
  "Lechón al horno · solo jueves",
  "Pato al spiedo · solo domingos",
  "Pedí por QR desde tu mesa",
  "Delivery a toda la zona",
];

function RotatingStamp() {
  return (
    <div className="relative h-36 w-36 sm:h-44 sm:w-44">
      {/* anillo de texto girando en sentido horario */}
      <svg viewBox="0 0 100 100" className="h-full w-full animate-spin-slow">
        <defs>
          <path
            id="circlePath"
            d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"
          />
        </defs>
        <text
          className="fill-brand-yellow font-display"
          style={{ fontSize: "10.5px", letterSpacing: "2.6px" }}
        >
          <textPath href="#circlePath">
            POLLOS JOEL · BROASTER · SPIEDO · DESDE EL FUEGO ·
          </textPath>
        </text>
      </svg>
      {/* logo.jpg fijo en el centro */}
      <div className="absolute inset-0 flex items-center justify-center">
        <Logo className="h-20 w-20 border-4 border-brand-yellow shadow-[0_6px_0_#7f1d1d] sm:h-24 sm:w-24" />
      </div>
    </div>
  );
}

export default function Launcher() {
  const navigate = useNavigate();
  const [table, setTable] = useState(4);
  const today = DAYS[todayIdx()];
  const isThursday = todayIdx() === 3;
  const isSunday = todayIdx() === 6;

  const open = (service, extra = "") => navigate(`/menu?service=${service}${extra}`);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* ============ lado rojo: la marquesina de la casa ============ */}
        <section className="relative flex flex-col items-center justify-center overflow-hidden bg-brand-red px-6 py-12 text-cream lg:w-[46%] lg:py-10">
          <div className="halftone absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="stripes-red absolute inset-x-0 top-0 h-3" aria-hidden="true" />
          <div className="stripes-red absolute inset-x-0 bottom-0 h-3" aria-hidden="true" />

          <div className="relative z-10 flex flex-col items-center text-center">
            <RotatingStamp />
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.42em] text-brand-yellow sm:text-sm">
              El sabor que gira
            </p>
            <h1 className="font-display text-[clamp(3.2rem,9vw,6.5rem)] uppercase leading-[0.95] tracking-wide">
              Pollos
              <span className="block text-brand-yellow drop-shadow-[0_5px_0_#7f1d1d]">
                Joel
              </span>
            </h1>
            <p className="mt-5 max-w-sm text-base font-semibold text-cream/90 sm:text-lg">
              Broaster crocante y spiedo dorado, directo del fuego a tu mesa.
              Escaneá, pedí y listo.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5 text-xs font-extrabold uppercase tracking-wider">
              <span className="flex items-center gap-1.5 rounded-full bg-brand-red-deep/70 px-3 py-1.5 text-brand-yellow">
                <Clock className="w-3.5 h-3.5" /> Mar–Dom · 11:00 – 22:00
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-brand-red-deep/70 px-3 py-1.5 text-brand-yellow">
                <MapPin className="w-3.5 h-3.5" /> Direccion del Local #000
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-brand-red-deep/70 px-3 py-1.5 text-brand-yellow">
                <Phone className="w-3.5 h-3.5" /> 712-34567
              </span>
            </div>
          </div>

          {/* hoy en la casa */}
          <div className="relative z-10 mt-8 rounded-lg border-2 border-dashed border-brand-yellow/60 bg-brand-red-deep/50 px-4 py-2.5 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cream/80">
              Hoy es {today.label.toLowerCase()}
            </p>
            <p className="font-display text-sm uppercase tracking-wider text-brand-yellow">
              {isThursday
                ? "¡Día de Lechón al Horno!"
                : isSunday
                ? "¡Día de Pato al Spiedo!"
                : "Broaster y spiedo toda la jornada"}
            </p>
          </div>
        </section>

        {/* ============ lado claro: elegí tu modalidad ============ */}
        <section className="relative flex flex-1 flex-col justify-center bg-paper px-5 py-10 sm:px-10 lg:py-8">
          <div className="halftone-red pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />

          <div className="relative z-10 mx-auto w-full max-w-xl">
            <Reveal>
              <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.3em] text-brand-red">
                <QrCode className="w-4 h-4" /> Pedí por QR
              </p>
              <h2 className="mt-2 font-display text-4xl uppercase leading-tight text-ink sm:text-5xl">
                ¿Cómo querés <span className="text-brand-red">pedir hoy</span>?
              </h2>
            </Reveal>

            <div className="mt-8 space-y-4">
              {/* ---- Mesa ---- */}
              <Reveal delay={80}>
                <div className="group relative rounded-xl border-2 border-line bg-cream p-5 transition-all duration-200 hover:border-brand-red hover:shadow-[0_12px_28px_-14px_rgba(127,29,29,0.5)]">
                  <span className="ticket-notch -left-3 top-1/2 hidden -translate-y-1/2 sm:block" />
                  <span className="ticket-notch -right-3 top-1/2 hidden -translate-y-1/2 sm:block" />
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-red text-brand-yellow shadow-[0_4px_0_#7f1d1d]">
                      <QrCode className="w-7 h-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-xl uppercase tracking-wide">En mi mesa</h3>
                      <p className="text-sm font-semibold text-ink-soft">
                        Escaneaste el QR pegado en tu mesa. El pedido llega hasta vos.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center rounded-lg border-2 border-line bg-paper">
                        <button
                          onClick={() => setTable((t) => Math.max(1, t - 1))}
                          aria-label="Mesa anterior"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center text-brand-red transition-colors hover:bg-brand-yellow"
                        >
                          <Minus className="w-4 h-4" strokeWidth={3} />
                        </button>
                        <span className="w-14 text-center">
                          <span className="block text-[10px] font-extrabold uppercase leading-none text-ink-soft">
                            Mesa
                          </span>
                          <span key={table} className="animate-pop block font-display text-xl leading-tight">
                            {table}
                          </span>
                        </span>
                        <button
                          onClick={() => setTable((t) => Math.min(30, t + 1))}
                          aria-label="Mesa siguiente"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center text-brand-red transition-colors hover:bg-brand-yellow"
                        >
                          <Plus className="w-4 h-4" strokeWidth={3} />
                        </button>
                      </div>
                      <button
                        onClick={() => open("mesa", `&table=${table}`)}
                        className="btn-chunky flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-red px-4 py-2.5 font-display text-sm uppercase tracking-wider text-cream"
                      >
                        Abrir menú{" "}
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Reveal>

              {/* ---- Pickup ---- */}
              <Reveal delay={160}>
                <button
                  onClick={() => open("pickup")}
                  className="group relative w-full cursor-pointer rounded-xl border-2 border-line bg-cream p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-red hover:shadow-[0_12px_28px_-14px_rgba(127,29,29,0.5)]"
                >
                  <span className="ticket-notch -left-3 top-1/2 hidden -translate-y-1/2 sm:block" />
                  <span className="ticket-notch -right-3 top-1/2 hidden -translate-y-1/2 sm:block" />
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-brand-yellow text-brand-red shadow-[0_4px_0_#ca8a04]">
                      <ShoppingBag className="w-7 h-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-xl uppercase tracking-wide">Para llevar</h3>
                      <p className="text-sm font-semibold text-ink-soft">
                        Pedís desde el QR del mostrador y recogés en 15 minutos.
                      </p>
                    </div>
                    <ArrowRight className="w-6 h-6 shrink-0 text-brand-red transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              </Reveal>

              {/* ---- Delivery ---- */}
              <Reveal delay={240}>
                <button
                  onClick={() => open("delivery")}
                  className="group relative w-full cursor-pointer rounded-xl border-2 border-line bg-cream p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-red hover:shadow-[0_12px_28px_-14px_rgba(127,29,29,0.5)]"
                >
                  <span className="ticket-notch -left-3 top-1/2 hidden -translate-y-1/2 sm:block" />
                  <span className="ticket-notch -right-3 top-1/2 hidden -translate-y-1/2 sm:block" />
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-ink text-brand-yellow shadow-[0_4px_0_#14100b]">
                      <Bike className="w-7 h-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-xl uppercase tracking-wide">Delivery</h3>
                      <p className="text-sm font-semibold text-ink-soft">
                        Llegaste desde WhatsApp o redes. Te lo llevamos calientito.
                      </p>
                    </div>
                    <ArrowRight className="w-6 h-6 shrink-0 text-brand-red transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              </Reveal>
            </div>

            <Reveal delay={320}>
              <p className="mt-7 text-center text-xs font-bold uppercase tracking-[0.22em] text-ink-soft">
                Precios en Bolivianos · Pagás con QR, efectivo o tarjeta
              </p>
              {/* acceso del equipo */}
              <div className="mt-5 flex items-center justify-center">
                <Link
                  to="/admin/products"
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-cream/70 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ink-soft transition-all duration-200 hover:border-ink hover:bg-ink hover:text-brand-yellow"
                >
                  <KeyRound className="w-3 h-3 transition-transform duration-200 group-hover:-rotate-12" />
                  ¿Sos del equipo? Panel Admin
                  <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </div>

      {/* cinta inferior */}
      <Ticker
        items={TICKER_ITEMS}
        className="border-t-4 border-brand-red-deep bg-brand-yellow py-2.5 text-brand-red"
      />
    </div>
  );
}
