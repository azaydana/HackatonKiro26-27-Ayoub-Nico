# Guion del pitch (3 minutos)

**0:00 – 0:30 · A quién ayuda y qué problema resuelve**
«Una ONG pequeña de Zaragoza recibe cientos de donaciones al año. En enero, una persona voluntaria pasa días cruzando hojas de cálculo para emitir certificados y preparar el modelo 182. Un error en un NIF o en una mención legal y la persona donante pierde su deducción. Nube Común lo resuelve en minutos.»

**0:30 – 1:45 · Demo en vivo (móvil y escritorio)**
1. *La ONG se da a conocer*: portada generada con la ficha de la entidad (misión, cifras, contacto).
2. *La persona dona* (vista móvil): elige 20 €/mes y ve al momento «Hacienda te devuelve 192 € al año». Rellena solo los datos que exige la ley y acepta la casilla de privacidad (sin marcar por defecto).
3. *Descarga su certificado*: en pantalla, impreso y en PDF, con todo el contenido del art. 24 de la Ley 49/2002.
4. *La ONG ve su impacto*: cuadro de mando, donante recurrente detectado automáticamente, simulador IRPF y fichero del modelo 182 listo para la AEAT.
5. Panel de accesibilidad: alto contraste, texto al 200 %, lectura fácil y lectura en voz alta.

**1:45 – 2:30 · Cómo lo hemos construido**
Desarrollo guiado por especificaciones con Kiro: requisitos en formato EARS, diseño y lista de tareas trazables (`Req X.Y` en el código); *steering* con reglas de accesibilidad, RGPD y normativa fiscal; *hooks* que ejecutan los tests y revisan la accesibilidad al guardar; 25 tests automáticos. Web sin dependencias, todo en local y con datos sintéticos.

**2:30 – 3:00 · Impacto**
Menos horas de gestión → más horas con las familias. Certificados sin errores → más confianza y más donantes recurrentes, que desgravan un 45 %. Accesible para cualquier persona, desde un móvil de 320 px.
