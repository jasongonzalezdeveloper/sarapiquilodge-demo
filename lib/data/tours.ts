/**
 * Contenido de "Explore Sarapiquí". Los textos son de ejemplo: duración, precio y
 * operador están por confirmar con el cliente, por eso no se inventan.
 */
export interface Tour {
  slug: string;
  name: string;
  summary: string;
  description: string;
  duration: string;
  price: string;
  bring: string[];
  photos: string[];
}

const pending = { duration: "Por confirmar", price: "Consultar" };

export const TOURS: Tour[] = [
  {
    slug: "rafting",
    name: "Rafting",
    summary: "Bajar los rápidos del río rodeado de bosque.",
    description:
      "Recorrido en balsa por el río, con guía. Texto de ejemplo: el nivel de dificultad y el punto de salida están por confirmar.",
    ...pending,
    bring: ["Ropa que se pueda mojar", "Zapatos amarrados o sandalias de correa", "Bloqueador solar", "Muda de ropa"],
    photos: ["/img/rio.jpg", "/img/aereo.jpg"],
  },
  {
    slug: "canopy",
    name: "Canopy",
    summary: "Cables entre las copas de los árboles.",
    description:
      "Circuito de cables entre plataformas con equipo de seguridad y guías. Texto de ejemplo: la cantidad de cables está por confirmar.",
    ...pending,
    bring: ["Zapatos cerrados", "Pantalón cómodo", "Repelente"],
    photos: ["/img/aereo.jpg", "/img/rio.jpg"],
  },
  {
    slug: "tour-de-cacao",
    name: "Tour de cacao",
    summary: "Del árbol al chocolate, con degustación.",
    description:
      "Caminata por una finca para conocer cómo se cultiva y procesa el cacao. Texto de ejemplo: la finca está por confirmar.",
    ...pending,
    bring: ["Zapatos para barro", "Repelente", "Agua"],
    photos: ["/img/deck.jpg", "/img/rio.jpg"],
  },
  {
    slug: "tour-de-pina-organica",
    name: "Tour de piña orgánica",
    summary: "Visita a un cultivo de piña sin químicos.",
    description:
      "Recorrido por una plantación orgánica con prueba de fruta. Texto de ejemplo: la finca está por confirmar.",
    ...pending,
    bring: ["Sombrero o gorra", "Bloqueador solar", "Zapatos cerrados"],
    photos: ["/img/aereo.jpg", "/img/deck.jpg"],
  },
  {
    slug: "cabalgata",
    name: "Cabalgata",
    summary: "Paseo a caballo por senderos de la zona.",
    description:
      "Paseo guiado a caballo, apto para quien va por primera vez. Texto de ejemplo: la ruta está por confirmar.",
    ...pending,
    bring: ["Pantalón largo", "Zapatos cerrados", "Gorra"],
    photos: ["/img/deck.jpg", "/img/aereo.jpg"],
  },
  {
    slug: "tour-en-bote",
    name: "Tour en bote",
    summary: "Navegar el Sarapiquí y ver fauna desde el agua.",
    description:
      "Recorrido en bote por el río para observar aves, monos y reptiles. Texto de ejemplo: el muelle de salida está por confirmar.",
    ...pending,
    bring: ["Binoculares si tiene", "Capa o impermeable", "Cámara"],
    photos: ["/img/rio.jpg", "/img/deck.jpg"],
  },
  {
    slug: "kayak",
    name: "Kayak",
    summary: "Remar a su ritmo en aguas tranquilas.",
    description:
      "Salida en kayak por un tramo calmado del río. Texto de ejemplo: el alquiler de equipo está por confirmar.",
    ...pending,
    bring: ["Ropa que se pueda mojar", "Bloqueador solar", "Bolsa seca para el celular"],
    photos: ["/img/rio.jpg", "/img/aereo.jpg"],
  },
];

export const getTours = () => TOURS;
export const getTour = (slug: string) => TOURS.find((t) => t.slug === slug);
