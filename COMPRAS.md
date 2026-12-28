# Compras — Personal One
Rama de prueba. No desplegar ni fusionar en main sin autorización.

- Módulo independiente: shopping.js + shopping.css; sidebar y navegación integrados en index.html.
- Persistencia: fila JSON versionada en settings (user_id, category=system, metric=shopping-v1); la política RLS existente aplica y cada acceso filtra user_id. No se necesita migración. La escritura condicional por updated_at detecta conflictos entre dispositivos.
- Cuatro vistas, listas editables, modo supermercado por sección, productos recurrentes, cantidad, enlaces, precios objetivos, comparación por tienda, historial y registro manual del total pagado.
- Registrar gasto es una acción explícita posterior a la compra. El destino queda persistido antes de intentar la escritura: Reporte Mensual usa shoppingId y control de versión del snapshot; Tarjeta de Crédito usa el UUID de la compra. No se registra en ambos destinos. Si falla el segundo guardado se puede reintentar sin crear otro registro. Una eliminación manual posterior en el módulo financiero no vuelve a generar automáticamente un gasto.
- Los precios se ingresan manualmente; no hay scraping, alertas, ni integración Safari con Atajos en esta primera versión. La vista previa es independiente y no usa Supabase. El estado simulado se reinicia al recargar.
- Validación: node tests/shopping.test.cjs; node --check shopping.js. La prueba E2E opcional requiere Playwright y Chromium (node tests/shopping.browser.cjs); se verificará antes de pasar a producción. La prueba con datos reales requiere aprobación.
- Abrir shopping-preview.html descargado en el navegador para probar las cuatro vistas con datos ficticios. No requiere inicio de sesión ni conexión externa.
