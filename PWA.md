# Personal Finance · PWA para iPhone

## Instalación cuando la versión esté publicada
1. Abrir la URL de producción en Safari.
2. Compartir → Agregar a pantalla de inicio → Abrir como app web (si aparece).
3. Abrir Finance desde la pantalla de inicio y acceder con Google.

Si anteriormente se instaló un icono morado, eliminar únicamente ese acceso directo y volver a añadirlo después de publicar. La aplicación debe abrirse con su nueva imagen lima.

## Diseño y datos
- Se conservan las páginas, el código de negocio, la conexión a Supabase y el flujo de autenticación.
- El manifiesto y el service worker tienen alcance relativo; funcionan bajo el subdirectorio de GitHub Pages.
- El service worker cachea únicamente la página pública de desconexión. No cachea HTML de la aplicación, solicitudes de autenticación, recursos de Supabase ni datos financieros. El comportamiento de almacenamiento propio de la app y del proveedor de autenticación no cambia.
- No se recarga automáticamente una sesión activa: al volver a abrir la aplicación se solicita la versión publicada por red.
- Face ID, notificaciones push y edición sin internet no están implementados.

## Pruebas iPhone pendientes de validar en un dispositivo real
- Agregar desde Safari y abrir el icono; confirmar que no aparece la barra de Safari, y comprobar la zona superior y el indicador inferior.
- Iniciar sesión con Google desde el icono. Confirmar regreso al origen permitido y acceso a las páginas.
- Revisar Inicio, Mensual, Tarjeta y Más; abrir modales de edición, teclado y cierre sin modificar datos reales.
- Probar el mensaje de conexión perdida y la pantalla de desconexión; reconectar y abrir nuevamente.
- Comprobar que una actualización publicada no interrumpe un formulario activo.

La rama `pwa-iphone` se mantiene separada de producción hasta que se autorice la integración.
