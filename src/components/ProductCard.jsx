import { useState } from "react";
import { Plus, Minus, Star, Lock, Check } from "lucide-react";
import { fmtBs, DAYS, productAvailableOn } from "../lib/utils";
import Reveal from "./Reveal";

function onlyDayLabel(product) {
  const days = DAYS.filter((d) => product[d.key]);
  if (days.length === 1) return days[0].label;
  if (days.length === 0) return "ningún día";
  return days.map((d) => d.short).join(", ");
}

export default function ProductCard({
  product,
  dayIdx,
  qty = 0,
  onAdd,
  onDec,
  index = 0,
}) {
  const [shaking, setShaking] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const availableOnDay = productAvailableOn(product, dayIdx);
  const offByAdmin = !product.is_available;
  const noPrice = !(product.price > 0);
  const blocked = !availableOnDay || offByAdmin || noPrice;

  const handleAdd = () => {
    const ok = onAdd(product);
    if (!ok) {
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      return;
    }
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 600);
  };

  return (
    <Reveal
      as="article"
      delay={(index % 3) * 80}
      className={`group relative flex flex-col overflow-hidden rounded-xl border-2 bg-cream transition-all duration-300 ${
        shaking ? "animate-shake" : ""
      } ${
        blocked
          ? "border-line opacity-90"
          : "border-line hover:border-brand-red hover:-translate-y-1.5 hover:shadow-[0_14px_30px_-12px_rgba(127,29,29,0.45)]"
      }`}
    >
      {/* imagen */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover transition-transform duration-700 ease-out ${
            blocked ? "grayscale" : "group-hover:scale-110"
          } ${product.is_special && !blocked ? "animate-breathe" : ""}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />

        {product.is_special && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-md bg-brand-red px-2 py-1 font-display text-[11px] uppercase tracking-[0.12em] text-brand-yellow shadow-[0_3px_0_#7f1d1d]">
            <Star className="w-3 h-3 fill-current" /> Especial
          </span>
        )}

        {product.requires_chicken_purchase && (
          <span className="absolute top-3 right-3 flex items-center gap-1 rounded-md bg-ink/80 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-brand-yellow">
            <Lock className="w-3 h-3" /> Requiere pollo
          </span>
        )}

        {!availableOnDay && (
          <div className="absolute inset-x-0 bottom-0 bg-brand-yellow/95 py-1.5 text-center font-display text-xs uppercase tracking-[0.14em] text-ink">
            Disponible solo {onlyDayLabel(product)}
          </div>
        )}
        {availableOnDay && offByAdmin && (
          <div className="absolute inset-x-0 bottom-0 bg-ink/85 py-1.5 text-center font-display text-xs uppercase tracking-[0.14em] text-paper">
            No disponible por ahora
          </div>
        )}
      </div>

      {/* contenido */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg uppercase leading-tight tracking-wide text-ink">
            {product.name}
          </h3>
        </div>

        <p className="text-sm text-ink-soft leading-snug">{product.description}</p>

        {product.includes && (
          <p className="flex items-start gap-1.5 text-xs font-semibold text-leaf">
            <Check className="mt-0.5 w-3.5 h-3.5 shrink-0" />
            {product.includes}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-3">
          {noPrice ? (
            <span className="rounded-md bg-cobre-soft px-2 py-1 text-xs font-extrabold uppercase tracking-wide text-cobre">
              Precio por definir
            </span>
          ) : (
            <span className="font-display text-2xl tracking-wide text-brand-red">
              {fmtBs(product.price)}
            </span>
          )}

          {qty === 0 ? (
            <button
              onClick={handleAdd}
              disabled={blocked && !product.requires_chicken_purchase}
              aria-label={`Agregar ${product.name}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-all duration-150 cursor-pointer ${
                justAdded ? "animate-ring" : ""
              } ${
                blocked && !product.requires_chicken_purchase
                  ? "bg-line text-ink-soft cursor-not-allowed"
                  : "bg-brand-yellow text-brand-red shadow-[0_3px_0_#ca8a04] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#ca8a04]"
              }`}
            >
              <Plus className="w-6 h-6" strokeWidth={3} />
            </button>
          ) : (
            <div className="flex items-center gap-1 rounded-full border-2 border-brand-red bg-brand-yellow p-1 shadow-[0_3px_0_#ca8a04]">
              <button
                onClick={() => onDec(product.id)}
                aria-label={`Quitar un ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-red text-brand-yellow transition-transform hover:scale-110 active:scale-90 cursor-pointer"
              >
                <Minus className="w-4 h-4" strokeWidth={3} />
              </button>
              <span
                key={qty}
                className="w-7 text-center font-display text-lg text-ink animate-pop"
              >
                {qty}
              </span>
              <button
                onClick={handleAdd}
                aria-label={`Agregar otro ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-red text-brand-yellow transition-transform hover:scale-110 active:scale-90 cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={3} />
              </button>
            </div>
          )}
        </div>
      </div>
    </Reveal>
  );
}
