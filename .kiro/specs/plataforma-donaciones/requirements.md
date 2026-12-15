# Documento de requisitos — Plataforma de donaciones con certificado fiscal

## Introducción
Prototipo web para que una ONG acogida a la Ley 49/2002 registre las donaciones en dinero que recibe y emita certificados válidos para que las personas donantes se deduzcan la donación en el IRPF. Sigue el recorrido del briefing: la ONG se da a conocer → la persona se registra y dona → descarga su certificado → la ONG ve su impacto. Formato de criterios: EARS (*WHEN / IF / THE SYSTEM SHALL*).

Glosario: **Entidad** (la ONG donataria), **Donante** (persona física o jurídica), **Donación** (entrega dineraria), **Certificado** (documento del art. 24 Ley 49/2002), **Panel** (área de gestión de la entidad).

---
## NÚCLEO OBLIGATORIO

### Requisito 1 — Ficha de la entidad
**Historia:** Como responsable de la ONG quiero mantener los datos de la entidad para que aparezcan en la web pública y en los certificados.
1. THE SYSTEM SHALL guardar denominación, NIF, domicilio fiscal, teléfono, email, misión y si está acogida al régimen fiscal de la Ley 49/2002.
2. WHEN se guarda la ficha, THE SYSTEM SHALL validar que el NIF tiene formato y dígito de control válidos de persona jurídica.
3. IF la entidad no está acogida a la Ley 49/2002, THEN THE SYSTEM SHALL impedir la emisión de certificados y mostrar un aviso explicativo.
4. THE SYSTEM SHALL generar la página pública (logo, misión, cifras y contacto) a partir de los datos de la ficha.

### Requisito 2 — Alta de donantes
**Historia:** Como ONG quiero dar de alta donantes con sus datos fiscales para poder certificar sus donaciones.
1. THE SYSTEM SHALL registrar tipo (persona física / jurídica), nombre y apellidos o razón social, NIF y domicilio fiscal (dirección, código postal, municipio, provincia).
2. WHEN se introduce un NIF, THE SYSTEM SHALL validarlo (DNI, NIE o NIF de entidad) y rechazarlo con un mensaje claro si es incorrecto.
3. IF ya existe un donante con el mismo NIF, THEN THE SYSTEM SHALL impedir el duplicado y ofrecer abrir su ficha.
4. THE SYSTEM SHALL pedir solo los datos necesarios; el email será opcional.
5. WHEN un donante se registra desde la web pública, THE SYSTEM SHALL exigir la casilla de consentimiento (sin marcar por defecto) y registrar la versión de la política aceptada con fecha y hora.
6. WHILE la persona donante tiene la sesión iniciada en «Mi área», WHEN hace una nueva donación, THE SYSTEM SHALL usar sus datos fiscales guardados sin volver a pedirlos y pedir solo importe, frecuencia y forma de pago.
7. IF la persona donante con sesión iniciada aceptó una versión anterior de la política de privacidad, THEN THE SYSTEM SHALL pedirle que acepte la versión vigente antes de donar.
8. IF una persona sin sesión introduce un NIF ya registrado, THEN THE SYSTEM SHALL indicarle que entre en «Mi área» con su código para donar sin repetir sus datos, sin revelar los datos guardados.

### Requisito 3 — Registro de donaciones en dinero
1. THE SYSTEM SHALL registrar para cada donación: donante, fecha, importe en euros y forma de pago (transferencia, domiciliación, tarjeta, Bizum, efectivo).
2. IF el importe no es mayor que 0 o tiene más de dos decimales, THEN THE SYSTEM SHALL rechazarlo.
3. IF la fecha es posterior a hoy, THEN THE SYSTEM SHALL rechazarla.
4. THE SYSTEM SHALL asignar a cada donación un número de referencia único y correlativo por ejercicio.

### Requisito 4 — Certificado individual imprimible (art. 24 Ley 49/2002)
1. WHEN se solicita el certificado de una donación, THE SYSTEM SHALL mostrar un documento imprimible con: NIF y datos de identificación de donante y entidad; mención expresa de que la entidad está incluida entre las entidades beneficiarias del mecenazgo (art. 16 Ley 49/2002); fecha e importe de la donación; mención expresa del carácter irrevocable de la donación.
2. THE SYSTEM SHALL incluir número de certificado, lugar y fecha de emisión y firma de la persona responsable.
3. WHEN se pulsa "Imprimir", THE SYSTEM SHALL ofrecer una versión de impresión limpia (sin menús) en A4.

---
## MEJORAS

### Requisito 5 — Certificado anual
1. WHEN se solicita el certificado anual de un donante y ejercicio, THE SYSTEM SHALL agrupar todas sus donaciones del ejercicio con fecha e importe y el total, con las mismas menciones del Req. 4.
2. IF el donante no tiene donaciones en el ejercicio, THEN THE SYSTEM SHALL indicarlo y no emitir el certificado.

### Requisito 6 — Exportación a PDF
1. WHEN se pulsa "Descargar PDF", THE SYSTEM SHALL generar en el navegador un PDF del certificado (individual o anual) con título y metadatos de idioma, sin enviar datos a servidores externos.

### Requisito 7 — Donaciones periódicas e histórico por donante
1. THE SYSTEM SHALL permitir crear una donación periódica (mensual, trimestral o anual) con importe, forma de pago y fecha de inicio, y pausarla o reanudarla.
2. WHEN se ejecuta "Registrar cuotas pendientes", THE SYSTEM SHALL crear las donaciones vencidas hasta hoy sin duplicar las ya registradas.
3. THE SYSTEM SHALL mostrar el histórico de cada donante: donaciones por ejercicio, totales y gráfico, con alternativa en tabla.

---
## DESAFÍO

### Requisito 8 — Simulador de deducción IRPF con detección de recurrencia
1. THE SYSTEM SHALL calcular la deducción estatal en el IRPF según la escala del ejercicio (2016–2019, 2020–2023 y 2024 en adelante) y el coste real de la donación.
2. WHEN el simulador se usa sobre un donante registrado, THE SYSTEM SHALL detectar automáticamente si es **donante recurrente** con su histórico en la entidad y aplicar el porcentaje incrementado.
3. WHERE se indique la base liquidable, THE SYSTEM SHALL limitar la base de deducción al 10 % (15 % si es actividad prioritaria de mecenazgo).
4. THE SYSTEM SHALL mostrar el desglose por tramos y la explicación de la recurrencia en lenguaje claro.
5. THE SYSTEM SHALL mostrar en el formulario público de donación cuánto devuelve Hacienda y cuánto cuesta realmente la donación.
6. THE SYSTEM SHALL marcar en el panel a los donantes recurrentes.

### Requisito 9 — Exportación para el modelo 182
1. WHEN se exporta un ejercicio, THE SYSTEM SHALL generar un fichero de texto con un registro de tipo 1 (declarante) y un registro de tipo 2 por donante según el diseño de registro de la AEAT (250 posiciones, ISO-8859-1).
2. THE SYSTEM SHALL rellenar clave A, % de deducción, importe, provincia (de su código postal), naturaleza F/J/E y recurrencia 1/2.
3. THE SYSTEM SHALL ofrecer también un CSV legible para revisión y una previsualización en pantalla.

---
## TRANSVERSALES

### Requisito 10 — Accesibilidad (WCAG 2.1 AA)
1. THE SYSTEM SHALL ser utilizable por completo con teclado, con foco visible y enlace para saltar al contenido.
2. THE SYSTEM SHALL cumplir contraste ≥ 4,5:1, etiquetas en todos los formularios, texto alternativo, encabezados jerárquicos e idioma `es`.
3. WHEN cambia la vista, THE SYSTEM SHALL actualizar el título, mover el foco al encabezado principal y anunciarlo.
4. THE SYSTEM SHALL ofrecer un panel con alto contraste, tamaño de texto, reducción de movimiento, lectura en voz alta y lectura fácil, y recordar las preferencias.

### Requisito 11 — Diseño responsive
1. THE SYSTEM SHALL mostrarse correctamente desde 320 px sin desplazamiento horizontal y con objetivos táctiles ≥ 44 px.
2. THE SYSTEM SHALL adaptar tablas y gráficos a pantallas pequeñas y ofrecer vista de tableta.

### Requisito 12 — Protección de datos
1. THE SYSTEM SHALL enlazar aviso legal, política de privacidad, cookies y accesibilidad en todas las páginas.
2. THE SYSTEM SHALL mostrar información básica de protección de datos y casilla sin marcar en los formularios.
3. THE SYSTEM SHALL enmascarar el NIF en los listados.
4. THE SYSTEM SHALL permitir a la persona donante consultar, exportar y solicitar la supresión de sus datos con un código de acceso, aplicando bloqueo si existe obligación legal de conservación.
5. THE SYSTEM SHALL proteger el panel con contraseña y guardar contraseñas y códigos cifrados (PBKDF2).
6. WHEN una persona visita la web por primera vez (o cambia la versión del aviso), THE SYSTEM SHALL mostrar un aviso modal accesible de bienvenida con información sobre cookies y almacenamiento local y ajustes rápidos de accesibilidad.
7. THE SYSTEM SHALL ofrecer en ese aviso los botones «Aceptar todo» y «Solo necesarias» con la misma prominencia, más «Guardar mi selección»; el almacenamiento técnico estará siempre activo y el de preferencias solo con consentimiento.
8. IF la persona cierra el aviso con Esc, THEN THE SYSTEM SHALL aplicar «Solo necesarias».
9. THE SYSTEM SHALL registrar la elección (versión, fecha y hora) y permitir reabrir el aviso desde el pie de todas las páginas para cambiarla.
10. WHILE la persona esté leyendo una página legal, THE SYSTEM SHALL no tapar el contenido con el aviso; se volverá a mostrar al salir si aún no ha decidido.

### Requisito 14 — Pasarela de pago (modo pruebas)
**Historia:** Como persona donante quiero pagar con el método que prefiera de forma segura y saber al momento si el pago se ha completado.
1. THE SYSTEM SHALL ofrecer en la web pública los métodos tarjeta (Visa, Mastercard), Bizum y domiciliación bancaria SEPA.
2. WHEN se paga con tarjeta, THE SYSTEM SHALL validar titular, número (algoritmo de Luhn), caducidad no vencida y CVC, y mostrar la marca detectada.
3. WHILE la pasarela esté en modo pruebas, THE SYSTEM SHALL aceptar solo las tarjetas de prueba publicadas, simular rechazos y mostrarlo con la etiqueta «Modo pruebas».
4. THE SYSTEM SHALL no almacenar nunca el número completo ni el CVC de la tarjeta: solo marca, últimos 4 dígitos y una referencia de pago.
5. WHEN se elige domiciliación, THE SYSTEM SHALL validar el IBAN (módulo 97), mostrar el texto del mandato SEPA con el identificador de acreedor de la entidad y exigir su aceptación (casilla sin marcar); se guardará el IBAN enmascarado y la referencia del mandato.
6. IF la donación es periódica, THEN THE SYSTEM SHALL ofrecer solo tarjeta o domiciliación (no Bizum).
7. WHILE se procesa el pago, THE SYSTEM SHALL bloquear el botón, indicar el progreso de forma accesible (región viva) y, si el pago falla, mostrar el motivo sin registrar la donación.
8. THE SYSTEM SHALL mostrar la referencia y el medio de pago en la confirmación, en Mi área y en el panel.

### Requisito 13 — Datos sintéticos y calidad
1. THE SYSTEM SHALL cargar datos ficticios generados por script (sin NIF reales) y permitir restablecerlos.
2. THE SYSTEM SHALL disponer de tests automatizados para la lógica de dominio.
