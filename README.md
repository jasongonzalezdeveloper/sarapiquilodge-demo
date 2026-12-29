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

El inicio de sesión es solo visual: los datos ya vienen puestos y no protege nada. El pie de la página pública enlaza al panel («Acceso administración») para que se encuentre fácil en la demo; en el sitio real conviene quitar ese enlace.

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

## Créditos de fotos de los tours

Las fotos de `public/img/tours/` vienen de Wikimedia Commons, a 1280 px de ancho. Son CC0 o de dominio público (DP), así que no piden atribución; se anota la fuente para poder verificarla. Son ilustrativas, casi ninguna es de Sarapiquí, y la licencia no cubre el permiso de imagen de las personas que aparecen: en el sitio real van las fotos del cliente.

| Archivo | Fuente | Autor | Licencia |
| --- | --- | --- | --- |
| `rafting-1` | [Rafting, Fırtına Deresi](https://commons.wikimedia.org/wiki/File:Rafting,_F%C4%B1rt%C4%B1na_Deresi,_Rize_2014.jpg) | Hamdigumus | CC0 |
| `rafting-2` | [Rafting in the Borjomi valley](https://commons.wikimedia.org/wiki/File:Rafting_in_the_Borjomi_valley,_Georgia.jpg) | Марина Сиротинина | CC0 |
| `canopy-1` | [Tapijulapa Canoppy](https://commons.wikimedia.org/wiki/File:Tapijulapa_Canoppy.jpg) | Alfonsobouchot | DP |
| `canopy-2` | [Zip line Bovec](https://commons.wikimedia.org/wiki/File:Zip_line_Bovec.jpg) | Aschroet | CC0 |
| `tour-de-cacao-1` | [Cacao pod](https://commons.wikimedia.org/wiki/File:Cacao-pod-k4636-14.jpg) | Keith Weller, USDA ARS | DP |
| `tour-de-cacao-2` | [USDA, mazorcas de cacao](https://commons.wikimedia.org/wiki/File:20151118-OSEC-UNK-2935_%2823904959686%29.jpg) | USDA | DP |
| `tour-de-pina-organica-1` | [Pineapple field 01](https://commons.wikimedia.org/wiki/File:Del_Monte_Pineapple_field_at_Camp_Philips,_Bukidnon,_Philippines_01.jpg) | Obsidian Soul | CC0 |
| `tour-de-pina-organica-2` | [Pineapple field 02](https://commons.wikimedia.org/wiki/File:Del_Monte_Pineapple_field_at_Camp_Philips,_Bukidnon,_Philippines_02.jpg) | Obsidian Soul | CC0 |
| `cabalgata-1` | [Mountain Trails on Horseback](https://commons.wikimedia.org/wiki/File:Mountain_Trails_on_Horseback_%2852582029540%29.jpg) | USFWS Mountain Prairie | DP |
| `cabalgata-2` | [Two riders on a trail](https://commons.wikimedia.org/wiki/File:Two_riders_on_a_trail_%283cc52b06-e950-4ded-86c0-f118ce46b27e%29.JPG) | NPS | DP |
| `tour-en-bote-1` | [Tortuguero boat trip](https://commons.wikimedia.org/wiki/File:Tortuguero_boat_trip.JPG) | Lars0001 | DP |
| `tour-en-bote-2` | [The Shadow Remains](https://commons.wikimedia.org/wiki/File:The_Shadow_Remains_%28260030127%29.jpeg) | Kailash U | CC0 |
| `kayak-1` | [White kayak on a river](https://commons.wikimedia.org/wiki/File:White_kayak_on_a_river_%28Unsplash%29.jpg) | Laura Lefurgey-Smith | CC0 |
| `kayak-2` | [Sunset kayak](https://commons.wikimedia.org/wiki/File:Sunset_kayak_%28Unsplash%29.jpg) | Patrick Fore | CC0 |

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
