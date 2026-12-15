---
inclusion: fileMatch
fileMatchPattern: "src/js/domain/**"
---
# Normativa fiscal aplicada (resumen; detalle y fuentes en docs/normativa-fiscal.md)

- **Certificado (art. 24 Ley 49/2002)**: NIF y datos de identificación del donante y de la entidad; mención expresa de que la entidad está incluida entre las del art. 16 (beneficiarias del mecenazgo); fecha e importe de la donación dineraria; mención expresa del carácter **irrevocable** de la donación, sin perjuicio de las normas civiles imperativas sobre revocación.
- **Deducción IRPF (art. 19 Ley 49/2002)** — escalas por ejercicio (tabla `SCALES` en `domain/deduction.js`):
  - 2016–2019 (manual AEAT ejercicio 2017, apartado 9.4): primeros 150 € al 75 %; resto al 30 %; 35 % si hay recurrencia.
  - 2020–2023: primeros 150 € al 80 %; resto al 35 %; 40 % si hay recurrencia.
  - 2024 en adelante (RDL 6/2023): primeros 250 € al 80 %; resto al 40 %; 45 % si hay recurrencia.
  - Límite de la base: 10 % de la base liquidable. Actividades prioritarias de mecenazgo: +5 puntos y límite del 15 %.
- **Recurrencia**: donativos a la misma entidad en los dos ejercicios inmediatos anteriores; desde 2024, con importe del ejercicio y del anterior igual o superior, cada uno, al del ejercicio inmediato anterior (diseño modelo 182, posición 132).
- **Modelo 182** (diseño de registro ejercicio 2025, AEAT): registros de 250 posiciones, numéricos a la derecha con ceros, alfanuméricos a la izquierda con blancos, MAYÚSCULAS sin acentos, ISO-8859-1.
