# Personal Finance: acceso por passkey y bloqueo local

Esta versión mantiene el inicio con Google y la validación de la cuenta Google autorizada. La passkey se registra en la cuenta Supabase autenticada; la verificación sigue siendo responsabilidad de Supabase Auth. No se almacenan credenciales biométricas ni claves privadas en la app.

## Activación antes de integrar

Supabase Auth passkeys continúa en estado experimental (SDK fijado en 2.120.0). Revisar el proyecto personal-finance → Authentication → Passkeys. No se aplicó ningún cambio en producción desde esta rama.

En el dominio actualmente publicado:
- RP Display Name: Personal Finance
- RP ID: cespedesgonzalezluis.github.io
- Origin: https://cespedesgonzalezluis.github.io
- Mantener sin cambios el proveedor Google, sus redirecciones y las políticas RLS existentes.

Si el proyecto ya tiene passkeys o un RP ID configurado, no cambiarlo sin revisar primero las credenciales existentes. Cambiar el RP ID invalida las anteriores. La configuración es del proyecto; no está limitada a una rama de GitHub.

## Uso después de habilitar y publicar

1. Inicia con Google como siempre.
2. En Parámetros → Seguridad de acceso, crea una clave o verifica una existente. iOS puede solicitar Face ID o el código del dispositivo.
3. Cuando Supabase confirme el registro o la autenticación se activa el bloqueo para este navegador/dispositivo.
4. Tras 5 minutos sin actividad, al ocultar la página y al volver a abrir una sesión guardada, la vista se oculta hasta una nueva verificación. Los formularios se conservan en la sesión activa.
5. Para recuperar el acceso se mantiene Google. Desactivar el bloqueo local no elimina las passkeys de la cuenta.

El bloqueo de vista es una capa de privacidad local, no una revocación de sesión ni un control de acceso del servidor. La pantalla de multitarea de iOS puede tomar su captura antes del evento de visibilidad, por lo que no se garantiza ocultar esa captura. Las claves pueden sincronizarse mediante el gestor de credenciales y Face ID no es obligatorio: iOS puede elegir otro mecanismo de verificación autorizado.

## Verificación

Ejecutar `node tests/passkey.test.cjs` para las pruebas simuladas de la capa local.
Antes de publicar, probar en iPhone real, sobre HTTPS con un RP configurado: registro, Face ID y PIN alternativo, cancelación sin desbloqueo, Google desde el acceso instalado, reapertura, bloqueo tras 5 minutos, regreso al primer plano, formulario abierto, dispositivo sin WebAuthn, sin conexión e identidad no autorizada. Confirmar que se mantiene el mismo ID de usuario y que los datos se leen con las políticas existentes. No se han ejecutado pruebas de inicio de sesión real ni se ha habilitado la prestación en Supabase.
