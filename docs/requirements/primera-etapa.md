# Requisitos de la primera etapa

| ID | Criterio verificable |
| --- | --- |
| BASE-01 | La solución .NET contiene cuatro proyectos y compila con .NET 10. Angular se construye desde su lockfile. |
| BASE-02 | Identity aplica su migración a HomeLabDannSe. El comando de desarrollo crea tres cuentas con una contraseña temporal configurada por operador. |
| AUTH-01 | Se puede ingresar con usuario o correo, consultar el perfil, renovar y cerrar sesión. Un JWT revocado no permite consultar el perfil. |
| AUTH-02 | Un enlace de recuperación válido cambia la contraseña una vez. El cambio mediante contraseña actual también invalida sesiones anteriores. |
| AUTH-03 | Las cuentas inactivas pierden el acceso. El rol de administración se valida por ruta y por endpoint. |
| UI-01 | El ingreso permite mostrar la contraseña y presenta validación, errores y estado de carga. |
| UI-02 | Inicio presenta la aplicación, el perfil y un enlace a Mi espacio. Mi espacio conserva los accesos rápidos y los eventos de ejemplo. |
| UI-03 | El menú principal se muestra a la izquierda en escritorio y se abre con un botón a la izquierda en pantallas estrechas. Cada opción abre su ruta y es accesible con teclado. |
| UI-04 | Inicio muestra a los administradores los equipos previstos para supervisión. Sin monitoreo configurado, las tarjetas muestran «Sin datos» y las métricas aparecen como «Sin lectura». |
| DOC-01 | Un usuario autenticado puede autorizar Google Drive para consultar metadatos en su sesión, abrir Mi unidad, navegar carpetas, buscar por inicio de nombre y abrir los archivos en Google cuando hay un enlace disponible. |
| DOC-02 | Documentos identifica la demostración, informa si la integración carece de configuración y permite volver a conectar la cuenta si vence la autorización. Otra sesión de HomeLab requiere su propia autorización. |

## Pendientes

Las pantallas de IA, productividad, audio, fotos, entretenimiento, estudio musical, creación, hogar, finanzas y automatizaciones reservan sus rutas. En Documentos quedan pendientes la carga, OCR, clasificación, importación y consulta inteligente. La persistencia de espacios, la membresía y los eventos reales llegarán con los módulos respectivos.

La supervisión de equipos requiere una fuente autorizada de disponibilidad y métricas en la API, protegida por el rol de administrador.

El paso a la torre requiere configuración de certificados, permisos SQL, entrega de correo, respaldo y credenciales definitivas. La distribución Electron e iOS y las integraciones externas tienen su propia etapa. El catálogo de capacidades completo está en [AGENTS.md](../../AGENTS.md).

