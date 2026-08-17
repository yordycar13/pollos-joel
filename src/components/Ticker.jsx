// Cinta marquesina estilo pollería de barrio. Se pausa al pasar el mouse.
export default function Ticker({ items, className = "" }) {
  const chunk = (key, hidden) => (
    <div
      key={key}
      aria-hidden={hidden}
      className="flex shrink-0 items-center"
    >
      {items.map((item, i) => (
        <span key={i} className="flex items-center">
          <span className="px-5 font-display text-sm sm:text-base uppercase tracking-[0.14em] whitespace-nowrap">
            {item}
          </span>
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
            <path
              d="M8 0 L10 6 L16 8 L10 10 L8 16 L6 10 L0 8 L6 6 Z"
              fill="currentColor"
              opacity="0.9"
            />
          </svg>
        </span>
      ))}
    </div>
  );

  return (
    <div className={`overflow-hidden marquee-hover ${className}`}>
      <div className="flex w-max animate-marquee">
        {chunk("a", false)}
        {chunk("b", true)}
      </div>
    </div>
  );
}
