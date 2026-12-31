# Google Drive en Documentos

**Mi unidad** muestra nombres y carpetas de la cuenta que el usuario autoriza. La búsqueda se aplica al inicio del nombre dentro de la carpeta actual. Los archivos con enlace de visualización se abren en Google.

## Demostración local

En Development, configura `Drive__Demo=true` en el proceso de la API y reinícialo. **Documentos** muestra archivos ficticios identificados como demostración. Para probar la cuenta real, deja `Drive__Demo=false` y usa los pasos siguientes.

## Conexión con una cuenta autorizada

1. En Google Cloud habilita Google Drive API, configura la pantalla de consentimiento y crea un cliente OAuth de tipo **Aplicación web**. Autoriza al usuario de prueba si el proyecto está en modo de pruebas.
2. Agrega la URI de redirección exacta `http://localhost:4200/documentos` para el desarrollo local. Usa siempre ese mismo origen para abrir HomeLab. Para otro ambiente registra el origen HTTPS aprobado con la ruta `/documentos`.
3. Configura `Drive:ClientId`, `Drive:ClientSecret` y `Drive:RedirectUri` en los secretos locales del proyecto API o mediante `Drive__ClientId`, `Drive__ClientSecret` y `Drive__RedirectUri` en el proceso. Guarda el secreto de cliente en el equipo que ejecuta la API.
4. Reinicia la API, entra a **Documentos** y elige **Conectar Google Drive**. Tras autorizar el acceso, comprueba que aparecen las carpetas de Mi unidad y abre un archivo en Google.

HomeLab pide `drive.metadata.readonly`. Google clasifica ese alcance como restringido. Revisa los requisitos de consentimiento y verificación aplicables antes de distribuir la aplicación. [Permisos de Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) · [OAuth para aplicaciones web](https://developers.google.com/identity/protocols/oauth2/web-server)

La autorización de Google se conserva temporalmente en memoria en la API y se vincula a la sesión de HomeLab. Al vencer, reiniciar la API o cambiar de sesión, vuelve a conectar la cuenta. **Desconectar** elimina la autorización local de esa sesión. Los permisos concedidos a la aplicación se pueden revocar en la cuenta de Google.
