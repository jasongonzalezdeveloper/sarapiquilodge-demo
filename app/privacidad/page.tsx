import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Privacidad" };

export default function Page() {
  return (
    <LegalPage
      title="Privacidad"
      sections={[
        ["Qué datos pedimos", "Nombre, WhatsApp, correo, cédula o pasaporte, hora de llegada y, si pide factura, la cédula jurídica."],
        ["Para qué", "Solo para gestionar su reserva, facturar y avisarle sobre su estadía, según la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales."],
        ["Sus derechos", "Puede pedir ver, corregir o eliminar sus datos escribiendo al WhatsApp 6051 2137."],
        ["En esta demo", "Los datos que escriba se guardan únicamente en este navegador y se borran con el botón de reiniciar en la página de la demo."],
      ]}
    />
  );
}
