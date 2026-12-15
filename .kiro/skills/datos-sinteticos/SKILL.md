---
name: datos-sinteticos
description: Genera o amplía los datos ficticios de la demo (data/seed.json) sin usar datos personales ni NIF reales.
---
# Skill: datos sintéticos

- Ejecuta `npm run seed`: genera `data/seed.json` de forma determinista (misma semilla → mismos datos).
- Datos **realistas** (el jurado valora una demo con datos realistas): nombres y apellidos españoles comunes combinados al azar, calles genéricas, empresas con nombres inventados y correos en el dominio reservado `.example` (RFC 2606). Nunca copiar personas, empresas o NIF reales.
- Los NIF se calculan con el algoritmo oficial para que sean **formalmente válidos**, pero los números son aleatorios y no corresponden a personas reales conocidas. Nunca copies NIF reales.
- Para la demo en vivo: crea patrones de recurrencia (mismo importe o más tres años seguidos), donaciones periódicas con cuotas pendientes y alguna empresa (persona jurídica).
- Tras regenerar, en el panel usa «Restablecer datos de demostración».
