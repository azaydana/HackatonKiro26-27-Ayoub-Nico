---
inclusion: always
---
# Diseño responsive

- *Mobile first*. Debe verse bien desde **320 px** de ancho sin desplazamiento horizontal (`document.documentElement.scrollWidth <= innerWidth`).
- Objetivos táctiles de **al menos 44 × 44 px**.
- Puntos de corte: 600 px (tableta vertical), 900 px (tableta horizontal / escritorio pequeño), 1200 px (escritorio).
- Menú principal plegable en móvil con botón `aria-expanded`.
- Tablas: en < 600 px se muestran como tarjetas (cada celda con su etiqueta vía `data-label`) manteniendo roles ARIA de tabla.
- Gráficos SVG con `viewBox` escalable y tabla de datos alternativa.
- Tipografía fluida con `clamp()`; unidades relativas (`rem`) para que el zoom al 200 % no rompa el diseño.
- Verificar con las DevTools de Chrome (modo dispositivo) en 320, 375, 768, 1024 y 1440 px.
