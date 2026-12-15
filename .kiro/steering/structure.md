---
inclusion: always
---
# Estructura del proyecto

```
.kiro/            specs, steering, hooks y skills (Kiro)
data/             datos sintéticos de la demo (seed.json)
docs/             normativa, pitch y briefing del reto
scripts/          generación de datos sintéticos
src/              aplicación web (index.html, css/, js/, assets/)
  js/domain/      lógica pura: NIF, importes, deducción IRPF, certificado, modelo 182, PDF
  js/store/       repositorio sobre localStorage y carga de semilla
  js/ui/          utilidades de interfaz (dom seguro, router, componentes, tablas, gráficos)
  js/views/       una vista por pantalla
  js/a11y/        preferencias de accesibilidad (contraste, texto, movimiento, voz, lectura fácil)
tests/            tests node:test
server.mjs        servidor local
```
- Cada requisito de `.kiro/specs/plataforma-donaciones/requirements.md` se referencia en el código con un comentario `// Req X.Y` en el punto donde se implementa (trazabilidad).
