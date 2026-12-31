export const modules = [
  { path: 'chat', title: 'Chat con IA', nav: 'Chat', icon: 'chat', description: 'Conversaciones, ideas y proyectos.' },
  { path: 'documentos', title: 'Documentos', nav: 'Documentos', icon: 'folder', description: 'Organiza y comparte tus archivos.' },
  { path: 'productividad', title: 'Agenda', nav: 'Productividad', icon: 'calendar', description: 'Eventos, tareas y planes en común.' },
  { path: 'transcripciones', title: 'Audio y transcripciones', nav: 'Transcripciones', icon: 'audio', description: 'Grabaciones, actas y subtítulos.' },
  { path: 'fotos', title: 'Fotografías', nav: 'Fotos y videos', icon: 'photo', description: 'Viajes, experiencias y momentos favoritos.', image: 'dogs.jpg' },
  { path: 'entretenimiento', title: 'Música y cine', nav: 'Entretenimiento', icon: 'play', description: 'Tu biblioteca de música y películas.', image: 'record.jpg' },
  { path: 'estudio-musical', title: 'Estudio musical', nav: 'Estudio musical', icon: 'music', description: 'Ensayos, repertorios y edición de audio.' },
  { path: 'creacion', title: 'Generación de contenido', nav: 'Creación', icon: 'edit', description: 'Imágenes, documentos y herramientas creativas.' },
  { path: 'hogar', title: 'Hogar inteligente', nav: 'Hogar', icon: 'home', description: 'Escenas y dispositivos del hogar.' },
  { path: 'finanzas', title: 'Finanzas', nav: 'Finanzas', icon: 'finance', description: 'Gastos, metas y proyectos compartidos.' },
  { path: 'automatizaciones', title: 'Automatizaciones', nav: 'Automatizaciones', icon: 'bolt', description: 'Tareas programadas y seguimientos.' },
];

export const dashboardModules = modules.filter(item =>
  ['chat', 'documentos', 'productividad', 'fotos', 'entretenimiento', 'finanzas'].includes(item.path));
