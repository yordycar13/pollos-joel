import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  Loader2,
  Star,
  Lock,
  Drumstick,
  RotateCcw,
  PackageOpen,
  Database,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import {
  uploadProductImage,
  resetDemoData,
  IS_LIVE,
} from "../lib/supabase";
import { fmtBs, DAYS } from "../lib/utils";
import Logo from "../components/Logo";

/* input de precio con debounce para no pelear con el tipeo */
function PriceCell({ product, onCommit }) {
  const [value, setValue] = useState(String(product.price ?? 0));
  const timer = useRef(null);

  useEffect(() => {
    setValue(String(product.price ?? 0));
  }, [product.price]);

  const commit = (raw) => {
    const n = Math.max(0, parseFloat(raw) || 0);
    if (n !== product.price) onCommit(n);
  };

  return (
    <label className="flex items-center gap-1.5">
      <span className="text-xs font-extrabold uppercase text-brand-yellow">Bs.</span>
      <input
        type="number"
        min="0"
        step="0.50"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => commit(e.target.value), 700);
        }}
        onBlur={(e) => {
          clearTimeout(timer.current);
          commit(e.target.value);
        }}
        className="dark-input input-field w-24 rounded-lg px-2 py-1.5 text-sm tabular-nums"
        aria-label={`Precio de ${product.name}`}
      />
    </label>
  );
}

function Toggle({ on, onToggle, labelOn, labelOff, color = "leaf" }) {
  return (
    <button
      onClick={onToggle}
      role="switch"
      aria-checked={on}
      className={`flex items-center gap-2 rounded-full border-2 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide transition-all duration-150 cursor-pointer ${
        on
          ? color === "yellow"
            ? "border-brand-yellow bg-brand-yellow text-ink"
            : "border-leaf bg-leaf text-cream"
          : "border-[#463222] bg-[#241812] text-[#9c8265] hover:border-[#6b4f33]"
      }`}
    >
      <span
        className={`h-3.5 w-3.5 rounded-full transition-transform duration-200 ${
          on ? "translate-x-0 bg-cream" : "bg-[#6b4f33]"
        } ${on ? "" : ""}`}
      />
      {on ? labelOn : labelOff}
    </button>
  );
}

export default function AdminProducts() {
  const { products, categories, loading, applyProductPatch, toast } = useApp();
  const [uploadingId, setUploadingId] = useState(null);
  const fileRefs = useRef({});

  const catName = (id) => categories.find((c) => c.id === id)?.name || "—";

  const stats = {
    total: products.length,
    available: products.filter((p) => p.is_available).length,
    specials: products.filter((p) => p.is_special).length,
    pendingPrice: products.filter((p) => !(p.price > 0)).length,
  };

  const handleUpload = async (product, file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("warn", "Ese archivo no es una imagen.");
      return;
    }
    setUploadingId(product.id);
    try {
      const url = await uploadProductImage(file);
      await applyProductPatch(product.id, { image_url: url });
      toast("ok", `Foto de "${product.name}" actualizada`);
    } catch (e) {
      console.error(e);
      toast("err", "No se pudo subir la foto.");
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-night text-paper">
      {/* header */}
      <header className="border-b border-[#3a2817] bg-night-soft">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" />
            <div>
              <h1 className="font-display text-2xl uppercase tracking-wider text-brand-yellow">
                Panel Admin
              </h1>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#9c8265]">
                Catálogo y precios
              </p>
            </div>
          </div>
          <nav className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
            <span className="rounded-lg bg-brand-yellow px-4 py-2 text-ink">Productos</span>
            <Link
              to="/admin/orders"
              className="rounded-lg border-2 border-[#463222] px-4 py-2 text-paper/80 transition-colors hover:border-brand-yellow hover:text-brand-yellow"
            >
              Pedidos
            </Link>
            <Link
              to="/menu?service=mesa&table=1"
              className="rounded-lg border-2 border-[#463222] px-4 py-2 text-paper/80 transition-colors hover:border-brand-yellow hover:text-brand-yellow"
            >
              Ver menú
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* aviso modo */}
        <div
          className={`mb-5 flex items-start gap-2.5 rounded-lg border-2 px-4 py-3 text-sm font-bold ${
            IS_LIVE
              ? "border-leaf bg-leaf/10 text-[#86efac]"
              : "border-[#463222] bg-[#241812] text-[#d6b98c]"
          }`}
        >
          <Database className="mt-0.5 w-4 h-4 shrink-0" />
          {IS_LIVE
            ? "Conectado a Supabase: los cambios se guardan en la base y las fotos van al bucket product-images."
            : "Modo demo: los cambios se guardan en este navegador. Para producción cargá VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.local (esquema en supabase/migration.sql)."}
        </div>

        {/* stats */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Productos", value: stats.total, accent: "text-brand-yellow" },
            { label: "Disponibles", value: stats.available, accent: "text-[#86efac]" },
            { label: "Especiales", value: stats.specials, accent: "text-brand-red" },
            { label: "Sin precio", value: stats.pendingPrice, accent: "text-cobre" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border-2 border-[#3a2817] bg-night-soft p-4">
              <p className={`font-display text-4xl ${s.accent}`}>{s.value}</p>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9c8265]">
                {s.label}
              </p>
            </div>
          ))}
        </div>

        {/* listado */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20">
            <Loader2 className="w-7 h-7 animate-spin text-brand-yellow" />
            <span className="font-display text-lg uppercase tracking-wider text-[#9c8265]">
              Cargando catálogo…
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            {products.map((p) => {
              const uploading = uploadingId === p.id;
              return (
                <div
                  key={p.id}
                  className={`grid grid-cols-1 items-center gap-4 rounded-xl border-2 p-3.5 transition-colors lg:grid-cols-[96px_1fr_auto] ${
                    p.is_available
                      ? "border-[#3a2817] bg-night-soft"
                      : "border-[#3a2817] bg-night-soft/60 opacity-75"
                  }`}
                >
                  {/* foto + upload */}
                  <div className="relative h-24 w-24 overflow-hidden rounded-lg border-2 border-[#463222]">
                    <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                    {uploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-ink/70">
                        <Loader2 className="h-6 w-6 animate-spin text-brand-yellow" />
                      </div>
                    )}
                    <button
                      onClick={() => fileRefs.current[p.id]?.click()}
                      aria-label={`Cambiar foto de ${p.name}`}
                      className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-brand-red/95 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand-yellow transition-colors hover:bg-brand-red cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> Foto
                    </button>
                    <input
                      ref={(el) => (fileRefs.current[p.id] = el)}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleUpload(p, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </div>

                  {/* nombre + días */}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg uppercase tracking-wide text-paper">
                        {p.name}
                      </h3>
                      <span className="rounded bg-[#241812] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#d6b98c]">
                        {catName(p.category_id)}
                      </span>
                      {p.requires_chicken_purchase && (
                        <span
                          title="Solo se puede vender si el pedido incluye pollo broaster o al spiedo"
                          className="flex items-center gap-1 rounded bg-cobre/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cobre"
                        >
                          <Lock className="w-3 h-3" /> Requiere pollo
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#9c8265]">
                        Se sirve:
                      </span>
                      {DAYS.map((d) => {
                        const on = Boolean(p[d.key]);
                        return (
                          <button
                            key={d.key}
                            onClick={() =>
                              applyProductPatch(p.id, { [d.key]: !on }).then(() =>
                                toast("ok", `${p.name}: ${d.label} ${!on ? "activado" : "desactivado"}`)
                              )
                            }
                            aria-pressed={on}
                            title={d.label}
                            className={`flex h-7 w-7 items-center justify-center rounded-md border font-display text-xs transition-all duration-150 cursor-pointer ${
                              on
                                ? "border-brand-yellow-deep bg-brand-yellow text-ink shadow-[0_2px_0_#ca8a04]"
                                : "border-[#463222] bg-[#241812] text-[#6b5540] hover:border-[#6b4f33]"
                            }`}
                          >
                            {d.letter}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* precio + toggles */}
                  <div className="flex flex-wrap items-center gap-3">
                    <PriceCell
                      product={p}
                      onCommit={(n) => {
                        applyProductPatch(p.id, { price: n });
                        toast("ok", `${p.name} ahora cuesta ${fmtBs(n)}`);
                      }}
                    />
                    <Toggle
                      on={p.is_special}
                      color="yellow"
                      labelOn="Especial"
                      labelOff="Común"
                      onToggle={() => applyProductPatch(p.id, { is_special: !p.is_special })}
                    />
                    <Toggle
                      on={p.is_available}
                      labelOn="Disponible"
                      labelOff="Apagado"
                      onToggle={() => {
                        applyProductPatch(p.id, { is_available: !p.is_available });
                        toast(
                          p.is_available ? "warn" : "ok",
                          `${p.name} ${p.is_available ? "se ocultó del menú" : "volvió al menú"}`
                        );
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* acciones demo */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#463222] p-4">
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#9c8265]">
            <PackageOpen className="w-4 h-4" />
            Los precios pueden iniciar en 0: se cargan desde este panel.
          </p>
          <button
            onClick={() => {
              if (window.confirm("¿Restablecer el catálogo y los pedidos de la demo?")) {
                resetDemoData();
                window.location.reload();
              }
            }}
            className="flex items-center gap-2 rounded-lg border-2 border-brand-red px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-brand-red transition-all hover:-translate-y-0.5 hover:bg-brand-red hover:text-brand-yellow cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restablecer demo
          </button>
        </div>

        <p className="mt-6 flex items-center justify-center gap-2 pb-4 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#6b5540]">
          <Drumstick className="w-3.5 h-3.5" /> Pollos Joel · administración interna
        </p>
      </main>
    </div>
  );
}
