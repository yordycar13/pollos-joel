# 🐔 Pollos Joel — Ecosistema Digital

Sistema completo de pedidos para la pollería **Pollos Joel**: menú digital por QR
(en mesa y para llevar), pedidos por link (delivery), flujo de pre-pago y
post-pago, y panel de administración para productos y cocina/caja.

## Stack

| Capa         | Tecnología                                      |
| ------------ | ----------------------------------------------- |
| Frontend     | React 18 + Vite, React Router, Tailwind CSS v4  |
| Backend / DB | Supabase (PostgreSQL, Storage)                  |
| Moneda       | `Bs.` — formato único: `Bs. 85.00`              |
| Iconos       | `lucide-react` + SVG propios (mascota, logos)   |

> **Modo demo:** si no hay credenciales de Supabase en `.env.local`, la app
> funciona con un store local equivalente (localStorage), para probar todo de
> punta a punta sin tocar la base.

## Rutas

| Ruta                      | Descripción                                             |
| ------------------------- | ------------------------------------------------------- |
| `/`                       | Pantalla de entrada: elegir modalidad (QR mesa / pickup / delivery) |
| `/menu?service=mesa&table=X` | Menú digital desde el QR de la mesa X                |
| `/menu?service=pickup`    | Menú desde el QR del mostrador (para llevar)            |
| `/menu?service=delivery`  | Menú desde link de WhatsApp / redes sociales            |
| `/checkout`               | Datos de contacto + método y momento de pago (Pre/Post) |
| `/success?order=ID`       | Ticket con número de orden y seguimiento de cocina      |
| `/admin/login`           | Inicio de sesión y registro del equipo (Gmail + contraseña) |
| `/admin/products`         | Fotos (Storage), precios y disponibilidad de productos  |
| `/admin/orders`           | Caja confirma post-pagos · cocina avanza estados        |

## Cambiar el logo

Colocá tu archivo como `public/logo.jpg` (se sirve en `/logo.jpg`) y listo:
el componente `src/components/Logo.jsx` lo detecta automáticamente en todo el sitio
(inicio, menú, ticket de éxito y panel admin). Si el archivo no existe, se usa un
emblema de respaldo y, como último recurso, un logo SVG propio.

## Reglas de negocio

1. **Momento de pago**
   - *Pre-pago (default):* se paga al momento → el pedido entra **directo a cocina** (`paid` / `preparing`).
   - *Post-pago:* se paga al recibir/recoger → queda `unpaid` / `pending` hasta que **caja lo confirma** desde `/admin/orders`.
2. **Restricciones por día**
   - 🦆 **Pato al Spiedo** — SOLO domingos (`available_sunday = true`).
   - 🐷 **Lechón al Horno** — SOLO jueves + marcado `is_special = true`.
   - El menú filtra por día real y permite previsualizar cualquier día de la semana.
3. **Porciones extras condicionadas**
   - Arroz, papa y plátano tienen `requires_chicken_purchase = true`: solo se
     pueden agregar si ya hay un **Pollo a la Broaster** o **Pollo al Spiedo** en
     el carrito. Si no, se muestra la alerta correspondiente.
4. **Precios en 0**
   - El catálogo inicia con precios `0`; se muestran como *"Precio por definir"*
   - hasta que el administrador los cargue desde el panel.

## Base de datos (Supabase)

1. En tu proyecto Supabase, abrí **SQL Editor** y ejecutá
   [`supabase/migration.sql`](./supabase/migration.sql). Crea:
   - Tablas: `categories`, `products`, `orders`, `order_items`
   - Enums: `service_type`, `payment_timing`, `payment_method`, `payment_status`, `kitchen_status`
   - Políticas RLS (lectura/escritura anónima para el flujo de pedidos;
     **endurecer con Supabase Auth en producción**)
   - Bucket público `product-images` para las fotos del menú
   - Seed de categorías y productos (precios en `0`)
2. Copiá `.env.example` a `.env.local` y pegá tus claves
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

## Acceso al panel administrativo

Las rutas `/admin/products` y `/admin/orders` están protegidas por
`/admin/login`. El equipo puede registrarse con un correo `@gmail.com` y una
contraseña de al menos 8 caracteres.

- Con credenciales de Supabase configuradas, el registro y el inicio de
  sesión usan **Supabase Auth** y conservan la sesión en el navegador.
- Si el proyecto está en modo demo, las cuentas se validan localmente en el
  navegador para permitir pruebas sin configurar el backend.

En Supabase, habilita el proveedor **Email** en Authentication. Para producción
se recomienda mantener la confirmación de correo activada. Una cuenta recién
registrada deberá confirmar su dirección antes de iniciar sesión.

> La pantalla de acceso y las rutas protegidas son la base de la seguridad del
> panel. Antes de usar datos reales deben endurecerse también las políticas
> RLS y limitar qué cuentas autenticadas pueden administrar el catálogo y los
> pedidos.

## Correr localmente

```bash
npm install
npm run dev      # desarrollo
npm run build    # producción (salida en dist/)
```

## Estructura

```
pollos-joel/
├── .env.example
├── supabase/
│   └── migration.sql        # esquema + RLS + seed
└── src/
    ├── App.tsx              # router + toasts + alertas de reglas
    ├── context/AppContext.jsx   # carrito, reglas de negocio, persistencia
    ├── lib/
    │   ├── supabase.js      # cliente Supabase + store local (modo demo)
    │   ├── seed.js          # catálogo inicial
    │   └── utils.js         # moneda, días, helpers
    ├── components/
    │   ├── CategoryFilter.jsx
    │   ├── ProductCard.jsx
    │   ├── Cart.jsx
    │   ├── Logo.jsx · Reveal.jsx · Ticker.jsx
    └── pages/
        ├── Launcher.jsx     # selector de modalidad (QR mesa/pickup/delivery)
        ├── MenuPage.jsx     # menú con filtro por día de la semana
        ├── CheckoutPage.jsx # pre/post pago + QR/efectivo/tarjeta
        ├── SuccessPage.jsx  # número de orden + seguimiento de cocina
        ├── AdminProducts.jsx
        └── AdminOrders.jsx
```

## Flujo completo

```
QR mesa / QR mostrador / link WhatsApp
        │
        ▼
  Menú (filtra por día: pato dom · lechón jue · extras c/ pollo)
        │
        ▼
  Carrito (valida requires_chicken_purchase)
        │
        ▼
  Checkout ── Pre-pago ──► pagado → cocina inmediata
        └──── Post-pago ─► pendiente → caja confirma en /admin/orders
        │
        ▼
  /success?order=ID → ticket + estados (recibido→cocina→listo→entregado)
```
