import { Routes } from '@angular/router';
import { adminGuard, sessionGuard } from './core/auth';
import { modules } from './features/modules';

export const routes: Routes = [
  { path: 'ingresar', title: 'Iniciar sesión · HomeLab DannSe', loadComponent: () => import('./features/auth/access').then(m => m.Login) },
  { path: 'recuperar', title: 'Recuperar contraseña · HomeLab DannSe', loadComponent: () => import('./features/auth/access').then(m => m.Recovery) },
  { path: 'restablecer', title: 'Restablecer contraseña · HomeLab DannSe', data: { reset: true }, loadComponent: () => import('./features/auth/access').then(m => m.Recovery) },
  {
    path: '',
    canActivate: [sessionGuard],
    canActivateChild: [sessionGuard],
    loadComponent: () => import('./layouts/home-layout').then(m => m.HomeLayout),
    children: [
      { path: '', pathMatch: 'full', title: 'Inicio · HomeLab DannSe', loadComponent: () => import('./features/welcome/welcome').then(m => m.Welcome) },
      { path: 'mi-espacio', title: 'Mi espacio · HomeLab DannSe', loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard) },
      { path: 'documentos', title: 'Documentos · HomeLab DannSe', loadComponent: () => import('./features/documents/documents').then(m => m.Documents) },
      { path: 'configuracion', title: 'Configuración · HomeLab DannSe', loadComponent: () => import('./features/account/settings').then(m => m.Settings) },
      { path: 'administracion', title: 'Administración · HomeLab DannSe', canActivate: [adminGuard], loadComponent: () => import('./features/admin/admin').then(m => m.Admin) },
      ...modules.filter(module => module.path !== 'documentos').map(module => ({
        path: module.path,
        title: module.nav + ' · HomeLab DannSe',
        data: { module },
        loadComponent: () => import('./features/pending').then(m => m.Pending),
      })),
    ],
  },
  { path: '**', redirectTo: '' },
];
