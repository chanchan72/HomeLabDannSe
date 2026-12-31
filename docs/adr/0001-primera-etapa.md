# 0001 · Arquitectura de la primera etapa

**Estado**. Aprobada para la primera etapa por la instrucción de inicio del desarrollo.

Una solución .NET 10 con cuatro proyectos conserva la separación entre API, negocio, persistencia y entidades. Las referencias son `API → Business → DataAccess → Entities`. ASP.NET Core aporta inyección de dependencias e Identity. EF Core mantiene el modelo SQL Server mediante migraciones versionadas. Esta estructura sustituye para esta etapa el esquema de proyectos más amplio descrito en AGENTS.md.

Angular 22 usa componentes standalone y rutas diferidas. Los recursos gráficos y las tipografías se sirven con la aplicación. Electron y Capacitor quedan previstos para fases posteriores. La distribución de equipos de AGENTS.md sigue aplicando. La conexión SQL y los destinos de recuperación se suministran por ambiente.

El navegador usa el JWT de acceso en memoria. La cookie de renovación es segura, HttpOnly y de sitio estricto. La sesión dura hasta siete días y el JWT diez minutos. Cada renovación rota el secreto de la cookie. En la base se almacena el hash del secreto. Las solicitudes protegidas verifican la sesión y el estado de la cuenta. Identity invalida sesiones y enlaces previos mediante el cambio del sello de seguridad.

La web y la API comparten origen. Los endpoints públicos que reciben acciones de sesión exigen una cabecera de cliente y la API no habilita CORS. El rol `Administrator` se valida en el servidor y controla la navegación Angular. Cada administrador puede cambiar el estado de otras cuentas. Las cuentas iniciales se crean con un comando explícito exclusivo de Development.

Los enlaces de recuperación usan tokens de Identity de 30 minutos. El destino se configura con un correo de confianza por cuenta. Desarrollo admite un buzón local y el proveedor de entrega real se configura por ambiente.

