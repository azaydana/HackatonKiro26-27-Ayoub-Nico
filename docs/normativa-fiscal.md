# Normativa fiscal aplicada y fuentes

> Resumen orientativo para el prototipo. No sustituye al asesoramiento profesional.

## 1. Certificado de donativos — art. 24 Ley 49/2002
El certificado debe contener: (a) NIF y datos de identificación del donante y de la entidad donataria; (b) mención expresa de que la entidad está incluida entre las reguladas en el art. 16; (c) fecha e importe del donativo dinerario; (e) mención expresa del carácter irrevocable de la donación. Implementado en `src/js/domain/certificate.js` (constante `LEGAL`) y verificado en `tests/certificate-pdf.test.mjs`.

## 2. Deducción en el IRPF — art. 19 Ley 49/2002
La página indicada en el reto ([AEAT, Ayuda Renta, apartado 9.4](https://sede.agenciatributaria.gob.es/Sede/Ayuda/17Presentacion/100/9_4.shtml)) corresponde al **manual del ejercicio 2017**. Por eso el simulador aplica una **escala por ejercicio**:

| Ejercicios | Primer tramo | Resto | Resto recurrente | Límite | Fuente |
|---|---|---|---|---|---|
| 2016–2019 | 75 % de los primeros 150 € | 30 % | 35 % | 10 % base liquidable | Manual AEAT 2017, ap. 9.4.2 |
| 2020–2023 | 80 % de los primeros 150 € | 35 % | 40 % | 10 % | RDL 17/2020 |
| 2024 → | 80 % de los primeros 250 € | 40 % | 45 % | 10 % | RDL 6/2023 |

- Actividades prioritarias de mecenazgo: +5 puntos y límite del 15 % (manual 2017, ap. 9.4.1).
- Personas jurídicas (Impuesto sobre Sociedades, art. 20): 35 % / 40 % recurrente hasta 2023; 40 % / 50 % desde 2024 (límite 15 %).
- **Recurrencia**: donativos a la misma entidad en los dos ejercicios inmediatos anteriores con importe igual o superior al del ejercicio anterior; desde 2024 el diseño del modelo 182 lo formula incluyendo el ejercicio actual: «por un importe en este ejercicio y el del periodo impositivo anterior, igual o superior, en cada uno de ellos, al del ejercicio inmediato anterior».
- No se incluyen las deducciones autonómicas.

## 3. Modelo 182 — diseño de registro (ejercicio 2025)
Fuente: AEAT, *Diseños de registro. Modelos 100 al 199*, «182 – Orden EHA/3021/2007 (actualizado por Orden HAC/1430/2025)».

Registro tipo 1 (declarante): 1 tipo «1» · 2-4 «182» · 5-8 ejercicio · 9-17 NIF declarante · 18-57 denominación · 58 soporte «T» · 59-67 teléfono · 68-107 persona de contacto · 108-120 nº justificante · 121-122 complementaria/sustitutiva · 123-135 declaración anterior · 136-144 nº de registros · 145-159 importe total · 160 naturaleza del declarante («1» entidad Ley 49/2002) · 161-237 blancos · 238-250 sello electrónico (blancos).

Registro tipo 2 (declarado): 1 «2» · 2-4 «182» · 5-8 ejercicio · 9-17 NIF declarante · 18-26 NIF declarado · 27-35 NIF representante legal · 36-75 apellidos y nombre / razón social · 76-77 provincia · 78 clave (A general / B actividad prioritaria) · 79-83 % deducción (el del tramo que excede de 250 €; si no se supera, el del art. 19) · 84-96 importe · 97 especie · 98-99 CCAA · 100-104 % CCAA · 105 naturaleza F/J/E · 106 revocación · 107-110 ejercicio revocación · 111 tipo de bien · 112-131 identificación del bien · 132 recurrencia (1 sí / 2 no) · 133-141 NIF titular patrimonio protegido · 142-181 nombre titular · 182-250 blancos.

Reglas generales: numéricos a la derecha con ceros, alfanuméricos a la izquierda con blancos, MAYÚSCULAS sin vocales acentuadas ni caracteres especiales, ISO-8859-1.
