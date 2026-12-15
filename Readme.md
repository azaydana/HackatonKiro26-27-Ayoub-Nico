<p align="center">
  <img src="images/aws-logo.png" alt="Logotipo de AWS" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/cfp-logo.png" alt="Logotipo de Campus Digital FP" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/apser-logo.png" alt="Logotipo de Apser" height="60">
</p>

# Nube Común · Donaciones con certificado fiscal

Prototipo del **Hackathon Kiro AWS × Campus Digital FP** (15 de diciembre de 2026).
Miembros: **Ayoub Zaydan** y **Nicolás Pernia**.

Una aplicación web para que una ONG acogida a la **Ley 49/2002** registre las donaciones en dinero que recibe y emita **certificados válidos para la deducción en el IRPF**. Las personas donantes pueden donar y descargar su certificado. Sigue el recorrido del briefing en cuatro pasos:

1. **La ONG se da a conocer**: la portada se genera con la ficha de la entidad (logo, misión, cifras y contacto).
2. **La persona dona**: se registra con los datos que exige la ley y ve al momento cuánto le devuelve Hacienda.
3. **Descarga su certificado** en pantalla, impreso o en PDF.
4. **La ONG ve su impacto** en un cuadro de mando.

> Todos los datos son **ficticios** («Fundación Nube Común» es una entidad inventada). No se realiza ningún cobro. Los textos legales son orientativos.

El enunciado original del reto está en [docs/reto-briefing.md](docs/reto-briefing.md).

---

## 1. Puesta en marcha

Requisitos: **Node.js 18 o superior**. No hay que instalar dependencias.

```bash
npm start          # servidor local → http://localhost:8080
npm test           # 25 tests de la lógica de dominio (node:test)
npm run seed       # regenera data/seed.json con datos sintéticos
```

1. Ejecuta `npm start` y abre <http://localhost:8080>.
2. **Parte pública**: Inicio → «Dona ahora» → completa el formulario → «Ver mi certificado». Guarda el código de acceso que se muestra.
3. **Mi área** (persona donante): entra con el NIF y el código para ver el histórico, los certificados anuales y exportar o suprimir tus datos. Con la sesión iniciada, «Dona ahora» usa tus datos guardados: solo eliges importe, frecuencia y forma de pago.
4. **Panel de la entidad**: la primera vez pide crear una contraseña (mínimo 10 caracteres). Se guarda cifrada con PBKDF2 en tu navegador y no hay contraseñas en el repositorio.
5. **Vista multi-dispositivo**: <http://localhost:8080/src/dev/viewports.html> muestra la aplicación a 320, 375, 768 y 1024 px a la vez.

Los datos viven en el `localStorage` del navegador. Para volver al estado inicial, usa Panel → Ficha de la entidad → «Restablecer datos de demostración».

## 2. Funcionalidades y trazabilidad

| Nivel | Funcionalidad | Dónde | Requisito |
|---|---|---|---|
| Núcleo | Ficha de la entidad (denominación, NIF validado, Ley 49/2002) | Panel → Ficha | Req 1 |
| Núcleo | Alta de donantes (nombre o razón social, NIF, domicilio fiscal) | Panel → Donantes · Dona | Req 2 |
| Núcleo | Registro de donaciones (fecha, importe, forma de pago) | Panel → Donaciones · Dona | Req 3 |
| Núcleo | Certificado individual imprimible con el contenido del art. 24 | `#/certificado/individual/:id` | Req 4 |
| Mejora | Certificado anual por ejercicio | Panel → Certificados · Mi área | Req 5 |
| Mejora | Exportación a PDF (generador propio, sin dependencias) | Botón «Descargar PDF» | Req 6 |
| Mejora | Donaciones periódicas, cuotas pendientes e histórico por donante | Panel → Periódicas · ficha del donante | Req 7 |
| Desafío | Simulador IRPF por ejercicio con **detección de donante recurrente** | Desgrava · Panel → Simulador | Req 8 |
| Desafío | Exportación del **modelo 182** (TXT oficial de 250 posiciones + CSV) | Panel → Modelo 182 | Req 9 |
| Extra | **Pasarela de pago** en modo pruebas: tarjeta (Luhn, caducidad, CVC, marca), Bizum y domiciliación SEPA con mandato; rechazos simulados, estado «procesando» y justificante | Dona → Pago seguro | Req 14 |

La normativa aplicada y sus fuentes están en [docs/normativa-fiscal.md](docs/normativa-fiscal.md). La página de la AEAT indicada en el reto corresponde al ejercicio 2017, así que el simulador aplica la escala de cada ejercicio: 2016–2019, 2020–2023 y la vigente desde 2024 (80 % de los primeros 250 €, 40 % del resto y 45 % si el donante es recurrente).

## 3. Desarrollo guiado por especificaciones (Kiro)

```
.kiro/
├── specs/plataforma-donaciones/
│   ├── requirements.md   13 requisitos con criterios EARS
│   ├── design.md         arquitectura, modelo de datos, lógica fiscal, seguridad
│   └── tasks.md          plan de implementación trazado a requisitos
├── steering/             producto, tech, estructura, accesibilidad, responsive,
│                         protección de datos y normativa fiscal
├── hooks/                tests al guardar · revisión de accesibilidad · README/tareas
└── skills/               certificado-fiscal · auditoria-accesibilidad · datos-sinteticos
```

El código referencia los requisitos con comentarios `// Req X.Y`.

## 4. Estructura

```
src/            index.html · css/ · js/{domain, store, ui, views, a11y} · assets/ · dev/
data/           seed.json (sintético) + README
scripts/        generate-seed.mjs · a11y-audit.js
tests/          node:test (NIF, importes, deducción, certificado, PDF, modelo 182, periódicas)
docs/           normativa-fiscal.md · pitch.md · reto-briefing.md
server.mjs      servidor estático con cabeceras de seguridad
```

## 5. Lista de comprobación de accesibilidad (WCAG 2.1 AA)

Verificada con Chrome DevTools y con el script `scripts/a11y-audit.js` en todas las rutas públicas y del panel.

**Mínimos obligatorios**
- [x] `lang="es"` en la página.
- [x] Uso completo con teclado: enlace «Saltar al contenido», orden lógico de tabulación, `Esc` cierra el panel de accesibilidad y no hay trampas de foco.
- [x] Foco visible: contorno azul de 3 px con halo blanco en todos los controles.
- [x] Contraste ≥ 4,5:1: la auditoría automática da 0 incidencias en todas las rutas (texto #222221 sobre blanco 15,9:1; rojo de marca #da291c 4,87:1; botones y enlaces #9a3324 7,3:1; texto secundario #595959 7,0:1; borde de campos 4,5:1; acentos coral sobre fondo oscuro 5,8:1).
- [x] Etiquetas visibles en todos los campos (0 campos sin etiqueta), ayudas y errores enlazados con `aria-describedby`, `aria-invalid` y resumen de errores que recibe el foco.
- [x] Texto alternativo en las imágenes; iconos decorativos con `aria-hidden`.
- [x] Un único `h1` por vista y jerarquía de encabezados correcta.
- [x] Al cambiar de vista se actualiza el título, el foco pasa al `h1` y se anuncia en una región `aria-live`.

**Extras**
- [x] Alto contraste (negro, blanco y amarillo).
- [x] Tamaño del texto hasta 200 % (y zoom del navegador al 200 %) sin desplazamiento horizontal.
- [x] Reducción del movimiento: opción propia y respeto de `prefers-reduced-motion`.
- [x] Lectura en voz alta con la voz del navegador (`speechSynthesis`, es-ES), también del certificado.
- [x] Modo **lectura fácil** con resúmenes sencillos en cada pantalla.
- [x] Gráficos con tabla de datos alternativa; tablas con `caption` y `th scope`.
- [x] Pensado para lector de pantalla: regiones vivas, `role="alert"` en errores y textos ocultos en enlaces ambiguos («Ver certificado de…»).
- [x] Declaración de accesibilidad enlazada en el pie.
- [x] **Aviso de bienvenida** accesible al entrar (`<dialog>` modal nativo: foco atrapado, `Esc` para cerrar, foco inicial en el título), con ajustes rápidos de accesibilidad y botón «Escuchar este aviso».

## 6. Lista de comprobación de diseño responsive

- [x] Se ve correctamente desde **320 px** sin desplazamiento horizontal (comprobado en 320, 375, 768, 1024 y 1366 px).
- [x] Botones y enlaces de navegación de **al menos 44 × 44 px**.
- [x] Menú plegable en móvil con `aria-expanded`.
- [x] Vista para **tableta** (rejillas que se adaptan; panel con navegación superior por debajo de 900 px).
- [x] **Tablas adaptadas**: por debajo de 600 px cada fila se muestra como una tarjeta con la etiqueta de cada dato.
- [x] **Gráficos adaptados**: SVG escalable con `viewBox` y tabla de datos.
- [x] Tipografía fluida con `clamp()` y unidades `rem`.

## 7. Protección de datos (RGPD, LOPDGDD y LSSI)

- [x] Aviso legal, política de privacidad, política de cookies y declaración de accesibilidad enlazados en el pie de **todas** las páginas (textos orientativos).
- [x] Información básica de protección de datos y **casilla de consentimiento sin marcar** y obligatoria en los formularios.
- [x] Solo los datos necesarios (art. 24 Ley 49/2002 y modelo 182); el correo es opcional.
- [x] Registro de la **versión de la política aceptada** con fecha, hora y canal.
- [x] **Consultar, exportar (JSON) y suprimir** los datos propios desde «Mi área». Si hay obligación legal de conservación, los datos se **bloquean** (art. 32 LOPDGDD).
- [x] **NIF parcialmente oculto** en los listados del panel.
- [x] **Contraseñas y códigos cifrados** con PBKDF2-SHA-256 (100 000 iteraciones y sal aleatoria). El código de acceso solo se muestra una vez.
- [x] Sin cookies, sin analítica y sin servicios externos: todo en local.
- [x] **Aviso de cookies y privacidad al entrar**: explica qué se guarda, con «Aceptar todo» y «Solo necesarias» con la misma prominencia, opción de preferencias desmarcada por defecto, registro de la elección (versión y fecha) y botón «Cookies y preferencias» en el pie para cambiarla. Las preferencias de accesibilidad solo se recuerdan entre visitas si se acepta.

## 8. Diseño visual

- Estética inspirada en el análisis de webs de grandes ONG españolas (especialmente Save the Children): rojo institucional, titulares en mayúsculas condensadas (Oswald), fotografía protagonista a todo el ancho con el titular en bloques y el formulario de donación en la portada, y **esquinas rectas** en lugar de tarjetas redondeadas. La identidad (nombre, logotipo y textos) es propia y ficticia.
- Fotografías de personas de bancos con licencia libre (Pexels y Unsplash), guardadas en local con su crédito en el pie y en [src/assets/img/CREDITOS.md](src/assets/img/CREDITOS.md). Son ilustrativas: las personas no tienen relación con la entidad. No se usan imágenes de Google sin licencia.
- Logotipo propio: una nube roja con un corazón (`src/assets/logo.svg`), guiño a la nube de AWS.
- Franja sobre el pie en todas las páginas: «Proyecto creado en el Hackathon Kiro de AWS y Campus Digital FP, con Apser», con los logotipos facilitados por la organización en `images/`. Se describe la relación real (proyecto del hackathon) y no se afirma ningún patrocinio de la ONG ficticia.
- Tipografía Oswald servida en local (SIL Open Font License, [src/assets/fonts/OFL.txt](src/assets/fonts/OFL.txt)).

### Pasarela de pago (modo pruebas)

No hay conexión con ningún banco: el adaptador `authorize()` de `src/js/domain/payments.js` simula a la pasarela y se podría sustituir por un proveedor real (TPV virtual Redsys, Stripe…) desde un backend sin cambiar la interfaz. Por seguridad solo acepta tarjetas de prueba y muestra la etiqueta «Modo pruebas».

| Método | Datos de prueba | Resultado |
|---|---|---|
| Tarjeta | 4242 4242 4242 4242 · 5555 5555 5555 4444 | Aprobada |
| Tarjeta | 4000 0000 0000 0002 · 4000 0000 0000 9995 | Rechazada / fondos insuficientes |
| Domiciliación SEPA | IBAN ES28 0000 0000 0012 3456 7890 (entidad 0000, inexistente) | Aprobada, con mandato |
| Bizum | Cualquier móvil español (6xx/7xx); solo para donaciones puntuales | Aprobada |

Cualquier caducidad futura y CVC de 3 cifras. Nunca se guarda el número completo ni el CVC (PCI DSS): solo marca, 4 últimos dígitos y referencia.

## 9. Seguridad y buenas prácticas

- Content-Security-Policy estricta (`script-src 'self'`, sin scripts en línea ni `eval`), `nosniff`, `Referrer-Policy` y `frame-ancestors 'self'`.
- Toda salida HTML pasa por la plantilla `html` con escape automático (prevención de XSS).
- Servidor con lista blanca de carpetas y protección frente a *path traversal*.
- Importes en céntimos enteros. Dominio puro y testeado, separado de la interfaz.
- Sin secretos, contraseñas ni API keys en el repositorio.

## 10. Pitch

Guion de 3 minutos en [docs/pitch.md](docs/pitch.md).
