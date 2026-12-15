---
name: auditoria-accesibilidad
description: Audita una pantalla contra WCAG 2.1 AA y los requisitos responsive del reto (320 px, 44 px, contraste 4,5:1) usando Chrome DevTools y el script scripts/a11y-audit.js.
---
# Skill: auditoría de accesibilidad y responsive

## Pasos
1. `npm start` y abre `http://localhost:8080/src/`.
2. Abre `http://localhost:8080/src/dev/viewports.html` para ver la app a 320, 375, 768 y 1024 px a la vez (o usa el modo dispositivo de DevTools).
3. En la consola de DevTools pega `scripts/a11y-audit.js`. Devuelve: contraste insuficiente, desbordamiento horizontal, objetivos táctiles < 44 px, imágenes sin `alt`, campos sin etiqueta, número de `h1` e idioma.
4. Recorre con **Tab / Mayús+Tab / Intro / Espacio / Esc**: el foco debe verse siempre y seguir un orden lógico.
5. Activa NVDA o Narrador: al cambiar de página se anuncia «Página cargada: …» y el foco va al `h1`.
6. Zoom del navegador al 200 % y panel Accesibilidad → Tamaño del texto 200 %: sin pérdida de contenido.
7. Lighthouse (pestaña Lighthouse de DevTools) → categoría Accessibility.

## Criterio de aceptación
Resultado del script con todas las listas vacías y `overflowX: false` en 320 px para todas las rutas.
