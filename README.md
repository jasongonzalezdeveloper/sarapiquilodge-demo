# Sarapiquí Lodge: demo de la nueva página

Demo navegable de la web de Sarapiquí Lodge (cabinas y comedor en Puerto Viejo de Sarapiquí, Costa Rica), pensada primero para celular.

**Verla en línea:** https://jasongonzalezdeveloper.github.io/sarapiquilodge-demo/ (el recorrido guiado está en [/demo](https://jasongonzalezdeveloper.github.io/sarapiquilodge-demo/demo/)).

No hay servidor, base de datos ni cobros reales. Todo son datos de ejemplo guardados en el navegador, así que cada persona que abre la demo ve sus propios cambios.

## Cómo correrla

Requiere Node 22 o superior.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

| Dirección | Qué es |
| --- | --- |
| `/` | Página pública |
| `/demo` | Recorrido guiado y «Reiniciar datos de ejemplo» |
| `/admin` | Panel del hospedaje (toque «Acceder») |

El inicio de sesión es solo visual: los datos ya vienen puestos y no protege nada. La página pública no enlaza al panel.

La fecha de «hoy» está fija en el lunes 11 de enero de 2027, para que la demo siempre muestre llegadas, salidas y huéspedes.

## Qué incluye

- **Huésped:** disponibilidad con filtros (aire, ducha), comidas, tarifa de agente del gobierno, anticipo en una pasarela simulada, «Mi reserva» con solicitud de extensión y 7 tours con consulta por WhatsApp.
- **Hospedaje:** Hoy, calendario, reservas, check-in (normal y rápido), check-out, limpieza, habitaciones, reserva por llamada, tarifas y ofertas, reportes, ajustes y cierre por inundación.

## Pruebas

```bash
npm test
npm run typecheck
npm run lint
npm run test:e2e
```

`test:e2e` compila la página y la recorre a 390 px y 1440 px. La primera vez necesita el navegador de Playwright (`npx playwright install chromium`), o la variable `PW_EXECUTABLE` con la ruta a un Chromium ya instalado.

## Estructura

- `lib/domain`: reglas de negocio (precios, disponibilidad, extensiones, reportes) como funciones puras con pruebas.
- `lib/data`: datos de ejemplo y lectura o escritura en `localStorage`. Los componentes solo pasan por aquí, para poder cambiar después a una API con base de datos.
- `components/site` y `components/admin`: pantallas.

## Publicación

`npm run build` genera archivos estáticos en `out/` y `npm start` los sirve en local.

El flujo [demo.yml](.github/workflows/demo.yml) de GitHub Actions corre en cada push y pull request:

1. Lint, tipos y pruebas de reglas.
2. Pruebas en navegador sobre la misma carpeta que se publica.
3. En `main`, publica en GitHub Pages.

La variable `NEXT_PUBLIC_BASE_PATH` indica la subcarpeta donde vive el sitio; el flujo la pone solo. En Vercel no hace falta definirla. La página lleva `noindex`.

## Por confirmar con el cliente

- Cantidad de habitaciones (14 de ejemplo) y qué tiene cada una.
- Precios por persona y por comida, ofertas y porcentaje de anticipo.
- Tarifa para agentes del gobierno: los montos actuales son de ejemplo, y falta definir qué carnet se acepta.
- Plazo de crédito: 6 meses por cancelación tardía y 12 meses por cierre por inundación, tal como venía en los requisitos.
- Horario y menú del comedor, y foto del comedor.
- Fotos, duración, precio y empresa de cada tour.
- Cédula jurídica y hospedajes aliados.

## Para la versión real

Base de datos, inicio de sesión de verdad, pasarela de pagos, envío de correo y WhatsApp, factura electrónica y revisión de la política de privacidad (Ley 8968).
