/**
 * Contenido de "Explore Sarapiquí". Los textos son de ejemplo: duración, precio y
 * operador están por confirmar con el cliente, por eso no se inventan.
 * Las fotos son ilustrativas (CC0 o dominio público, créditos en el README) y se
 * reemplazan por las del cliente.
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
const photos = (slug: string) => [1, 2].map((n) => `/img/tours/${slug}-${n}.jpg`);

export const TOURS: Tour[] = [
  {
    slug: "rafting",
    name: "Rafting",
    summary: "Bajar los rápidos del río rodeado de bosque.",
    description:
      "Recorrido en balsa por el río, con guía. Texto de ejemplo: el nivel de dificultad y el punto de salida están por confirmar.",
    ...pending,
    bring: ["Ropa que se pueda mojar", "Zapatos amarrados o sandalias de correa", "Bloqueador solar", "Muda de ropa"],
    photos: photos("rafting"),
  },
  {
    slug: "canopy",
    name: "Canopy",
    summary: "Cables entre las copas de los árboles.",
    description:
      "Circuito de cables entre plataformas con equipo de seguridad y guías. Texto de ejemplo: la cantidad de cables está por confirmar.",
    ...pending,
    bring: ["Zapatos cerrados", "Pantalón cómodo", "Repelente"],
    photos: photos("canopy"),
  },
  {
    slug: "tour-de-cacao",
    name: "Tour de cacao",
    summary: "Del árbol al chocolate, con degustación.",
    description:
      "Caminata por una finca para conocer cómo se cultiva y procesa el cacao. Texto de ejemplo: la finca está por confirmar.",
    ...pending,
    bring: ["Zapatos para barro", "Repelente", "Agua"],
    photos: photos("tour-de-cacao"),
  },
  {
    slug: "tour-de-pina-organica",
    name: "Tour de piña orgánica",
    summary: "Visita a un cultivo de piña sin químicos.",
    description:
      "Recorrido por una plantación orgánica con prueba de fruta. Texto de ejemplo: la finca está por confirmar.",
    ...pending,
    bring: ["Sombrero o gorra", "Bloqueador solar", "Zapatos cerrados"],
    photos: photos("tour-de-pina-organica"),
  },
  {
    slug: "cabalgata",
    name: "Cabalgata",
    summary: "Paseo a caballo por senderos de la zona.",
    description:
      "Paseo guiado a caballo, apto para quien va por primera vez. Texto de ejemplo: la ruta está por confirmar.",
    ...pending,
    bring: ["Pantalón largo", "Zapatos cerrados", "Gorra"],
    photos: photos("cabalgata"),
  },
  {
    slug: "tour-en-bote",
    name: "Tour en bote",
    summary: "Navegar el Sarapiquí y ver fauna desde el agua.",
    description:
      "Recorrido en bote por el río para observar aves, monos y reptiles. Texto de ejemplo: el muelle de salida está por confirmar.",
    ...pending,
    bring: ["Binoculares si tiene", "Capa o impermeable", "Cámara"],
    photos: photos("tour-en-bote"),
  },
  {
    slug: "kayak",
    name: "Kayak",
    summary: "Remar a su ritmo en aguas tranquilas.",
    description:
      "Salida en kayak por un tramo calmado del río. Texto de ejemplo: el alquiler de equipo está por confirmar.",
    ...pending,
    bring: ["Ropa que se pueda mojar", "Bloqueador solar", "Bolsa seca para el celular"],
    photos: photos("kayak"),
  },
];

export const getTours = () => TOURS;
export const getTour = (slug: string) => TOURS.find((t) => t.slug === slug);
