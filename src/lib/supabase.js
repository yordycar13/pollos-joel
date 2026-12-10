// =============================================================
// Pollos Joel — capa de datos Supabase
// Si hay credenciales en .env.local se usa Supabase real
// (PostgreSQL + Storage). Si no, un store local equivalente
// para que la demo funcione de punta a punta.
// El esquema completo está en supabase/migration.sql.
// =============================================================
import { createClient } from "@supabase/supabase-js";
import { CATEGORIES_SEED, PRODUCTS_SEED } from "./seed";

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  "";
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export const IS_LIVE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let _client = null;
export function getSupabase() {
  if (!IS_LIVE) return null;
  if (!_client) _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return _client;
}

// ---------------- store local (modo demo) ----------------
const LS = {
  products: "pj_products_v1",
  orders: "pj_orders_v1",
  seq: "pj_order_seq_v1",
};

const wait = (ms = 180) => new Promise((r) => setTimeout(r, ms));

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("No se pudo guardar en localStorage", e);
  }
}

function localProducts() {
  const existing = readLS(LS.products, null);
  if (existing && Array.isArray(existing) && existing.length) return existing;
  writeLS(LS.products, PRODUCTS_SEED);
  return PRODUCTS_SEED;
}

export function resetDemoData() {
  localStorage.removeItem(LS.products);
  localStorage.removeItem(LS.orders);
  localStorage.removeItem(LS.seq);
}

// ---------------- turno del día (T-001, T-002, ...) ----------------
const dayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
};

async function nextTurnNumber(db) {
  if (db) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const { count, error } = await db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .gte("created_at", start.toISOString());
    if (error) throw error;
    return (count || 0) + 1;
  }
  const key = `pj_turn_${dayKey()}`;
  const n = readLS(key, 0) + 1;
  writeLS(key, n);
  return n;
}

// ---------------- API pública ----------------

export async function fetchMenu() {
  const db = getSupabase();
  if (db) {
    const [cats, prods] = await Promise.all([
      db.from("categories").select("*").order("display_order"),
      db.from("products").select("*").order("name"),
    ]);
    if (cats.error) throw cats.error;
    if (prods.error) throw prods.error;
    return { categories: cats.data, products: prods.data };
  }
  await wait();
  return {
    categories: CATEGORIES_SEED.slice().sort((a, b) => a.display_order - b.display_order),
    products: localProducts(),
  };
}

export async function updateProduct(id, patch) {
  const db = getSupabase();
  if (db) {
    // No usamos .select().single() en el PATCH: con algunas políticas RLS
    // Supabase puede aplicar la actualización pero devolver una representación
    // vacía, lo que provoca el error "result contains 0 rows".
    const { error: updateError } = await db
      .from("products")
      .update(patch)
      .eq("id", id);
    if (updateError) throw updateError;

    // Verificamos por separado que el producto exista y que el cambio esté
    // persistido. maybeSingle() no lanza error cuando no encuentra filas.
    const { data: updated, error: readError } = await db
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (readError) throw readError;
    if (!updated) {
      throw new Error(`No se encontró el producto "${id}" después de actualizarlo.`);
    }

    const persisted = Object.entries(patch).every(([key, value]) => {
      const current = updated[key];
      if (value === null || value === undefined) return current == null;
      if (typeof value === "number") return Number(current) === value;
      return current === value;
    });
    if (!persisted) {
      throw new Error(`Supabase no pudo guardar todos los cambios de "${id}".`);
    }

    return updated;
  }
  await wait(120);
  const products = localProducts().map((p) => (p.id === id ? { ...p, ...patch } : p));
  writeLS(LS.products, products);
  return products.find((p) => p.id === id);
}

// Subida de fotos: Supabase Storage (bucket product-images) o dataURL local.
export async function uploadProductImage(file) {
  const db = getSupabase();
  if (db) {
    const path = `products/${Date.now()}-${file.name.replace(/\s+/g, "-")}`;
    const { error } = await db.storage
      .from("product-images")
      .upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error;
    const { data } = db.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  }
  await wait(250);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function createOrder({
  service_type,
  table_number,
  customer_name,
  customer_phone,
  customer_address,
  payment_timing,
  payment_method,
  notes,
  items, // [{ product_id, quantity, unit_price, name }]
}) {
  const total = items.reduce((s, it) => s + it.unit_price * it.quantity, 0);
  // Pre-pago por QR => "verifying": el pago existe pero caja debe
  // validar el comprobante antes de soltar la comanda a cocina.
  const payment_status = payment_timing === "prepaid" ? "verifying" : "unpaid";
  const kitchen_status = "pending";

  const db = getSupabase();
  const turn_number = await nextTurnNumber(db);

  if (db) {
    const { data: order, error } = await db
      .from("orders")
      .insert({
        service_type,
        table_number: table_number || null,
        customer_name: customer_name || null,
        turn_number,
        customer_phone: customer_phone || null,
        customer_address: customer_address || null,
        payment_timing,
        payment_method,
        payment_status,
        kitchen_status,
        total_amount: total,
        notes: notes || null,
      })
      .select()
      .single();
    if (error) throw error;
    const { error: itemsError } = await db.from("order_items").insert(
      items.map((it) => ({
        order_id: order.id,
        product_id: it.product_id,
        quantity: it.quantity,
        unit_price: it.unit_price,
      }))
    );
    if (itemsError) throw itemsError;
    return { ...order, items };
  }

  await wait(450);
  const orders = readLS(LS.orders, []);
  const seq = readLS(LS.seq, 0) + 1;
  writeLS(LS.seq, seq);
  const order = {
    id: `local-${seq}-${Date.now().toString(36)}`,
    order_number: seq,
    service_type,
    table_number: table_number || null,
    customer_name: customer_name || null,
    turn_number,
    customer_phone: customer_phone || null,
    customer_address: customer_address || null,
    payment_timing,
    payment_method,
    payment_status,
    kitchen_status,
    total_amount: total,
    notes: notes || null,
    created_at: new Date().toISOString(),
    items,
  };
  writeLS(LS.orders, [order, ...orders]);
  return order;
}

export async function getOrder(id) {
  const db = getSupabase();
  if (db) {
    const { data, error } = await db
      .from("orders")
      .select("*, items:order_items(*, product:products(name, image_url))")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  }
  await wait(200);
  const orders = readLS(LS.orders, []);
  return orders.find((o) => o.id === id) || null;
}

export async function fetchOrders() {
  const db = getSupabase();
  if (db) {
    const { data, error } = await db
      .from("orders")
      .select("*, items:order_items(*, product:products(name, image_url))")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }
  await wait(200);
  return readLS(LS.orders, []);
}

// Caja verifica el pago (QR o efectivo/tarjeta) -> la comanda pasa a cocina.
export async function confirmPayment(orderId) {
  const db = getSupabase();
  if (db) {
    const { data, error } = await db
      .from("orders")
      .update({ payment_status: "paid", kitchen_status: "preparing" })
      .eq("id", orderId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  await wait(200);
  const orders = readLS(LS.orders, []).map((o) =>
    o.id === orderId ? { ...o, payment_status: "paid", kitchen_status: "preparing" } : o
  );
  writeLS(LS.orders, orders);
  return orders.find((o) => o.id === orderId);
}

export async function setKitchenStatus(orderId, kitchen_status) {
  const db = getSupabase();
  if (db) {
    const { data, error } = await db
      .from("orders")
      .update({ kitchen_status })
      .eq("id", orderId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  await wait(150);
  const orders = readLS(LS.orders, []).map((o) =>
    o.id === orderId ? { ...o, kitchen_status } : o
  );
  writeLS(LS.orders, orders);
  return orders.find((o) => o.id === orderId);
}
