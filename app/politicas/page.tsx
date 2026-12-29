import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Políticas de reserva" };

export default function Page() {
  return (
    <LegalPage
      title="Políticas de reserva"
      sections={[
        ["Anticipo", "Para confirmar se paga un anticipo del 30 % del total. El saldo se paga al llegar o al salir."],
        ["Cancelación", "Gratis hasta 72 horas antes de la llegada, descontando la comisión del cobro. Después, el anticipo queda como crédito por 6 meses."],
        ["Horarios", "Entrada desde las 2 p. m. Salida antes de las 11 a. m."],
        ["Cierre por inundación", "Si cerramos, usted elige: cambiar la fecha, crédito por 12 meses o reembolso del anticipo."],
        ["Tarifa agente de gobierno", "Aplica a funcionarios que presenten su carnet al llegar. No se suma a otras ofertas."],
        ["Ofertas", "Las ofertas aplican solo al hospedaje y no se suman entre sí: se usa la que más le conviene."],
      ]}
    />
  );
}
