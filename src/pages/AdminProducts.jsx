import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  Loader2,
  Star,
  Lock,
  RotateCcw,
  PackageOpen,
  Database,
  AlertTriangle,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { uploadProductImage, resetDemoData, IS_LIVE } from "../lib/supabase";
import { fmtBs, DAYS } from "../lib/utils";
import Logo from "../components/Logo";
import AdminLogoutButton from "../components/AdminLogoutButton";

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
      aria-pressed={on}
      className={`flex cursor-pointer items-center gap-2 rounded-full border-2 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider transition-all duration-150 ${
        on
          ? color === "leaf"
            ? "border-leaf bg-leaf/15 text-[#86efac]"
            : "border-brand-yellow bg-brand-yellow/15 text-brand-yellow"
          : "border-[#463222] text-[#8a7358] hover:border-[#8a7358]"
      }`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full transition-colors ${
          on ? (color === "leaf" ? "bg-leaf" : "bg-brand-yellow") : "bg-[#463222]"
        }`}
      />
      {on ? labelOn : labelOff}
    </button>
  );
}

function DayToggles({ product, onPatch }) {
  return (
    <div className="flex flex-wrap gap-1">
      {DAYS.map((d) => {
        const on = Boolean(product[d.key]);
        return (
          <button
            key={d.key}
            onClick={() => onPatch({ [d.key]: !on })}
            title={`${d.label}: ${on ? "disponible" : "no disponible"}`}
            aria-pressed={on}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border-2 font-display text-xs transition-all duration-150 ${
              on
                ? "border-brand-yellow-deep bg-brand-yellow text-ink shadow-[0_2px_0_#ca8a04]"
                : "border-[#463222] text-[#8a7358] hover:border-[#8a7358]"
            }`}
          >
            {d.letter}
          </button>
        );
      })}
    </div>
  );
}

export default function AdminProducts() {
  const { categories, products, loading, loadError, reload, patchProduct, toast } = useApp();
  const [uploadingId, setUploadingId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const fileRefs = useRef({});

  const patch = async (id, p, msg) => {
    setSavingId(id);
    try {
      await patchProduct(id, p);
      if (msg) toast("ok", msg);
    } catch (e) {
      console.error(e);
      toast("err", "No se pudo guardar el cambio.");
    } finally {
      setSavingId(null);
    }
  };

  const onFile = async (product, file) => {
    if (!file) return;
    setUploadingId(product.id);
    try {
      const url = await uploadProductImage(file);
      await patchProduct(product.id, { image_url: url });
      toast("ok", `Foto de "${product.name}" actualizada`);
    } catch (e) {
      console.error(e);
      toast(
        "err",
        IS_LIVE
          ? "Falló la subida a Storage. Revisá el bucket product-images."
          : "No se pudo guardar la imagen."
      );
    } finally {
      setUploadingId(null);
      if (fileRefs.current[product.id]) fileRefs.current[product.id].value = "";
    }
  };

  const noPriceCount = products.filter((p) => !(p.price > 0)).length;

  return (
    <div className="min-h-screen bg-night text-paper">
      <header className="border-b border-[#3a2817] bg-night-soft">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" />
            <div>
              <h1 className="font-display text-2xl uppercase tracking-wider text-brand-yellow">
                Panel Admin
              </h1>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#9c8265]">
                Productos del menú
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
            <AdminLogoutButton />
          </nav>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 pb-3 text-[11px] font-extrabold uppercase tracking-wider">
          <span
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${
              IS_LIVE ? "bg-leaf/20 text-[#86efac]" : "bg-cobre/20 text-cobre"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {IS_LIVE ? "Conectado a Supabase" : "Modo demo (datos locales)"}
          </span>
          {noPriceCount > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-cobre/20 px-3 py-1 text-cobre">
              <AlertTriangle className="w-3.5 h-3.5" />
              {noPriceCount} producto{noPriceCount > 1 ? "s" : ""} sin precio
            </span>
          )}
          <button
            onClick={() => {
              if (window.confirm("¿Reiniciar el catálogo de demostración? Se pierden los cambios locales.")) {
                resetDemoData();
                reload();
                toast("ok", "Catálogo demo reiniciado.");
              }
            }}
            className="ml-auto flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#463222] px-3 py-1 text-[#d6b98c] transition-colors hover:border-brand-yellow hover:text-brand-yellow"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reiniciar demo
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {loadError && (
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-brand-red bg-night-soft p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-brand-red" />
            <p className="font-display text-xl uppercase">{loadError}</p>
            <button
              onClick={reload}
              className="btn-chunky cursor-pointer rounded-lg bg-brand-red px-5 py-2.5 font-display uppercase tracking-wider text-cream"
            >
              Reintentar
            </button>
          </div>
        )}

        {loading && !loadError && (
          <div className="flex items-center justify-center gap-3 py-24">
            <Loader2 className="w-7 h-7 animate-spin text-brand-yellow" />
            <span className="font-display text-lg uppercase tracking-wider text-[#9c8265]">
              Cargando el menú…
            </span>
          </div>
        )}

        {!loading &&
          !loadError &&
          categories.map((cat) => {
            const prods = products.filter((p) => p.category_id === cat.id);
            if (!prods.length) return null;
            return (
              <section key={cat.id} className="mb-8">
                <h2 className="mb-3 flex items-center gap-2 font-display text-xl uppercase tracking-wider text-brand-yellow">
                  {cat.name}
                  <span className="rounded-full bg-[#241812] px-2 py-0.5 text-[10px] font-body font-extrabold text-[#9c8265]">
                    {prods.length}
                  </span>
                </h2>
                <div className="space-y-3">
                  {prods.map((p) => (
                    <article
                      key={p.id}
                      className={`grid grid-cols-1 gap-4 rounded-xl border-2 p-3 transition-colors lg:grid-cols-[110px_1fr_auto] ${
                        p.is_available ? "border-[#3a2817] bg-night-soft" : "border-[#3a2817] bg-night-soft opacity-60"
                      }`}
                    >
                      {/* foto + upload */}
                      <div className="relative h-24 w-full overflow-hidden rounded-lg lg:h-22 lg:w-27.5">
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                        {uploadingId === p.id && (
                          <div className="absolute inset-0 flex items-center justify-center bg-ink/70">
                            <Loader2 className="h-6 w-6 animate-spin text-brand-yellow" />
                          </div>
                        )}
                        <label className="group absolute bottom-1 right-1 flex cursor-pointer items-center gap-1 rounded-md bg-ink/85 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-brand-yellow transition-colors hover:bg-brand-red hover:text-brand-yellow">
                          <Upload className="h-3 w-3" /> Foto
                          <input
                            ref={(el) => (fileRefs.current[p.id] = el)}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => onFile(p, e.target.files?.[0])}
                          />
                        </label>
                      </div>

                      {/* datos */}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base uppercase tracking-wide">{p.name}</h3>
                          {p.is_special && (
                            <span className="flex items-center gap-1 rounded bg-brand-red px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-brand-yellow">
                              <Star className="h-2.5 w-2.5 fill-current" /> Especial
                            </span>
                          )}
                          {p.requires_chicken_purchase && (
                            <span className="flex items-center gap-1 rounded bg-[#241812] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#d6b98c]">
                              <Lock className="h-2.5 w-2.5" /> Requiere pollo
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-[#9c8265]">{p.description}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                          <PriceCell
                            product={p}
                            onCommit={(n) =>
                              patch(p.id, { price: n }, n > 0 ? `Precio de "${p.name}" → ${fmtBs(n)}` : null)
                            }
                          />
                          {savingId === p.id && <Loader2 className="h-4 w-4 animate-spin text-brand-yellow" />}
                          {!(p.price > 0) && (
                            <span className="rounded bg-cobre/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-cobre">
                              Sin precio
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5">
                          <DayToggles product={p} onPatch={(pp) => patch(p.id, pp)} />
                        </div>
                      </div>

                      {/* activar / desactivar */}
                      <div className="flex items-start justify-end">
                        <Toggle
                          on={p.is_available}
                          onToggle={() =>
                            patch(
                              p.id,
                              { is_available: !p.is_available },
                              p.is_available ? `"${p.name}" desactivado` : `"${p.name}" activado`
                            )
                          }
                          labelOn="Activo"
                          labelOff="Oculto"
                        />
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}

        {!loading && !loadError && products.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-[#463222] py-20 text-center">
            <PackageOpen className="w-12 h-12 text-[#463222]" />
            <p className="font-display text-2xl uppercase text-[#9c8265]">Catálogo vacío</p>
            <p className="text-sm font-semibold text-[#6b5540]">
              Corré supabase/migration.sql en SQL Editor para cargar el catálogo inicial.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
