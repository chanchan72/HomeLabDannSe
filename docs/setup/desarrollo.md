# Desarrollo con SQL Server

## Configuración local

Utiliza el proyecto `src/HomeLabDannSe.API` para guardar secretos. Para la instancia autorizada, el formato de conexión solicitado es `Data Source=<HOST>\<INSTANCIA>;Initial Catalog=HomeLabDannSe;User ID=sa;Password=<CONTRASEÑA_LOCAL>;TrustServerCertificate=True`. Completa esos valores localmente. También puedes usar una conexión con seguridad integrada cuando tu cuenta de Windows tenga permisos.

En Windows, para un entorno aislado con SQL Server LocalDB:

```powershell
SqlLocalDB create HomeLabDannSeDev -s
$api = 'src/HomeLabDannSe.API'
$connection = 'Server=(localdb)\HomeLabDannSeDev;Initial Catalog=HomeLabDannSe;Integrated Security=True;TrustServerCertificate=True'
dotnet user-secrets set 'ConnectionStrings:DefaultConnection' $connection --project $api
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 32
$rng.GetBytes($bytes)
$rng.Dispose()
dotnet user-secrets set 'Auth:SigningKey' ([Convert]::ToBase64String($bytes)) --project $api
```

Elige una contraseña temporal común de al menos 12 caracteres, con mayúsculas, minúsculas, números y símbolos. Guárdala como `Seed:TemporaryPassword`. Define los alias y nombres para mostrar en `Seed:Backup:UserName`, `Seed:Backup:DisplayName`, `Seed:FamilyAdmin:UserName`, `Seed:FamilyAdmin:DisplayName`, `Seed:FamilyMember:UserName` y `Seed:FamilyMember:DisplayName`. Las cuentas `Backup` y `FamilyAdmin` reciben el rol de administrador.

## Migrar y crear las cuentas

Verifica que el servidor esté autorizado y que el catálogo sea exactamente `HomeLabDannSe`. EF aplica la migración al catálogo de la conexión efectiva. Los destinos reales se guardan en configuración local.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet tool restore
dotnet ef database update --project src/HomeLabDannSe.DataAccess --startup-project src/HomeLabDannSe.API
dotnet run --no-launch-profile --project src/HomeLabDannSe.API -- --seed-development
```

El comando de cuentas puede repetirse y conserva las contraseñas existentes. Cada usuario puede cambiar su contraseña desde Configuración personal. El comando de cuentas solo está habilitado en Development, y las cuentas con contraseña temporal requieren un cambio antes de iniciar sesión en producción.

Para revisar el SQL que se aplicará en un cambio de ambiente, utiliza `dotnet ef migrations script --idempotent --project src/HomeLabDannSe.DataAccess --startup-project src/HomeLabDannSe.API`.

## Recuperación de contraseña

Define `Seed:<Cuenta>:Email` para una dirección autorizada y única. Las cuentas son `Backup`, `FamilyAdmin` y `FamilyMember`. Al volver a ejecutar el comando de cuentas, puede asociar un correo a una cuenta existente que todavía carece de uno.

Para probar sin enviar correo, define `Recovery:PickupDirectory` con una carpeta privada absoluta fuera del repositorio. Los mensajes `.eml` contienen enlaces de un uso. Abre el enlace localmente y elimina los mensajes de prueba cuando termines.

Para envío real, configura `Recovery:FrontendUrl` con el origen público para los clientes autorizados, `Recovery:From` y `Recovery:Smtp:Host`. El puerto predeterminado de STARTTLS es 587. Si tu servidor requiere autenticación, configura `Recovery:Smtp:UserName` y `Recovery:Smtp:Password` mediante secretos.

## Prueba de autenticación aislada

Crea una base SQL LocalDB de prueba con su propia conexión. En un proceso de desarrollo configura por variables de entorno los usuarios ficticios `testbackup`, `testadmin` y `testmember` en `Seed__Backup__UserName`, `Seed__FamilyAdmin__UserName` y `Seed__FamilyMember__UserName`, respectivamente. Define también `DisplayName` para cada cuenta y `Seed__FamilyMember__Email=invitada@example.invalid`. Aplica la migración, crea las cuentas y ejecuta la API con `Recovery__PickupDirectory` apuntando a un buzón de prueba.

Usa la contraseña temporal y el buzón de esa base descartable en la terminal de pruebas:

```powershell
$env:HOMELAB_SMOKE_PASSWORD = '<CONTRASEÑA_DE_PRUEBAS>'
$env:HOMELAB_SMOKE_MAIL = '<DIRECTORIO_DEL_BUZÓN_DE_PRUEBAS>'
node tests/auth-smoke.mjs
```

La prueba utiliza una API local y cambia temporalmente el estado y la contraseña de la cuenta ficticia. Verifica roles, renovación, revocación, cambio y recuperación.

## Configuración para la torre

Prepara una base independiente y un usuario de servicio con permisos mínimos. Usa una identidad de migración separada para aplicar el esquema revisado. Suministra otra clave JWT, una conexión que valide el certificado de SQL Server, `AllowedHosts` con los hosts aprobados y HTTPS. Sirve Angular y `/api` bajo el mismo origen privado. Persiste las claves de Data Protection en una ubicación protegida mediante `DataProtection:KeyDirectory` y configura su protección y respaldo para el ambiente. Realiza el cambio de contraseñas temporales antes de habilitar la instalación.

