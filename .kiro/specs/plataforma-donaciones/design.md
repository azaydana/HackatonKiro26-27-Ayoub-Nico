# Documento de diseño — Plataforma de donaciones con certificado fiscal

## 1. Visión general
SPA estática (HTML + CSS + JS modular, sin dependencias) servida en localhost por `server.mjs`. Los datos viven en `localStorage` del navegador y se inicializan con `data/seed.json` (sintético). Toda la lógica fiscal está en módulos puros testeados con `node:test`.

Estructura inspirada en el análisis de webs de grandes ONG españolas (barra superior con contacto y "Mi área", menú *Quiénes somos · Qué hacemos · Colabora · Transparencia*, botón destacado "Dona", hero con mini-formulario de donación con importes de impacto y cálculo "Hacienda te devuelve", cifras de impacto, página de desgravación con calculadora y pie con datos fiscales, enlaces legales, accesibilidad y transparencia).

## 2. Arquitectura
```mermaid
flowchart LR
  subgraph Navegador
    UI[views/* + ui/*] --> Router[ui/router.js]
    UI --> Store[store/repository.js]
    UI --> Domain[domain/*]
    Store --> LS[(localStorage)]
    Store -- primera carga --> Seed[data/seed.json]
    A11y[a11y/preferences.js] --> UI
  end
  Server[server.mjs] -- archivos estáticos --> Navegador
```
- **domain/** (puro, testeado): `nif.js`, `money.js`, `deduction.js`, `certificate.js`, `modelo182.js`, `pdf.js`, `periodic.js`, `stats.js`, `mask.js`.
- **store/**: `repository.js` (CRUD + validación + auditoría), `crypto.js` (PBKDF2 con WebCrypto).
- **ui/**: `dom.js` (plantillas `html` con escape automático), `router.js` (hash router accesible), `components.js` (campos, errores, avisos RGPD), `table.js` (tablas responsive), `chart.js` (barras SVG accesibles), `download.js`.
- **views/**: públicas (`home`, `donate`, `taxes`, `donor-area`, `legal`) y panel (`admin-*`).

## 3. Modelo de datos (localStorage `nubecomun.db.v1`)
| Entidad | Campos |
|---|---|
| `entity` | name, nif, address{street, postalCode, city, province}, phone, email, mission, law49 (bool), priorityActivity (bool), signer{name, role}, stats{...} |
| `donors[]` | id, type ('F'\|'J'), firstName, lastName1, lastName2, businessName, nif, address{...}, email?, createdAt, consent{version, acceptedAt, channel}, access{salt, hash}?, status ('activo'\|'bloqueado') |
| `donations[]` | id, ref ("2025-000123"), donorId, date (ISO), amountCents, method, planId?, createdAt |
| `plans[]` | id, donorId, amountCents, frequency ('mensual'\|'trimestral'\|'anual'), method, startDate, active |
| `certificates[]` | id, number, kind ('individual'\|'anual'), donorId, donationIds[], year, issuedAt |
| `admin` | salt, hash (contraseña del panel) |
| `audit[]` | at, action, detail (sin datos personales) |

Importes en **céntimos** (enteros).

## 4. Lógica fiscal (`domain/deduction.js`)
Tabla de escalas por ejercicio (Req 8.1):

| Ejercicio | Tramo bajo | % tramo | % resto | % recurrente | Fuente |
|---|---|---|---|---|---|
| 2016–2019 | 150 € | 75 | 30 | 35 | Manual AEAT 2017, ap. 9.4.2 |
| 2020–2023 | 150 € | 80 | 35 | 40 | RDL 17/2020 |
| ≥ 2024 | 250 € | 80 | 40 | 45 | RDL 6/2023 |

Prioritarias: +5 puntos. Límite: 10 % base liquidable (15 % prioritarias). Personas jurídicas (IS): 35/40 % hasta 2023; 40/50 % desde 2024.

**Recurrencia** (Req 8.2): D(N-1) > 0, D(N-2) > 0 y D(N-1) ≥ D(N-2); desde 2024 además D(N) ≥ D(N-1) (diseño modelo 182 2025, pos. 132).

Algoritmo IRPF: `base = min(donado, límite)`; `deducción = min(base, tramo)·%tramo + max(base − tramo, 0)·(recurrente ? %rec : %resto)`; `coste = donado − deducción`.

## 5. Certificado (`domain/certificate.js`)
`buildCertificate({entity, donor, donations, kind, year, number, issuedAt})` devuelve un modelo neutro (título, bloques, filas, menciones legales) que se renderiza a HTML imprimible **y** a PDF con el mismo contenido (Req 4, 5, 6). Las menciones del art. 24 son constantes verificadas por test.

## 6. PDF (`domain/pdf.js`)
Generador PDF 1.4 mínimo propio: Helvetica / Helvetica-Bold con `WinAnsiEncoding` (soporta á, é, ñ, €), ajuste de líneas por métricas AFM, multipágina, `/Title`, `/Lang (es-ES)` y `DisplayDocTitle`. Sin dependencias.

## 7. Modelo 182 (`domain/modelo182.js`)
Registro tipo 1 (declarante) y tipo 2 (declarado) de 250 posiciones según el diseño de registro del ejercicio 2025 de la AEAT. Campos clave del tipo 2: 18-26 NIF declarado, 36-75 apellidos y nombre, 76-77 provincia (2 primeros dígitos del CP), 78 clave A/B, 79-83 % deducción (el del tramo que excede de 250 € o el del tramo bajo si no lo supera; IS para jurídicas), 84-96 importe, 105 naturaleza F/J/E, 132 recurrencia 1/2. Texto en mayúsculas sin acentos, salida ISO-8859-1 con CRLF.

## 8. Accesibilidad y responsive (Req 10, 11)
- Tokens CSS (`styles.css`) con paleta verificada: texto #222221/blanco 15,9:1; rojo de marca #da291c/blanco 4,87:1; botones y enlaces #9a3324/blanco 7,3:1; gris #595959 7,0:1; coral #ff6f61 sobre #222221 5,8:1. Estética de ONG: fotografía protagonista, titulares Oswald en mayúsculas y esquinas rectas.
- Imágenes con `alt` descriptivo, `width`/`height` para evitar saltos de maquetación, `loading="lazy"` fuera de la primera pantalla y crédito visible.
- Router: cambia `document.title`, enfoca el `h1` (`tabindex="-1"`) y anuncia en `#sr-announcer` (`aria-live="polite"`).
- Formularios: `fieldset/legend`, `label for`, `aria-describedby` para ayuda y errores, resumen de errores enfocable.
- Panel de accesibilidad: clases en `<html>` (`a11y-contrast`, `a11y-reduce-motion`, `a11y-easy`) y variable `--font-scale` (100–200 %), persistidas en `localStorage`. Voz: `speechSynthesis` con `lang="es-ES"` sobre el contenido de `<main>`.
- Tablas → tarjetas bajo 600 px con `data-label`; roles ARIA explícitos.

## 9. Protección de datos (Req 12)
- Pie común con enlaces legales en todas las vistas (el *layout* es único).
- Componente `privacyNotice()` con la capa básica de información + casilla obligatoria sin marcar; se guarda `consent.version` (`PRIVACY_VERSION`) y fecha.
- `maskNif('12345678Z') → '****5678Z'` en listados.
- Área de donante: acceso con NIF + código de 8 caracteres (mostrado una vez, guardado con PBKDF2 100 000 iteraciones + sal). Exportación JSON y supresión: si hay donaciones de los últimos 4 ejercicios se **bloquean** los datos (art. 32 LOPDGDD) en lugar de borrarlos.

## 9 bis. Aviso de bienvenida, cookies y accesibilidad (Req 12.6–12.10)
- `<dialog>` nativo abierto con `showModal()`: atrapa el foco, `Esc` cierra (= «Solo necesarias»), `aria-labelledby`/`aria-describedby`, foco inicial en el título, fondo con `::backdrop`.
- Módulo `ui/consent.js`: clave `nubecomun.consent` = { version, decidedAt, preferences }. Si cambia `CONSENT_VERSION` se vuelve a preguntar.
- Preferencias de accesibilidad: con consentimiento → `localStorage` (persisten); sin él → `sessionStorage` (se borran al cerrar el navegador).
- Ajustes rápidos dentro del aviso (contraste, tamaño, movimiento, lectura fácil) sincronizados con el panel «Accesibilidad»; botón «Escuchar este aviso» con `speechSynthesis`.
- Botón «Cookies y preferencias» en el pie para reabrirlo. No se muestra sobre las páginas `/legal/*`.

## 9 ter. Pasarela de pago (Req 14)
- `domain/payments.js` (puro, testeado): Luhn, marca (Visa/Mastercard/Amex), caducidad, CVC, IBAN (módulo 97 y longitud por país), identificador de acreedor SEPA (`ES` + dígitos + `ZZZ` + NIF), móvil español y `authorize()`.
- **Adaptador**: `authorize({ method, card, iban, phone, amountCents })` devuelve `{ ok, reference, summary, reason }`. Hoy es un simulador en modo pruebas; en producción se sustituiría por un proveedor real (Redsys/TPV virtual, Stripe, Bizum vía banco) desde un backend, sin cambiar la interfaz.
- Tarjetas de prueba: 4242 4242 4242 4242 y 5555 5555 5555 4444 (aprobadas), 4000 0000 0000 0002 (rechazada), 4000 0000 0000 9995 (fondos insuficientes).
- Se guarda en la donación `payment = { gateway, reference, label, brand?, last4?, ibanMasked?, mandateRef? }`. Nunca PAN completo ni CVC (PCI DSS). Bizum no guarda el móvil (minimización).

## 10. Seguridad
CSP `default-src 'self'` (sin scripts en línea), escape de toda salida, sin `eval`, servidor con lista blanca de directorios y normalización de rutas, sin secretos en el repo (la contraseña del panel se crea en el primer uso).

## 11. Estrategia de pruebas
`node --test` sobre: validación NIF, dinero, escalas y recurrencia, certificado (menciones art. 24), modelo 182 (longitud 250 y posiciones), PDF (cabecera, xref), periódicas, enmascarado. Pruebas manuales: teclado, NVDA/Narrador, DevTools en 320/375/768/1024/1440 px, zoom 200 %.
