import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ShoppingBasket,
  X,
  Plus,
  Minus,
  Trash2,
  Drumstick,
  ArrowRight,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { fmtBs } from "../lib/utils";

export default function Cart() {
  const { cartItems, cartCount, cartTotal, incItem, decItem, removeItem } =
    useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const goCheckout = () => {
    setOpen(false);
    navigate(`/checkout${location.search}`);
  };

  return (
    <>
      {/* ---------- barra flotante ---------- */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-4 transition-all duration-300 ${
          cartCount > 0
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-24 opacity-0"
        }`}
      >
        <button
          onClick={() => setOpen(true)}
          className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 rounded-xl border-2 border-brand-red-deep bg-brand-red px-5 py-3.5 text-cream shadow-[0_6px_0_#7f1d1d,0_18px_36px_-12px_rgba(127,29,29,0.6)] transition-transform hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_2px_0_#7f1d1d] cursor-pointer"
        >
          <span className="relative flex items-center gap-3">
            <ShoppingBasket className="w-6 h-6 text-brand-yellow" />
            <span
              key={cartCount}
              className="animate-bump absolute -top-2.5 -left-2.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-yellow px-1 font-display text-sm text-ink shadow"
            >
              {cartCount}
            </span>
            <span className="font-display text-lg uppercase tracking-wider">
              Ver mi pedido
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-display text-xl text-brand-yellow">
              {fmtBs(cartTotal)}
            </span>
            <ArrowRight className="w-5 h-5" />
          </span>
        </button>
      </div>

      {/* ---------- drawer ---------- */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!open}
      >
        <div
          className="absolute inset-0 bg-ink/65"
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-paper shadow-2xl transition-transform duration-300 ease-out ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
          role="dialog"
          aria-label="Tu pedido"
        >
          {/* cabecera */}
          <header className="stripes-red relative px-5 py-4 text-cream">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2.5 font-display text-2xl uppercase tracking-wider">
                <ShoppingBasket className="w-6 h-6 text-brand-yellow" />
                Tu pedido
              </h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Cerrar carrito"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-red-deep/60 transition-colors hover:bg-brand-red-deep cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-brand-yellow">
              Pollos Joel · {cartCount} {cartCount === 1 ? "artículo" : "artículos"}
            </p>
          </header>

          {/* items */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {cartItems.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <Drumstick className="w-14 h-14 text-line" />
                <p className="font-display text-xl uppercase text-ink-soft">
                  Tu bandeja está vacía
                </p>
                <p className="max-w-[240px] text-sm text-ink-soft">
                  Elegí un pollo broaster o al spiedo para empezar. Las porciones
                  extra se suman después.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {cartItems.map(({ product, qty }) => (
                  <li
                    key={product.id}
                    className="animate-rise flex items-center gap-3 rounded-xl border-2 border-line bg-cream p-2.5"
                  >
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-16 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm uppercase tracking-wide">
                        {product.name}
                      </p>
                      <p className="text-xs font-bold text-ink-soft">
                        {fmtBs(product.price)} c/u
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex items-center rounded-full border border-line bg-paper">
                          <button
                            onClick={() => decItem(product.id)}
                            aria-label="Restar uno"
                            className="flex h-7 w-7 items-center justify-center text-brand-red transition-colors hover:bg-brand-yellow rounded-full cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={3} />
                          </button>
                          <span className="w-6 text-center text-sm font-extrabold">
                            {qty}
                          </span>
                          <button
                            onClick={() => incItem(product.id)}
                            aria-label="Sumar uno"
                            className="flex h-7 w-7 items-center justify-center text-brand-red transition-colors hover:bg-brand-yellow rounded-full cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                          </button>
                        </div>
                        <button
                          onClick={() => removeItem(product.id)}
                          aria-label={`Quitar ${product.name}`}
                          className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-brand-red hover:text-cream cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <span className="font-display text-base text-brand-red">
                      {fmtBs(product.price * qty)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* pie */}
          <footer className="border-t-2 border-dashed border-line bg-cream px-5 py-4">
            <div className="mb-3 flex items-end justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-ink-soft">
                Total a pagar
              </span>
              <span key={cartTotal} className="animate-pop font-display text-3xl text-brand-red">
                {fmtBs(cartTotal)}
              </span>
            </div>
            <button
              onClick={goCheckout}
              disabled={cartItems.length === 0}
              className="btn-chunky flex w-full items-center justify-center gap-2 rounded-xl bg-brand-red py-3.5 font-display text-lg uppercase tracking-wider text-cream disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              Ir a pagar <ArrowRight className="w-5 h-5" />
            </button>
            <p className="mt-2.5 text-center text-[11px] font-semibold text-ink-soft">
              Pre-pago: tu pedido entra directo a cocina. También podés pagar al
              recibir.
            </p>
          </footer>
        </aside>
      </div>
    </>
  );
}
