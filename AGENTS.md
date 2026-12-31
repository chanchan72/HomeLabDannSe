# AGENTS.md — HomeLabDannSe

> Instrucciones permanentes para Codex y otros agentes de desarrollo.
> Versión inicial: 1.0 | 2026-12-31
> Estado: planificación y bootstrap; ninguna integración debe considerarse implementada hasta comprobarla.

## 1. Objetivo y reglas de alcance

HomeLabDannSe es una plataforma privada, doméstica y multiplataforma para consumir servicios digitales autoalojados y autorizados desde una interfaz común. Debe ofrecer aplicaciones instalables para Windows e iOS, con acceso a inteligencia artificial, documentos, productividad, multimedia y otros módulos. La administración técnica es una sección protegida del mismo producto, no el propósito principal de la experiencia de usuario.

- Una aplicación familiar, una identidad por usuario, módulos habilitables y espacios privados/compartidos.
- Reutilizar motores maduros; desarrollar la experiencia, lógica específica, permisos y orquestación propios. No recrear bases de datos, emuladores, VPN, LLM, OCR, transcodificadores ni protocolos especializados.
- Integrar mediante API, SDK, CLI o adaptadores. Reutilizar el cliente oficial cuando sea más fiable que un visor propio. Evitar iframes por defecto.
- Cada tarea debe entregar una porción vertical verificable; no implementar los 64 requerimientos de golpe.
- El catálogo de abajo es alcance deseado, no compromiso de una versión. Lo no definido se registra como pendiente; no inventar reglas de negocio, integraciones, credenciales ni datos reales.
- No cambiar stack, distribución de equipos, topología, autenticación, estrategia de almacenamiento o alcance sin aprobación y ADR.
- El repositorio puede ser público. Nunca incluir datos personales, información institucional, nombres o direcciones privadas de equipos y redes, recibos, historiales, credenciales ni detalles del hogar. Los ejemplos deben ser ficticios.

## 2. Arquitectura aprobada y responsabilidades

| Entorno | Responsabilidad | No debe asumir |
| --- | --- | --- |
| Estación Windows portátil (Acer) | Desarrollo Angular/.NET/Electron, pruebas locales aisladas, Git, compilación Windows. Puede salir de la red doméstica. | Servicios obligatorios de producción o persistencia central. |
| Torre Windows x64 (servidor doméstico) | API .NET de producción, SQL Server principal, bases complementarias según productos, almacenamiento, contenedores/servicios de documentos, fotos y multimedia. | Inferencia pesada por defecto. |
| Mac mini Apple Silicon | Inferencia LLM, Whisper, procesamiento de audio e imágenes; workers especializados bajo demanda; Xcode y compilación/pruebas iOS. | API principal de HomeLab, frontend de producción, bases de datos de producción ni almacenamiento central. |
| Clientes Windows/iOS | Consumir la API autorizada, interfaz y caché local limitada cuando se defina. | Acceso directo a las bases, secretos de proveedores o ejecución de comandos del servidor. |

La torre es el servidor central y debe poder funcionar bajo demanda para ahorrar energía. Si está apagada, las operaciones que dependan de la API o las bases no estarán disponibles; no prometer disponibilidad continua ni simular resultados. Diagnosticar diferencias entre host apagado, inaccesible, servicio detenido, autenticación fallida y error de procesamiento. Mostrar mensajes comprensibles, conservar borradores solo cuando se apruebe una política offline y evitar pérdida o duplicidad de operaciones.

La estrategia definitiva de encendido remoto, servicio puente Wake-on-LAN, horarios, arranque tras reinicio, recuperación de trabajos y apagado seguro está pendiente de validación. No instalar un coordinador general en el Mac. Cualquier función mínima de encendido en ese equipo requiere aprobación expresa. Nunca apagar mientras existan trabajos activos, reproducciones, transacciones o respaldos en curso. No ejecutar Wake-on-LAN ni cambios de energía reales en pruebas.

## 3. Red y ambientes

- Red doméstica con DHCP y repetidor; los clientes pueden cambiar de segmento o salir de casa. No exigir IP fija local, reconfigurar router ni abrir puertos públicos.
- Tailscale es el acceso privado previsto; usar nombres configurables y comprobar DNS, alcance, permisos y HTTPS. No confundir VPN con autenticación de aplicación.
- API y servicios reales accesibles exclusivamente mediante red privada y controles correspondientes. Bases sin exposición pública. Configurar CORS y firewalls con alcance mínimo.
- Desarrollo debe funcionar desde cualquier equipo autorizado sin acceso a la infraestructura doméstica: servicios simulados, SQL Server de desarrollo aislado y configuraciones por ambiente. Nunca usar una base ficticia o de desarrollo como fallback silencioso de producción.
- Ambientes previstos: Development, Test y Home/Production. Separar datos, secretos, archivos y endpoints. No restaurar datos reales en desarrollo sin autorización y anonimización.
- Usar proveedores y URLs configurables. No codificar IP, rutas absolutas de Windows/macOS, nombres reales ni puertos de despliegue en lógica de negocio.
- Conectividad, compatibilidad de hardware y disponibilidad de servicios se verifican explícitamente antes de declarar una integración operativa.

## 4. Stack aprobado

| Capa | Tecnología |
| --- | --- |
| Backend | ASP.NET Core .NET 10 LTS, C#, REST/OpenAPI |
| Frontend compartido | Angular 22, TypeScript, diseño responsive |
| Escritorio Windows | **Electron** (no Tauri); empaquetado instalable .exe o .msi según configuración validada |
| iOS/iPadOS | Capacitor con Angular; Swift/Xcode para integraciones nativas; firma y distribución por validar |
| Base de datos principal | **SQL Server 2025 Express** para la instalación doméstica (validar edición/licencia); Developer exclusivamente para desarrollo/pruebas |
| ORM | Entity Framework Core 10, proveedor Microsoft SQL Server |
| Bases complementarias | PostgreSQL y SQLite donde los productos integrados lo requieran, separados de la base principal |
| Identidad | ASP.NET Core Identity; mecanismos de sesión/token adecuados a web, Electron e iOS |
| Comunicación en tiempo real | SignalR cuando aporte valor |
| Programación de trabajos | Quartz.NET o ejecución persistente equivalente solo si se aprueba el cambio |
| Workers y agentes | .NET Worker Service; Python para procesamiento científico/IA cuando sea necesario |
| Despliegue | Docker Compose cuando sea compatible; servicios nativos cuando proceda |
| Pruebas | xUnit, pruebas de integración y Playwright |
| CI/CD | GitHub Actions; compilación iOS en macOS con firma configurada explícitamente |

Usar versiones estables compatibles y fijarlas con archivos de dependencias y lockfiles. No elegir previews ni actualizar dependencias mayores sin revisar compatibilidad. Verificar herramientas instaladas antes de generar el scaffold. Angular Material es candidato de UI, no obligación de diseño. No introducir microservicios, Kubernetes, Redis, RabbitMQ u otra dependencia de infraestructura sin justificarla en un ADR.

## 5. Estructura y convenciones

Empezar con un monolito modular y dependencias dirigidas hacia el dominio. La siguiente estructura es una guía inicial; mantenerla simple y ajustar con aprobación si hay una razón técnica documentada.

```text
HomeLabDannSe/
  AGENTS.md
  README.md
  .gitignore
  .env.example
  HomeLab.slnx
  apps/
    web/                  # Angular: interfaz de consumo y administración por permisos
      ios/                # proyecto nativo Capacitor cuando se configure
    desktop/              # Electron: main, preload, packaging; reutiliza Angular
  src/
    HomeLab.Api/
    HomeLab.Domain/
    HomeLab.Application/
    HomeLab.Infrastructure/
    HomeLab.Integrations/
    HomeLab.Worker/
  agents/                 # agentes de equipo; solo cuando se implementen
  workers/
    python/               # procesamiento especializado
  tests/
    HomeLab.UnitTests/
    HomeLab.IntegrationTests/
    e2e/
  deploy/
    tower/
    mac-ai/
    development/
  docs/
    requirements/
    architecture/
    adr/
    setup/
  .github/workflows/
```

- Nombres de código en inglés coherente; interfaz, documentación funcional y mensajes de usuario en español inicial (localización preparada si se necesita). Comentarios solo cuando aporten contexto.
- Backend: async/await, CancellationToken, inyección de dependencias, validación de comandos, DTOs separados de las entidades, errores consistentes (ProblemDetails), paginación, fechas UTC persistidas y conversión a zona del usuario. No exponer stack traces ni entidades sensibles.
- Frontend: componentes standalone, rutas lazy por módulo, servicios tipados, formularios accesibles, estados de carga/error/vacío, diseño adaptable. No lógica de permisos exclusiva del frontend.
- EF Core: migraciones versionadas y revisadas; no autoaplicar migraciones destructivas en producción. Consultas parametrizadas, transacciones, índices y restricciones de integridad. Usar tipo decimal para dinero, código ISO de moneda y reglas de redondeo explícitas.
- Una fuente de verdad por entidad. No duplicar la base de datos interna de servicios externos. No escribir directamente en tablas ajenas; usar APIs soportadas y referencias estables.
- Definir interfaces/adaptadores de proveedores claros con timeout, cancelación, errores, reintentos acotados, idempotencia cuando corresponda y pruebas de contrato. No acoplar UI a llama.cpp, Paperless u otro motor concreto.
- Centralizar configuración y validar opciones al inicio; .env.example contiene únicamente placeholders. No introducir credenciales ni secretos en Angular, Electron, bundles, app iOS o archivos versionados.

## 6. Identidad, privacidad y seguridad

### Usuarios y acceso
- Solo existe un rol explícito: `Administrator` (Administrador). Un usuario autenticado sin ese rol puede usar los módulos habilitados. Un administrador también puede usar todos sus propios servicios de usuario; no se requiere otra cuenta ni otra aplicación.
- Instalación inicial segura para crear administrador; no cuentas por defecto con credenciales conocidas. Registro público deshabilitado inicialmente.
- Invitación/activación, inicio/cierre de sesión, cambio y recuperación de contraseña, verificación de correo, bloqueo/reactivación, revocación de sesiones y recuperación de emergencia definida. Enlaces de un uso, expiración y respuesta genérica para no revelar cuentas; limitar intentos. MFA y biometría se planifican según capacidades verificadas.
- Espacios privados y compartidos: membresía y autorización por recurso y módulo. No mezclar espacios ni memorias. El rol técnico no implica derecho funcional a leer conversaciones/documentos de otros usuarios.
- Comprobar autorización en backend, consultas, archivos, índices RAG, resultados, trabajos, cachés y adaptadores externos. Pruebas negativas explícitas de acceso entre usuarios y espacios. La privacidad frente a un operador con acceso al sistema requiere controles adicionales; no prometer aislamiento absoluto.

### Seguridad técnica
- TLS/HTTPS, protección CSRF cuando se utilicen cookies, CORS restrictivo, rate limiting, validación de uploads (tipo real, tamaño y rutas), sanitización de vistas y límites de ejecución. No ejecutar texto proveniente de documentos, web o LLM como instrucciones privilegiadas.
- Proteger contraseñas mediante Identity y secretos con almacén adecuado; tokens externos por usuario/alcance con cifrado, revocación y expiración. No guardar secretos en logs ni analytics. No pedir permisos de escritura hasta que la capacidad los requiera.
- Electron: contextIsolation activo, sandbox del renderer, nodeIntegration deshabilitado para contenido web, preload mínimo mediante contextBridge, IPC tipado, validación de origen/remitente y allowlist; no cargar páginas remotas no confiables con capacidades del sistema. Evitar desactivar protecciones para solucionar CORS o TLS.
- iOS: permisos específicos de cámara, fotos, archivos, micrófono y calendarios; almacenamiento seguro de tokens con Keychain o mecanismo equivalente. No almacenar datos privados indiscriminadamente offline.
- Tailscale no sustituye autorización. No exponer los motores, puertos administrativos o credenciales al usuario ordinario. Usar controles mínimos de red.
- Acciones destructivas, envío de correo, pagos, borrados externos, despliegue, encendido/apagado, cambios de configuración y permisos requieren autorización expresa del operador/usuario y auditoría.
- No importar información laboral, académica o de otras organizaciones sin permiso específico. No copiar contenido protegido externo; procesar archivos propios/autorizados y respetar licencias de software/modelos.

## 7. Experiencia del producto

- Una única aplicación de usuario para Windows e iOS, con módulos consistentes y navegación simple. Las capacidades nativas pueden variar; informar limitaciones.
- Usuario ordinario: Chat, Documentos, Productividad, Transcripciones, Fotos, Entretenimiento, Música, Creación, Hogar, Finanzas, Automatizaciones. Mostrar solo módulos disponibles/habilitados.
- Administrador: misma experiencia de usuario y acceso adicional a sección Administración. Aquí sí aparecen host lógico, puerto, versión, estado, logs redactados, CPU/RAM/discos, modelos, integraciones, usuarios y trabajos.
- Nunca mostrar al usuario final detalles como puertos, connection strings, procesos internos o excepciones técnicas. Mostrar estado comprensible, progreso real cuando exista, aviso de indisponibilidad y reintento.
- No usar LM Studio como visor embebido del chat. El chat propio conserva conversaciones y llama a un proveedor. Las herramientas externas complejas pueden abrir su cliente oficial sin exponer administración al usuario.
- Contenido de demostración siempre marcado como simulado; nunca indicar que un modelo, servicio, archivo o equipo ha sido procesado o controlado si no ocurrió.
- Modelo visual: navegación coherente, vistas de listado/detalle, formularios, búsqueda, historial y estados accesibles. Definir mockups y criterios de aceptación antes de construir pantallas extensas.

## 8. Catálogo funcional acordado (64 capacidades)

Las siguientes capacidades están seleccionadas. Registrar historias, prioridades y criterios de aceptación en docs/requirements; no ampliarlas automáticamente. Los proyectos indicados son candidatos sujetos a prueba, licencia y soporte.

| Módulo | Capacidades | Estrategia |
| --- | --- | --- |
| IA | Chat personal; historial y búsqueda de conversaciones; asistentes personalizados; consulta de archivos mediante IA; conversaciones por proyectos; memoria personal del asistente | Chat/UI e historial propios; llama.cpp/Ollama/LM Studio u Open WebUI por adaptador. Qwen local como candidato, sin afirmar el rendimiento de Qwen4 35B. RAG con fuentes y aislamiento. |
| Documentos | Carga y almacenamiento; escaneo móvil; OCR; clasificación automática; búsqueda por contenido; consulta inteligente; documentos compartidos | Paperless-ngx y APIs; VisionKit para escaneo iOS. Correcciones del usuario y permisos por documento. |
| Productividad | Notas personales; bases de conocimiento; agenda y calendario; tareas pendientes; recordatorios; proyectos personales | Desarrollo propio de experiencia y organización; RAG y calendarios externos/protocolos existentes. |
| Audio | Grabación; transcribir audio/video; identificación de hablantes; resúmenes; actas; subtítulos | Grabación nativa/web; Whisper, diarización candidata y LLM; editor y exportaciones. Consentimiento para grabaciones; etiquetas de hablantes no equivalen automáticamente a nombres. |
| Fotos | Respaldo desde celular; galería; álbumes privados/compartidos; búsqueda inteligente; duplicados | Immich. Cliente oficial para respaldo móvil al principio; interfaz/API gradual. No reconocimiento facial como requisito inicial. |
| Entretenimiento | Películas/series; reproducción; historial; favoritos; biblioteca musical; videojuegos; acceso remoto a juegos | Jellyfin; Playnite/RetroArch y Sunshine/Moonlight candidatos. Validar codecs, latencia y hardware; reutilizar clientes; solo archivos autorizados. |
| Estudio musical | Separar voces/instrumentos; convertir formatos; normalizar/procesar audio; detectar tonalidad/tempo; repertorios; grabaciones de ensayos | FFmpeg y motores de separación mantenidos (UVR/Demucs o equivalente); análisis con librerías especializadas; repertorios propios. No reconstruir obras protegidas. |
| Contenido | Generar imágenes; editar imágenes; texto a voz; generar documentos; traducir textos/documentos | ComfyUI/Draw Things/Piper u otros adaptadores verificados; plantillas y archivos propios. No prometer fidelidad de formato sin pruebas. |
| Hogar | Control de dispositivos; escenas/rutinas; sensores; notificaciones | Home Assistant; solo dispositivos compatibles y autorizados; acciones seguras. |
| Finanzas | Ingresos/gastos; clasificación; digitalizar facturas; presupuestos personales/compartidos; suscripciones; recordatorios de pagos | Modelo propio simplificado o Firefly III/Actual Budget tras validar. Importación manual/revisada, no conexiones bancarias ni pagos automáticos al inicio. |
| Automatizaciones | Tareas programadas; seguimiento de Internet; monitoreo de precios; resúmenes periódicos; automatización documental; progreso de trabajos | Quartz.NET/colas propias, changedetection.io y n8n opcional según licencia. Sin editor n8n embebido para usuarios inicialmente. |

Capacidades transversales: identidad, recuperación de contraseña, espacios, permisos, administración de usuarios, monitoreo de equipos/servicios/modelos, almacenamiento, disponibilidad/energía, trabajos, auditoría, respaldo/restauración, notificaciones, integraciones, accesibilidad y configuración.

## 9. Integraciones externas

- Google Calendar: Google como fuente principal; consultar primero, escribir solo con autorización; sincronización incremental, eventos recurrentes y zonas horarias; manejar conflictos y evitar duplicados con calendarios de iOS.
- Google Drive: seleccionar archivos/carpetas autorizadas, enlazar/importar a Paperless o RAG y exportar resultados por acción explícita. No importar todo Drive automáticamente, no eliminar archivos externos por defecto.
- GitHub personal: repositorios autorizados; lectura de issues, PR, commits, acciones y documentación; permisos mínimos mediante GitHub App o mecanismo aprobado. No almacenar tokens en clientes; no modificar repositorios externos automáticamente.
- Gmail: la lectura directa es una **fase opcional** posterior. No duplicar un asistente externo que ya funciona. Si se habilita, comenzar con permisos de lectura necesarios y autorización del usuario.
- iOS: cámara/escáner, archivos, compartir desde otras apps, fotos, notas de voz, recordatorios y calendario. Siri/Atajos vía App Intents cuando sea viable. No prometer acceso general a Apple Notes, WhatsApp, Wallet ni otros datos de aplicaciones. HealthKit y contactos son candidatos futuros sensibles, no permisos de inicio.
- Asistente externo de ChatGPT (consolidación financiera): mantenerlo independiente y empezar con un archivo CSV/Excel importado por el usuario. No asumir que el asistente dispone de una API directa, ni que puede publicar en HomeLab automáticamente. No requerir acceso directo a Gmail en el MVP.

### Flujo financiero
El consolidado contiene proveedor, número/referencia de factura, concepto, categoría propuesta, importe/moneda, fecha emisión, vencimiento, fecha y evidencia de pago si existe, estado, referencia de origen, espacio y observaciones. Distinguir factura, obligación, pago, devolución y transferencia. No considerar una factura recibida como pago confirmado. Importar a una bandeja pendiente, validar, detectar duplicados, corregir y aprobar antes de registrar. Conciliar con extractos si el usuario los proporciona; mantener trazabilidad de cambios e identificadores externos. Nunca realizar pagos o modificar cuentas bancarias.

## 10. Orquestación y persistencia

- API central en torre; integra APIs de servicios de torre y motores del Mac. Todos los datos persistentes del producto se guardan en SQL Server/archivos de la torre según diseño, no en el historial de un proveedor LLM. No exigir conectividad del Acer para trabajos de producción.
- Trabajos largos se registran de forma persistente con usuario/espacio autorizado, tipo, estado, entradas, resultados, progreso real, timestamps, cancelación y reintentos. No inventar porcentaje si el motor no lo reporta. Entregar resultados descargables/consultables con autorización.
- Controlar concurrencia según recursos del equipo de procesamiento; en Apple Silicon no cargar varios modelos pesados simultáneamente por defecto. Jobs recuperables/idempotentes ante reinicio; límite de recursos configurable; cola y métricas no deben exponer contenido privado.
- Cuando torre o Mac estén fuera de servicio, mostrar estado comprensible y políticas de reintento; no generar datos ficticios ni enviar búsquedas privadas a un proveedor remoto como fallback sin permiso. No introducir un scheduler general en Mac para compensar torre apagada sin decisión aprobada.
- Respaldar base central, configuraciones y archivos externos mediante procedimientos de cada servicio. Probar restauración y separar destino de respaldo del original. No declarar respaldo exitoso sin verificar.

## 11. Proceso de entrega y orden inicial

### Paso 0 — Bootstrap y documentación
1. Inspeccionar repositorio y herramientas disponibles; no sobrescribir archivos existentes.
2. Crear estructura mínima, README con comandos reproducibles, .gitignore, .env.example sin secretos, ADR de stack/distribución y catálogo de requerimientos con identificadores e historias verificables.
3. Definir OpenAPI, configuración por ambiente, estrategia de persistencia SQL Server y proveedores fake para desarrollo fuera de red.
4. Agregar CI de compilación y pruebas sin datos/secrets reales; verificar que el frontend, API y proyectos se ejecutan localmente. Documentar qué requiere Windows o macOS.

### Fase 1 — MVP de plataforma
- Bootstrap seguro de administrador, invitación, autenticación, recuperación y revocación de sesión.
- Espacios privados/compartidos, permisos por módulo, interfaz responsive y navegación administrativa separada.
- Chat propio con historial, búsqueda, proveedor fake y primer adaptador LLM real validado; no comenzar por modelos grandes.
- Electron: empaquetado inicial Windows. Capacitor: preparar proyecto iOS y probar compilación en Mac cuando esté disponible.
- Registro de servicios y disponibilidad básica; no automatizar control real de equipos hasta confirmar política de energía.

### Fases siguientes (prioridad a confirmar)
- Productividad y Google Calendar; Google Drive y documentos; transcripciones/actas; bandeja de importación financiera; GitHub.
- Resto de módulos por entregas independientes: fotos, entretenimiento, música, contenido, hogar, automatizaciones y extensiones móviles.
- Validar rendimiento y licencias antes de adoptar cada motor. No convertir todas las funcionalidades en dependencias obligatorias del MVP.

## 12. Reglas de trabajo para Codex

1. Leer este archivo, README, documentación y código existente antes de modificar. Respetar instrucciones más específicas de cada carpeta cuando existan.
2. Para cada tarea compleja proponer plan breve, criterios de aceptación y cambios previstos. Si falta información que afecta seguridad, datos, red, hardware o alcance, preguntar antes de actuar.
3. Implementar cambios pequeños y revisables. No incorporar dependencias por conveniencia sin justificación. No refactorizar módulos ajenos ni eliminar archivos de usuario.
4. Verificar estado Git antes de editar. No reescribir historial, publicar paquetes, modificar visibilidad del repo, desplegar, ejecutar operaciones destructivas ni hacer push sin solicitud explícita. No guardar cambios locales de usuario encima ni resetearlos. Crear commits solo si se solicita.
5. Guardar configuración sensible fuera del repo. Usar .gitignore para bin/obj, node_modules, dist, caches, archivos .env reales y outputs sensibles. Conservar lockfiles y migraciones relevantes. No versionar artefactos pesados o bases.
6. No ejecutar integraciones reales con cuentas, infraestructura o dispositivos sin autorización. Usar mocks y fixtures ficticios. Probar explícitamente errores y aislamiento.
7. Ejecutar las pruebas relevantes y compilaciones disponibles. Si no se pudo ejecutar una prueba o no hay infraestructura, explicarlo; no afirmar éxito inexistente. Reportar comandos ejecutados, resultados, archivos modificados, decisiones y pendientes.
8. Actualizar README/ADR/requerimientos si cambia el comportamiento o se añade una decisión aprobada. Dejar instrucciones claras para replicar en Windows y macOS. Priorizar reproducibilidad y mantenibilidad.
9. Definition of Done: funcionalidad acordada, autorización de servidor, validación, estados de error/carga, pruebas y documentación; sin datos ni secretos reales; distinción de demo vs producción; aceptación verificable.
10. No prometer compatibilidad o rendimiento sin pruebas en hardware real. Los requisitos de Apple, proveedores y licencias se revisan en documentación oficial al implementar; no instalar herramientas de terceros en la infraestructura sin permiso.

## 13. Decisiones abiertas (no resolver unilateralmente)

- Disponibilidad de la torre, Wake-on-LAN, estrategia de cache offline y recuperación de contraseña cuando la torre/correo no estén disponibles.
- Configuración real de red, hosts, DNS, certificados, permisos y puertos; no registrar detalles privados en este archivo.
- Proveedores de IA y modelos definitivos, soporte de Qwen4 35B cuantizado, memoria/concurrencia, benchmarks y fallback local.
- Selección de versiones/licencias de motores por módulo y compatibilidad de Windows/Apple Silicon; estrategia de almacenamiento, cuotas y respaldo.
- Diseño visual, historias detalladas, MVP y orden de integración de los 64 requerimientos.
- Distribución iOS, cuenta de desarrollador, firma, notificaciones, uso offline y extensiones nativas.
- Integraciones externas OAuth, scopes y estrategia segura de tokens; formato definitivo de importación financiera.
- Elección de paquete de UI y herramientas de empaquetado Electron; no cambiar Electron por otra tecnología sin autorización.

