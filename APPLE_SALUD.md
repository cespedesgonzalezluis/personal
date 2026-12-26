# Importar Apple Salud desde Atajos

La PWA no consulta HealthKit directamente. El flujo es una importación revisable, no sincronización silenciosa. No se necesita una clave de API ni un token en Atajos. No introducir datos de salud en links, mensajes ni servicios externos.

## Configuración en iPhone
1. Instala/abre **Actions** de Sindre Sorhus (App Store, https://apps.apple.com/cl/app/actions/id1586435171), si aceptas usar esta app adicional. Su acción `Find Workout` consulta entrenamientos de Salud con permisos otorgados por el usuario. Si no aparece, sigue la documentación oficial del desarrollador (https://sindresorhus.com/actions).
2. En Atajos crea un nuevo atajo personalizado llamado "Entrenamiento → Personal One". Agrega `Find Workout` y configura los entrenamientos recientes (fecha de inicio descendente; por ejemplo, filtro de los últimos 30 días y límite 50 si la versión permite esas opciones). El límite 1 sigue siendo compatible. Comprueba qué propiedades ofrece su resultado.
3. Crea un diccionario con los nombres exactos de la tabla inferior. El importador acepta el formato local de Actions (DD-MM-AAAA, HH:mm, interpretado en America/Santiago, y números chilenos con unidades) o el formato ISO 8601 con zona horaria y números normalizados. Si entrenaste en otra zona horaria, configura las fechas en ISO 8601. Las frecuencias son opcionales y se dejan fuera si no están disponibles. Solo se guardan los campos de actividad y bienestar mostrados en la revisión.
4. Convierte el diccionario a texto JSON (por ejemplo, acción Texto con el diccionario como variable), luego "Copiar al portapapeles". Abre Personal One desde el icono de la PWA instalada para reutilizar su sesión; no es necesario abrir el navegador.
5. En Personal One, elige Importar Apple Salud, pega el texto, pulsa Revisar, selecciona las sesiones deseadas y pulsa Guardar. Las sesiones ya importadas y repetidas en la lista quedan bloqueadas; las coincidencias posibles con registros manuales se dejan sin marcar para confirmación individual. Las filas con errores no se guardan. Solo verás los campos compatibles con un valor presente en el JSON; las propiedades no compatibles se omiten y no se guardan. Comprueba el origen "Apple Salud". El detalle de las importaciones es de solo lectura; el formulario de registro manual se mantiene separado.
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

El reloj y sus APIs no necesariamente registran las velocidades o los intervalos configurados en la trotadora; esa información pertenece al registro manual separado. El importador admite un diccionario individual, un array JSON de diccionarios (o textos JSON individuales), o un objeto con la clave `workouts` que contiene un array. Límite de 100 sesiones y 128 KB por importación. El guardado confirmado se ejecuta en un lote sin sobrescribir registros existentes. ID determinista por fecha-hora de inicio, evita volver a importar esa sesión. El aviso de sesiones manuales del mismo día requiere revisión. Los datos de prueba fueron ficticios y se verificaron con el adaptador simulado; no se han leído datos reales desde el iPhone ni se ha instalado el Atajo.

## Varios entrenamientos en un atajo
1. Configura Buscar Workout con fecha descendente y un filtro temporal o límite de resultados.
2. Añade Repetir con cada elemento sobre Workouts. Dentro de la repetición, construye el Diccionario con las propiedades de Elemento de repetición, no de la lista completa. Añade Texto con el Diccionario como variable, de modo que cada vuelta produzca un objeto JSON.
3. Después de Finalizar repetición, usa Combinar texto sobre Resultados de repetición, separador personalizado coma. Añade Texto con un corchete de apertura, la variable Texto combinado y un corchete de cierre. Copia ese Texto al portapapeles.
4. Abre Personal One desde el icono instalado, pega el array, revisa y guarda solo las sesiones deseadas. No se requiere abrir Chrome ni enviar datos en una URL.

Ejemplo ficticio mínimo: `[{"start":"2025-01-01T10:00:00-03:00","activity":"Walking","duration_min":20},{"start":"2025-01-02T10:00:00-03:00","activity":"Running","duration_min":25}]`.
