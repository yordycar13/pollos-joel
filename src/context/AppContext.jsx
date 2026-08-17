import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { fetchMenu, updateProduct } from "../lib/supabase";
import { CHICKEN_CATEGORY_IDS } from "../lib/seed";
import { uid } from "../lib/utils";

const CART_KEY = "pj_cart_v1";

const AppCtx = createContext(null);

export function AppProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [rawCart, setRawCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState([]);
  const [ruleAlert, setRuleAlert] = useState(null);
  const timers = useRef({});

  useEffect(() => {
    let alive = true;
    fetchMenu()
      .then(({ categories: c, products: p }) => {
        if (!alive) return;
        setCategories(c);
        setProducts(p);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        if (!alive) return;
        setLoadError("No pudimos cargar el menú. Revisá tu conexión.");
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(rawCart));
    } catch {}
  }, [rawCart]);

  // ---------- toasts ----------
  const toast = useCallback((type, msg) => {
    const id = uid();
    setToasts((t) => [...t.slice(-3), { id, type, msg }]);
    timers.current[id] = setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 2800);
  }, []);

  // ---------- alerta de regla de negocio ----------
  const showRuleAlert = useCallback((title, msg) => {
    setRuleAlert({ id: uid(), title, msg });
  }, []);
  const closeRuleAlert = useCallback(() => setRuleAlert(null), []);

  // ---------- carrito ----------
  const hasChicken = useMemo(
    () =>
      rawCart.some(({ id, qty }) => {
        const p = products.find((x) => x.id === id);
        return p && qty > 0 && CHICKEN_CATEGORY_IDS.includes(p.category_id);
      }),
    [rawCart, products]
  );

  const addToCart = useCallback(
    (product) => {
      if (!product) return false;
      if (product.price <= 0) {
        toast("warn", `${product.name}: precio aún no definido por el admin.`);
        return false;
      }
      if (product.requires_chicken_purchase && !hasChicken) {
        showRuleAlert(
          "Las porciones extra acompañan a un pollo",
          `Para agregar "${product.name}" primero necesitás al menos un producto de Pollos a la Broaster o Pollos al Spiedo en tu pedido.`
        );
        return false;
      }
      setRawCart((cart) => {
        const found = cart.find((i) => i.id === product.id);
        if (found)
          return cart.map((i) =>
            i.id === product.id ? { ...i, qty: i.qty + 1 } : i
          );
        return [...cart, { id: product.id, qty: 1 }];
      });
      toast("ok", `${product.name} agregado al pedido`);
      return true;
    },
    [hasChicken, showRuleAlert, toast]
  );

  const incItem = useCallback((productId) => {
    setRawCart((cart) =>
      cart.map((i) => (i.id === productId ? { ...i, qty: i.qty + 1 } : i))
    );
  }, []);

  const decItem = useCallback((productId) => {
    setRawCart((cart) =>
      cart
        .map((i) => (i.id === productId ? { ...i, qty: i.qty - 1 } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeItem = useCallback(
    (productId) => {
      const p = products.find((x) => x.id === productId);
      setRawCart((cart) => cart.filter((i) => i.id !== productId));
      // Si al quitar el último pollo quedan extras huérfanos, se retiran.
      const remaining = rawCart.filter((i) => i.id !== productId);
      const stillChicken = remaining.some(({ id, qty }) => {
        const prod = products.find((x) => x.id === id);
        return prod && qty > 0 && CHICKEN_CATEGORY_IDS.includes(prod.category_id);
      });
      const removingChicken =
        p && CHICKEN_CATEGORY_IDS.includes(p.category_id) && !stillChicken;
      if (removingChicken) {
        setRawCart((cart) =>
          cart.filter((i) => {
            const prod = products.find((x) => x.id === i.id);
            return !(prod && prod.requires_chicken_purchase);
          })
        );
        toast("warn", "Quitamos las porciones extra: quedaron sin pollo.");
      }
    },
    [products, rawCart, toast]
  );

  const clearCart = useCallback(() => setRawCart([]), []);

  const cartItems = useMemo(
    () =>
      rawCart
        .map(({ id, qty }) => {
          const product = products.find((p) => p.id === id);
          return product ? { product, qty } : null;
        })
        .filter(Boolean),
    [rawCart, products]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((s, i) => s + i.qty, 0),
    [cartItems]
  );
  const cartTotal = useMemo(
    () => cartItems.reduce((s, i) => s + i.product.price * i.qty, 0),
    [cartItems]
  );

  // ---------- admin: patch de producto (persiste en Supabase/local) ----------
  const applyProductPatch = useCallback(
    async (id, patch) => {
      setProducts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      try {
        await updateProduct(id, patch);
      } catch (e) {
        console.error(e);
        toast("err", "No se pudo guardar el cambio.");
      }
    },
    [toast]
  );

  const value = {
    categories,
    products,
    loading,
    loadError,
    cartItems,
    cartCount,
    cartTotal,
    hasChicken,
    addToCart,
    incItem,
    decItem,
    removeItem,
    clearCart,
    toasts,
    toast,
    ruleAlert,
    showRuleAlert,
    closeRuleAlert,
    applyProductPatch,
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp debe usarse dentro de AppProvider");
  return ctx;
}
