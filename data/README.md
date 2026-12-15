# Datos sintéticos de la demo

`seed.json` lo genera `scripts/generate-seed.mjs` (`npm run seed`) de forma determinista.

- **Todos los datos son sintéticos y realistas.** La entidad «Fundación Nube Común», sus donantes y empresas son inventados: nombres y apellidos comunes combinados al azar, calles genéricas y correos en el dominio reservado `.example`. No corresponden a personas reales.
- Los NIF/DNI se calculan con el algoritmo de la letra de control para que el prototipo pueda validarlos, pero los números son aleatorios: no son NIF de personas reales conocidas.
- Contenido: 31 donantes (26 personas físicas y 5 empresas), unas 250 donaciones entre 2022 y 2026, 8 donaciones periódicas (algunas con cuotas de diciembre pendientes para la demo) y donantes recurrentes para el simulador y el modelo 182.
- La aplicación copia la semilla a `localStorage` la primera vez; el panel permite restablecerla.
