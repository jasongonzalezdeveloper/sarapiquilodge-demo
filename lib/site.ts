// Datos de contacto del negocio.
export const PHONE = "2766 6316";
export const WHATSAPP = "6051 2137";
export const whatsappLink = (message: string) => `https://wa.me/50660512137?text=${encodeURIComponent(message)}`;
export const MAPS_LINK = "https://www.google.com/maps/search/?api=1&query=Sarapiqu%C3%AD+Lodge+Puerto+Viejo+de+Sarapiqu%C3%AD";

// En GitHub Pages el sitio vive en una subcarpeta. next/link la agrega solo; las imágenes no.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (path: string) => `${BASE_PATH}${path}`;

/** El detalle va por parámetro porque las reservas nuevas no existen al compilar. */
export const bookingHref = (id: string, screen: "detalle" | "check-in" | "check-out" | "extender" = "detalle") =>
  `/admin/reservas/${screen}?id=${encodeURIComponent(id)}`;
