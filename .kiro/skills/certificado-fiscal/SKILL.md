---
name: certificado-fiscal
description: Genera o revisa certificados de donativos válidos para la deducción en el IRPF (art. 24 Ley 49/2002) y el simulador de deducción. Úsala al tocar domain/certificate.js, domain/deduction.js, domain/pdf.js o domain/modelo182.js.
---
# Skill: certificado fiscal de donativos

## Cuándo usarla
- Crear o modificar el contenido del certificado individual o anual.
- Cambiar las escalas de deducción por ejercicio o la regla de recurrencia.
- Generar o validar el fichero del modelo 182.

## Lista de comprobación del certificado (art. 24 Ley 49/2002)
1. NIF y datos de identificación de la persona donante (nombre y apellidos o razón social, domicilio fiscal).
2. NIF y datos de identificación de la entidad donataria.
3. Mención expresa de que la entidad está incluida entre las beneficiarias del mecenazgo (art. 16 Ley 49/2002).
4. Fecha e importe de cada donación dineraria.
5. Mención expresa del carácter irrevocable de la donación (sin perjuicio de las normas civiles imperativas).
6. Número de certificado, lugar, fecha y firma de la persona responsable.
Las menciones están en la constante `LEGAL` de `src/js/domain/certificate.js` y las verifica `tests/certificate-pdf.test.mjs`.

## Deducción
- Escalas en `SCALES` (`src/js/domain/deduction.js`). Para añadir un ejercicio nuevo, añade una fila y un test con un caso numérico.
- Recurrencia: N-1 y N-2 con importe > 0, D(N-1) ≥ D(N-2) y, desde 2024, D(N) ≥ D(N-1).
- Importes SIEMPRE en céntimos enteros.

## Modelo 182
- Registros de 250 posiciones. Valida con `npm test` (comprueba posiciones clave). Texto en mayúsculas sin acentos (Ñ y Ç se conservan), ISO-8859-1, CRLF.
- Fuente: diseño de registro de la AEAT del ejercicio 2025 (ver docs/normativa-fiscal.md).
