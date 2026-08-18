// Utilidades compartidas: moneda, días de la semana, helpers.

export const fmtBs = (n) => `Bs. ${Number(n || 0).toFixed(2)}`;

// Orden Lunes -> Domingo (índice 0 = Lunes, 6 = Domingo)
export const DAYS = [
  { key: "available_monday", label: "Lunes", short: "Lun", letter: "L", js: 1 },
  { key: "available_tuesday", label: "Martes", short: "Mar", letter: "M", js: 2 },
  { key: "available_wednesday", label: "Miércoles", short: "Mié", letter: "X", js: 3 },
  { key: "available_thursday", label: "Jueves", short: "Jue", letter: "J", js: 4 },
  { key: "available_friday", label: "Viernes", short: "Vie", letter: "V", js: 5 },
  { key: "available_saturday", label: "Sábado", short: "Sáb", letter: "S", js: 6 },
  { key: "available_sunday", label: "Domingo", short: "Dom", letter: "D", js: 0 },
];

export const todayIdx = () => (new Date().getDay() + 6) % 7;

export const productAvailableOn = (product, dayIdx) =>
  Boolean(product?.[DAYS[dayIdx]?.key]);

export const SERVICE_LABELS = {
  mesa: "En mesa",
  pickup: "Para llevar",
  delivery: "Delivery",
};

export const PAYMENT_METHOD_LABELS = {
  qr: "QR",
  cash: "Efectivo",
  card: "Tarjeta",
};

export const KITCHEN_LABELS = {
  pending: "Esperando caja",
  preparing: "En cocina",
  ready: "Listo",
  delivered: "Entregado",
  cancelled: "Anulado",
};

export const PAYMENT_STATUS_LABELS = {
  unpaid: "Pago pendiente en caja",
  verifying: "QR por verificar en caja",
  paid: "Pago verificado",
};

export const fmtTurn = (n) =>
  `T-${String(n || 0).padStart(3, "0")}`;

export const KITCHEN_FLOW = ["pending", "preparing", "ready", "delivered"];

export const pad4 = (n) => String(n).padStart(4, "0");

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
