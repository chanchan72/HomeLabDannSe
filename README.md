# HomeLab DannSe

Aplicación personal y familiar con espacios de navegación personal y compartido. La primera etapa incluye identidad, inicio, configuración personal y administración de cuentas.

## Estructura

- `src/HomeLabDannSe.API` contiene la API ASP.NET Core, controladores, JWT y OpenAPI.
- `src/HomeLabDannSe.Business` contiene las reglas de cuentas, recuperación y sesiones.
- `src/HomeLabDannSe.DataAccess` contiene el contexto SQL Server y las migraciones de Entity Framework Core.
- `src/HomeLabDannSe.Entities` contiene entidades de Identity y contratos.
- `apps/web` contiene Angular standalone. La interfaz se organiza en `core`, `shared`, `layouts` y `features`. Los recursos gráficos están en `public/assets`.

## Ejecutar en desarrollo

Instala el SDK de .NET 10 indicado por `global.json`, Node.js 24.15 o posterior dentro de la serie 24 y una instancia SQL Server autorizada. En Windows puedes usar LocalDB para trabajar fuera de la red doméstica.

Si instalaste el SDK de forma aislada en Windows, agrega su carpeta al `PATH` de la terminal antes de ejecutar `dotnet`. Para la instalación local de HomeLab DannSe, usa `$env:Path = "$(Join-Path $env:LOCALAPPDATA 'HomeLabDannSe/dotnet');$env:Path"`.

Desde la raíz, configura los secretos y aplica la migración siguiendo la [guía de SQL Server](docs/setup/desarrollo.md). Luego ejecuta en dos terminales:

```powershell
dotnet run --project src/HomeLabDannSe.API
```

```powershell
cd apps/web
npm ci
npm start
```

Abre [HomeLab DannSe](http://localhost:4200). El servidor Angular conecta `/api` con la API local. El documento OpenAPI está disponible en `/openapi/v1.json` de la API durante desarrollo.

## Verificación

```powershell
dotnet tool restore
dotnet restore --locked-mode
dotnet build --no-restore
cd apps/web
npm run build
npm test
```

La [prueba de autenticación contra SQL Server](docs/setup/desarrollo.md#prueba-de-autenticación-aislada) requiere una base de pruebas. GitHub Actions verifica los builds y las pruebas de Angular.

Consulta las [decisiones de arquitectura](docs/adr/0001-primera-etapa.md), los [criterios de aceptación y pendientes](docs/requirements/primera-etapa.md) y [AGENTS.md](AGENTS.md).

Para probar **Documentos → Mi unidad** con archivos ficticios o conectar una cuenta autorizada, consulta la [guía de Google Drive](docs/setup/google-drive.md).

