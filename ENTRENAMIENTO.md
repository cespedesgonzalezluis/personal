# Entrenamiento · Personal One

Rama de desarrollo exclusivamente. No desplegar ni apuntar a una base de producción para las pruebas.

## Componentes
- `training.js`: interfaz aislada mediante Shadow DOM; utiliza el cliente Supabase y la sesión autenticada de Personal One. No guarda registros personales en localStorage ni tiene una clave de servicio.
- `supabase/entrenamiento.sql`: esquema independiente, RLS por usuario con políticas SELECT/INSERT/UPDATE/DELETE y permisos limitados a authenticated. No aplicado.
- `index.html`: navegación, carga del módulo y protección de operaciones pendientes al refrescar o cerrar sesión.

## Validación pendiente en entorno de desarrollo
1. Configurar una copia de desarrollo de la aplicación con un proyecto Supabase separado. No usar las credenciales de producción en ese entorno. Aplicar el SQL con autorización y después comprobar permisos/asesores. 
2. Verificar con dos cuentas de prueba que cada cuenta solamente pueda leer, insertar, actualizar y eliminar sus propios registros. Comprobar que visitantes anónimos no tengan acceso. Revisar errores de sincronización y conflictos entre dispositivos.
3. Probar navegación autenticada, alta/edición/borrado, copia semanal sin sobrescribir, plantilla, filtros, exportación y reingreso en otro navegador. Verificar especialmente iPhone/PWA. 
4. Solo tras aprobación explícita, aplicar la migración a producción y fusionar la rama. La tabla debe estar disponible antes de desplegar el frontend.

## Estado de pruebas
Sintaxis JS del módulo y de scripts del index comprobada. En un navegador con un adaptador de base de datos simulado se verificaron carga vacía, guardado de plan, plantilla, registro de sesión, cambio de estado a Realizado, historial y recarga. No se ha ejecutado el esquema ni probado la autenticación real de extremo a extremo. No hay datos ficticios precargados en el módulo integrado.

La ayuda local realiza resúmenes descriptivos de los registros; no es una conexión a un modelo de IA. No hay importación automática de Apple Watch todavía.
