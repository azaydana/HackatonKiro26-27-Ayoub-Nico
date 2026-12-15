---
inclusion: always
---
# Stack técnico

- Web estática: HTML5 + CSS3 + JavaScript (módulos ES2022). **Sin dependencias** de npm ni CDN.
- Persistencia local en el navegador (`localStorage`), con datos sintéticos iniciales en `data/seed.json`.
- Servidor de desarrollo mínimo `server.mjs` (Node ≥ 18, sin dependencias) con cabeceras de seguridad (CSP, nosniff, Referrer-Policy) y protección frente a *path traversal*.
- Tests unitarios con `node:test` (`npm test`) sobre los módulos de dominio puros (`src/js/domain`).
- Sin servicios cloud externos, sin analítica, sin cookies de terceros. Sin secretos en el repositorio.
- Reglas de código:
  - Dominio puro y testeable en `src/js/domain` (sin DOM). La UI en `src/js/views` y `src/js/ui`.
  - Nunca insertar datos de usuario con `innerHTML` sin escapar: usar el *tagged template* `html` de `ui/dom.js`, que escapa por defecto.
  - Importes en céntimos (enteros) en el dominio para evitar errores de coma flotante.
  - Fechas en formato ISO `AAAA-MM-DD`; se muestran con `Intl` en `es-ES`.
