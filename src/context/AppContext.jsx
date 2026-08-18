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
import { uid } from "../lib/utils";

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const CART_KEY = "pj_cart_v1";
const CHICKEN_CATEGORIES = ["c-broaster", "c-spiedo"];

export function AppProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [cartItems, setCartItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState([]);
  const [ruleAlert, setRuleAlert] = useState(null);
  const toastTimers = useRef({});

  // ---- carga del catálogo ----
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { categories: cats, products: prods } = await fetchMenu();
      setCategories(cats);
      setProducts(prods);
    } catch (e) {
      console.error(e);
      setLoadError("No pudimos cargar el menú. Revisá tu conexión.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ---- persistencia del carrito (solo ids + cantidades) ----
  useEffect(() => {
    try {
      localStorage.setItem(
        CART_KEY,
        JSON.stringify(cartItems.map(({ product, qty }) => ({ id: product.id, qty })))
      );
    } catch {
      /* sin espacio: se ignora */
    }
  }, [cartItems]);

  // ---- toasts ----
  const toast = useCallback((type, msg) => {
    const id = uid();
    setToasts((ts) => [...ts.slice(-2), { id, type, msg }]);
    toastTimers.current[id] = setTimeout(() => {
      setToasts((ts) => ts.filter((t) => t.id !== id));
      delete toastTimers.current[id];
    }, 3800);
  }, []);

  useEffect(
    () => () => Object.values(toastTimers.current).forEach(clearTimeout),
    []
  );

  // ---- alertas de reglas de negocio ----
  const showRuleAlert = useCallback((title, msg) => {
    setRuleAlert({ id: uid(), title, msg });
  }, []);
  const closeRuleAlert = useCallback(() => setRuleAlert(null), []);

  // ---- carrito ----
  const hasChicken = useMemo(
    () =>
      cartItems.some(({ product }) =>
        CHICKEN_CATEGORIES.includes(product.category_id)
      ),
    [cartItems]
  );

  const addToCart = useCallback(
    (product) => {
      // Regla: las porciones extra requieren un pollo en el carrito
      if (product.requires_chicken_purchase && !hasChicken) {
        showRuleAlert(
          "Primero elegí tu pollo",
          "Las porciones extra (arroz, papa, plátano) solo se pueden sumar si tu pedido ya lleva un Pollo a la Broaster o al Spiedo."
        );
        return false;
      }
      setCartItems((items) => {
        const found = items.find((it) => it.product.id === product.id);
        if (found) {
          return items.map((it) =>
            it.product.id === product.id ? { ...it, qty: it.qty + 1 } : it
          );
        }
        return [...items, { product, qty: 1 }];
      });
      return true;
    },
    [hasChicken, showRuleAlert]
  );

  const incItem = useCallback((productId) => {
    setCartItems((items) =>
      items.map((it) =>
        it.product.id === productId ? { ...it, qty: it.qty + 1 } : it
      )
    );
  }, []);

  const decItem = useCallback((productId) => {
    setCartItems((items) =>
      items
        .map((it) =>
          it.product.id === productId ? { ...it, qty: it.qty - 1 } : it
        )
        .filter((it) => it.qty > 0)
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setCartItems((items) => items.filter((it) => it.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCartItems([]), []);

  const cartCount = useMemo(
    () => cartItems.reduce((s, it) => s + it.qty, 0),
    [cartItems]
  );
  const cartTotal = useMemo(
    () => cartItems.reduce((s, it) => s + it.qty * it.product.price, 0),
    [cartItems]
  );

  // ---- admin: aplicar parche local tras updateProduct ----
  const patchProduct = useCallback(async (id, patch) => {
    const updated = await updateProduct(id, patch);
    setProducts((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    setCartItems((items) =>
      items.map((it) =>
        it.product.id === id ? { ...it, product: { ...it.product, ...patch } } : it
      )
    );
    return updated;
  }, []);

  const value = useMemo(
    () => ({
      categories,
      products,
      loading,
      loadError,
      reload: load,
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
      patchProduct,
    }),
    [
      categories,
      products,
      loading,
      loadError,
      load,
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
      patchProduct,
    ]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
