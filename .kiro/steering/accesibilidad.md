---
inclusion: always
---
# Accesibilidad obligatoria (WCAG 2.1 AA) — se aplica a CADA pantalla

Mínimos (no negociables):
1. `<html lang="es">` y `lang` en fragmentos en otro idioma.
2. Uso completo con teclado: orden lógico, sin trampas de foco, enlace "Saltar al contenido".
3. **Foco visible** siempre (`:focus-visible` con contorno de 3 px y contraste ≥ 3:1).
4. Contraste de texto ≥ **4,5:1** (≥ 3:1 en texto grande y componentes). Paleta en los tokens de `src/css/styles.css` ya verificada; no inventar colores fuera de ella.
5. Cada control de formulario con `<label>` visible; errores con texto, `aria-invalid` y `aria-describedby`; resumen de errores enfocable.
6. Imágenes con `alt` significativo (fotos de personas: describir la escena sin inventar identidades) y con crédito/licencia en `src/assets/img/CREDITOS.md` (o `alt=""` si son decorativas). Iconos SVG decorativos con `aria-hidden="true"`.
7. Un único `h1` por vista y jerarquía de encabezados sin saltos.
8. Al cambiar de vista: actualizar `document.title`, mover el foco al `h1` y anunciarlo en la región `aria-live`.
9. Tablas con `<caption>`, `<th scope>`; gráficos con alternativa textual (tabla de datos).
10. No transmitir información solo con color.

Extras implementados (panel "Accesibilidad"): alto contraste, tamaño de texto hasta 200 %, reducción de movimiento (también `prefers-reduced-motion`), lectura en voz alta con `speechSynthesis` (voz es-ES), modo lectura fácil y comprobación con lector de pantalla (NVDA/Narrador).
