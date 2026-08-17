import {
  Flame,
  Drumstick,
  Crown,
  UtensilsCrossed,
  CupSoda,
  LayoutGrid,
} from "lucide-react";

const ICONS = {
  flame: Flame,
  drumstick: Drumstick,
  crown: Crown,
  serving: UtensilsCrossed,
  cup: CupSoda,
};

export default function CategoryFilter({ categories, active, onChange, counts }) {
  const Pill = ({ id, name, icon, count, isAll }) => {
    const Icon = isAll ? LayoutGrid : ICONS[icon] || Flame;
    const selected = active === id;
    return (
      <button
        onClick={() => onChange(id)}
        aria-pressed={selected}
        className={`group flex shrink-0 items-center gap-2 rounded-full border-2 px-4 py-2 font-bold text-sm transition-all duration-200 cursor-pointer ${
          selected
            ? "bg-brand-red border-brand-red-deep text-brand-yellow -rotate-1 shadow-[0_4px_0_#7f1d1d] translate-y-0"
            : "bg-cream border-line text-ink hover:border-brand-red hover:-translate-y-0.5"
        }`}
      >
        <Icon
          className={`w-4 h-4 transition-transform duration-200 ${
            selected ? "text-brand-yellow" : "text-brand-red group-hover:scale-110"
          }`}
        />
        <span className="uppercase tracking-wide">{name}</span>
        {count !== undefined && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] font-extrabold leading-none ${
              selected ? "bg-brand-yellow text-ink" : "bg-paper text-ink-soft"
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
      <Pill id="all" name="Todo el menú" isAll count={counts?.all} />
      {categories.map((c) => (
        <Pill
          key={c.id}
          id={c.id}
          name={c.name}
          icon={c.icon}
          count={counts?.[c.id]}
        />
      ))}
    </div>
  );
}
