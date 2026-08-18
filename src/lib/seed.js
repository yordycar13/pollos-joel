// Catálogo inicial de Pollos Joel (modo demo).
// En modo live estos datos viven en Supabase (supabase/migration.sql).

const IMG_BROASTER =
  "https://image.qwenlm.ai/generated-images/f6e414e8-48b5-44cf-b356-03245954387b/_result.png";
const IMG_SPIEDO =
  "https://image.qwenlm.ai/generated-images/f6e414e8-48b5-44cf-b356-03245954387b/_result.png";
const IMG_PATO =
  "https://image.qwenlm.ai/generated-images/16f40e54-b8f9-4bca-96ba-2a30f6ce1939/_result.png";
const IMG_LECHON =
  "https://image.qwenlm.ai/generated-images/6a8f528e-c3c7-4749-9433-18114f20f14d/_result.png";
const IMG_ARROZ =
  "https://image.qwenlm.ai/generated-images/67276b1b-46c8-47f8-815b-a2e4c5610382/_result.png";
const IMG_PAPA =
  "https://image.qwenlm.ai/generated-images/924a97a9-0f02-4c90-b051-b352c84883b9/_result.png";
const IMG_PLATANO =
  "https://image.qwenlm.ai/generated-images/14b17669-5143-4d8a-9853-9d0d5d913b23/_result.png";
const IMG_REFRESCO =
  "https://image.qwenlm.ai/generated-images/c6e9129e-0821-472e-a99c-ba360000b094/_result.png";
const IMG_LIMONADA =
  "https://image.qwenlm.ai/generated-images/8c758b8b-f939-4e8f-994a-c956d834c996/_result.png";

export const CATEGORIES_SEED = [
  {
    id: "c-broaster",
    name: "Pollos a la Broaster",
    description: "Crocantes por fuera, jugosos por dentro. Recién salidos de la broastera.",
    display_order: 1,
    icon: "drumstick",
  },
  {
    id: "c-spiedo",
    name: "Pollos al Spiedo",
    description: "Dorados frente al fuego, con ese ahumado que solo da el spiedo.",
    display_order: 2,
    icon: "flame",
  },
  {
    id: "c-especiales",
    name: "Especiales de la Casa",
    description: "Salen según el día: mirá el calendario y no te los pierdas.",
    display_order: 3,
    icon: "crown",
  },
  {
    id: "c-extras",
    name: "Porciones Extra",
    description: "Para completar tu pollo. Se suman si tu pedido ya lleva pollo.",
    display_order: 4,
    icon: "serving",
  },
  {
    id: "c-bebidas",
    name: "Bebidas",
    description: "Bien heladas para acompañar.",
    display_order: 5,
    icon: "cup",
  },
];

const ALL_DAYS = {
  available_monday: true,
  available_tuesday: true,
  available_wednesday: true,
  available_thursday: true,
  available_friday: true,
  available_saturday: true,
  available_sunday: true,
};
const NO_DAYS = {
  available_monday: false,
  available_tuesday: false,
  available_wednesday: false,
  available_thursday: false,
  available_friday: false,
  available_saturday: false,
  available_sunday: false,
};

export const PRODUCTS_SEED = [
  // ---- Broaster ----
  {
    id: "p-bro-14", category_id: "c-broaster", name: "1/4 Pollo Broaster",
    description: "Pieza crocante recién salida de la broastera.", price: 35,
    is_available: true, image_url: IMG_BROASTER, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa y plátano.",
  },
  {
    id: "p-bro-12", category_id: "c-broaster", name: "1/2 Pollo Broaster",
    description: "La mitad exacta para un hambre seria.", price: 65,
    is_available: true, image_url: IMG_BROASTER, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa y plátano.",
  },
  {
    id: "p-bro-ent", category_id: "c-broaster", name: "Pollo Entero Broaster",
    description: "El pollo completo para compartir en familia.", price: 120,
    is_available: true, image_url: IMG_BROASTER, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa, plátano y ensalada fresca.",
  },
  {
    id: "p-bro-alitas", category_id: "c-broaster", name: "Alitas Broaster x6",
    description: "Seis alitas doradas con nuestras salsas.", price: 42,
    is_available: true, image_url: IMG_BROASTER, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye papas fritas y dos salsas.",
  },
  // ---- Spiedo ----
  {
    id: "p-spi-14", category_id: "c-spiedo", name: "1/4 Pollo al Spiedo",
    description: "Dorado frente al fuego, con ese ahumado del spiedo.", price: 30,
    is_available: true, image_url: IMG_SPIEDO, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa y plátano.",
  },
  {
    id: "p-spi-12", category_id: "c-spiedo", name: "1/2 Pollo al Spiedo",
    description: "Media vuelta al fuego: piel brillante.", price: 58,
    is_available: true, image_url: IMG_SPIEDO, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa y plátano.",
  },
  {
    id: "p-spi-ent", category_id: "c-spiedo", name: "Pollo Entero al Spiedo",
    description: "El clásico de la casa, entero y girando.", price: 110,
    is_available: true, image_url: IMG_SPIEDO, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa, plátano y ensalada fresca.",
  },
  // ---- Especiales ----
  {
    // SOLO domingos
    id: "p-pato", category_id: "c-especiales", name: "Pato al Spiedo",
    description: "Piel lacada y crocante. Solo los domingos, hasta agotar.", price: 150,
    is_available: true, image_url: IMG_PATO,
    ...NO_DAYS, available_sunday: true,
    requires_chicken_purchase: false, is_special: false,
    includes: "Incluye arroz, papa y ensalada. Entero para 3-4 personas.",
  },
  {
    // SOLO jueves + especial de la casa
    id: "p-lechon", category_id: "c-especiales", name: "Lechón al Horno",
    description: "Cuerito crocante horneado desde la madrugada. Solo jueves.", price: 85,
    is_available: true, image_url: IMG_LECHON,
    ...NO_DAYS, available_thursday: true,
    requires_chicken_purchase: false, is_special: true,
    includes: "Incluye papa, choclo y llajua de la casa.",
  },
  // ---- Extras (requieren pollo en el pedido) ----
  {
    id: "p-arroz", category_id: "c-extras", name: "Arroz Extra",
    description: "Porción generosa de arroz graneado.", price: 8,
    is_available: true, image_url: IMG_ARROZ, ...ALL_DAYS,
    requires_chicken_purchase: true, is_special: false,
    includes: "Porción individual extra.",
  },
  {
    id: "p-papa", category_id: "c-extras", name: "Papa Extra",
    description: "Papas doradas con sal de la casa.", price: 10,
    is_available: true, image_url: IMG_PAPA, ...ALL_DAYS,
    requires_chicken_purchase: true, is_special: false,
    includes: "Porción individual extra.",
  },
  {
    id: "p-platano", category_id: "c-extras", name: "Plátano Extra",
    description: "Plátano frito caramelizado.", price: 8,
    is_available: true, image_url: IMG_PLATANO, ...ALL_DAYS,
    requires_chicken_purchase: true, is_special: false,
    includes: "Porción individual extra.",
  },
  // ---- Bebidas ----
  {
    id: "p-refresco", category_id: "c-bebidas", name: "Refresco 1.5L",
    description: "Bien helado, directo de la conservadora.", price: 15,
    is_available: true, image_url: IMG_REFRESCO, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Botella de 1.5 litros.",
  },
  {
    id: "p-limonada", category_id: "c-bebidas", name: "Limonada de la Casa 1L",
    description: "Exprimida al momento, con hierbabuena.", price: 12,
    is_available: true, image_url: IMG_LIMONADA, ...ALL_DAYS,
    requires_chicken_purchase: false, is_special: false,
    includes: "Jarra de 1 litro.",
  },
];
