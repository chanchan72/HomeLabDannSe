import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth, requestError } from '../../core/auth';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'hl-profile-menu',
  imports: [Icon, RouterLink],
  template: `
    <details>
      <summary aria-label="Opciones de perfil"><span class="avatar">{{ initial }}</span><hl-icon name="chevron"/></summary>
      <div class="profile-panel">
        <p>{{ auth.user()?.displayName }}</p>
        <a routerLink="/configuracion"><hl-icon name="user"/> Configuración personal</a>
        <button type="button" (click)="logout()" [disabled]="loggingOut()">
          <hl-icon name="logout"/> {{ loggingOut() ? 'Cerrando sesión…' : 'Cerrar sesión' }}
        </button>
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
      </div>
    </details>
  `,
  styleUrl: './profile-menu.css',
})
export class ProfileMenu {
  readonly auth = inject(Auth);
  private readonly router = inject(Router);
  readonly loggingOut = signal(false);
  readonly error = signal('');

  get initial() {
    return this.auth.user()?.displayName.trim().charAt(0).toLocaleUpperCase('es') ?? '';
  }

  logout() {
    this.error.set('');
    this.loggingOut.set(true);
    this.auth.logout().pipe(finalize(() => this.loggingOut.set(false))).subscribe({
      next: () => void this.router.navigate(['/ingresar']),
      error: error => this.error.set(requestError(error, 'No se pudo cerrar la sesión.')),
    });
  }
}
