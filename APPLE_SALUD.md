# Importar Apple Salud desde Atajos

La PWA no consulta HealthKit directamente. El flujo es una importación revisable, no sincronización silenciosa. No se necesita una clave de API ni un token en Atajos. No introducir datos de salud en links, mensajes ni servicios externos.

## Configuración en iPhone
1. Instala/abre **Actions** de Sindre Sorhus (App Store, https://apps.apple.com/cl/app/actions/id1586435171), si aceptas usar esta app adicional. Su acción `Find Workout` consulta entrenamientos de Salud con permisos otorgados por el usuario. Si no aparece, sigue la documentación oficial del desarrollador (https://sindresorhus.com/actions).
2. En Atajos crea un nuevo atajo personalizado llamado "Entrenamiento → Personal One". Agrega `Find Workout` y configura el último entrenamiento (fecha de inicio descendente, límite 1 si la versión permite esas opciones). Comprueba qué propiedades ofrece su resultado.
3. Crea un diccionario con los nombres exactos de la tabla inferior. Usa la fecha de inicio en formato ISO 8601 con zona horaria. Convierte duración a minutos y distancia a kilómetros; los valores numéricos se transmiten sin unidad. Las frecuencias son opcionales y se dejan fuera si no están disponibles. No importes calorías ni otros campos.
4. Convierte el diccionario a texto JSON (por ejemplo, acción Texto con el diccionario como variable), luego "Copiar al portapapeles". Abre https://cespedesgonzalezluis.github.io/personal/#entrenamiento; el enlace no lleva datos.
5. En Personal One, elige Importar Apple Salud, pega el texto, pulsa Revisar, Continuar al registro y Guardar. Comprueba el origen "Apple Salud".
6. Tras probarlo manualmente, si lo deseas, crea una automatización personal de Apple Watch que ejecute el atajo al finalizar un entrenamiento. Es posible que Salud tarde en sincronizar y que algunas acciones necesiten que el dispositivo esté desbloqueado. La confirmación de importación sigue siendo manual.

| Clave | Campo | Obligatoria |
|---|---|---|
| start | Fecha y hora ISO 8601 con zona horaria | Sí |
| activity | Nombre de la actividad | Sí |
| duration_min | Duración numérica en minutos | Sí |
| distance_km | Distancia numérica en km | No |
| heart_rate_avg | FC media en ppm | No |
| heart_rate_max | FC máxima en ppm | No |

El reloj y sus APIs no necesariamente registran las velocidades o los intervalos configurados en la trotadora: se pueden completar a mano en Personal One. El importador solo acepta una sesión por vez. ID determinista por fecha-hora de inicio, evita volver a importar esa sesión. El aviso de sesiones manuales del mismo día requiere revisión. Los datos de prueba fueron ficticios y se verificaron con el adaptador simulado; no se han leído datos reales desde el iPhone ni se ha instalado el Atajo.
