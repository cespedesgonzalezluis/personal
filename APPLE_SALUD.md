# Importar Apple Salud desde Atajos

La PWA no consulta HealthKit directamente. El flujo es una importación revisable, no sincronización silenciosa. No se necesita una clave de API ni un token en Atajos. No introducir datos de salud en links, mensajes ni servicios externos.

## Configuración en iPhone
1. Instala/abre **Actions** de Sindre Sorhus (App Store, https://apps.apple.com/cl/app/actions/id1586435171), si aceptas usar esta app adicional. Su acción `Find Workout` consulta entrenamientos de Salud con permisos otorgados por el usuario. Si no aparece, sigue la documentación oficial del desarrollador (https://sindresorhus.com/actions).
2. En Atajos crea un nuevo atajo personalizado llamado "Entrenamiento → Personal One". Agrega `Find Workout` y configura el último entrenamiento (fecha de inicio descendente, límite 1 si la versión permite esas opciones). Comprueba qué propiedades ofrece su resultado.
3. Crea un diccionario con los nombres exactos de la tabla inferior. El importador acepta el formato local de Actions (DD-MM-AAAA, HH:mm, interpretado en America/Santiago, y números chilenos con unidades) o el formato ISO 8601 con zona horaria y números normalizados. Si entrenaste en otra zona horaria, configura las fechas en ISO 8601. Las frecuencias son opcionales y se dejan fuera si no están disponibles. Solo se guardan los campos de actividad y bienestar mostrados en la revisión.
4. Convierte el diccionario a texto JSON (por ejemplo, acción Texto con el diccionario como variable), luego "Copiar al portapapeles". Abre Personal One desde el icono de la PWA instalada para reutilizar su sesión; no es necesario abrir el navegador.
5. En Personal One, elige Importar Apple Salud, pega el texto, pulsa Revisar y después Guardar entrenamiento. Solo verás los campos compatibles con un valor presente en el JSON; las propiedades no compatibles se omiten y no se guardan. Comprueba el origen "Apple Salud". El detalle de las importaciones es de solo lectura; el formulario de registro manual se mantiene separado.
6. Tras probarlo manualmente, si lo deseas, crea una automatización personal de Apple Watch que ejecute el atajo al finalizar un entrenamiento. Es posible que Salud tarde en sincronizar y que algunas acciones necesiten que el dispositivo esté desbloqueado. La confirmación de importación sigue siendo manual.

| Clave | Campo | Obligatoria |
|---|---|---|
| start | Fecha y hora de inicio, local chilena o ISO 8601 con zona horaria | Sí |
| end | Fecha y hora de término, mismo formato | No |
| activity | Nombre de la actividad | Sí |
| duration | Duración con unidad `s` (Actions) | Sí, o duration_min |
| duration_min | Duración numérica en minutos | Sí, o duration |
| distance | Distancia con unidad `m` (Actions) | No |
| distance_km | Distancia numérica en km | No |
| speed_avg | Velocidad media con unidad `km/h` (Actions) | No |
| heart_rate_avg | FC media en ppm | No |
| heart_rate_max | FC máxima en ppm | No |

El reloj y sus APIs no necesariamente registran las velocidades o los intervalos configurados en la trotadora; esa información pertenece al registro manual separado. El importador solo acepta una sesión por vez. ID determinista por fecha-hora de inicio, evita volver a importar esa sesión. El aviso de sesiones manuales del mismo día requiere revisión. Los datos de prueba fueron ficticios y se verificaron con el adaptador simulado; no se han leído datos reales desde el iPhone ni se ha instalado el Atajo.
