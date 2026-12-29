import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { asset } from "@/lib/site";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: "Sarapiquí Lodge", template: "%s · Sarapiquí Lodge" },
  description: "Cabinas céntricas, comedor y parqueo privado en Puerto Viejo de Sarapiquí.",
  robots: { index: false, follow: false },
  icons: { icon: asset("/img/logo.png") },
};

export const viewport: Viewport = {
  themeColor: "#0b2e0c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CR" className={poppins.variable} data-scroll-behavior="smooth">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
