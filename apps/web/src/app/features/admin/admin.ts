import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth, requestError } from '../../core/auth';

interface AdminUser {
  id: string;
  displayName: string;
  userName: string;
  isActive: boolean;
}

@Component({
  imports: [RouterLink],
  template: `
    <section class="subpage">
      <a class="back-link" routerLink="/">← Inicio</a>
      <h1>Administración</h1>
      <section class="panel" aria-labelledby="users">
        <h2 id="users">Usuarios</h2>
        @if (loading()) { <p role="status">Consultando usuarios…</p> }
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        @if (notice()) { <p class="notice" role="status">{{ notice() }}</p> }
        @if (!loading() && !error() && !users().length) { <p>No hay usuarios.</p> }
        <ul>
          @for (user of users(); track user.id) {
            <li>
              <div><strong>{{ user.displayName }}</strong><br><span class="hint">{{ user.userName }} · {{ user.isActive ? 'Activa' : 'Inactiva' }}</span></div>
              @if (user.id !== selfId) {
                @if (confirming() === user.id) {
                  <div class="confirm">
                    <span>¿Desactivar esta cuenta?</span>
                    <button class="secondary" type="button" (click)="confirming.set('')">Cancelar</button>
                    <button class="primary" type="button" (click)="update(user, false)" [disabled]="!!busy()">Desactivar</button>
                  </div>
                } @else {
                  <button class="secondary" type="button" (click)="select(user)" [disabled]="!!busy()"
                    [attr.aria-label]="(user.isActive ? 'Desactivar a ' : 'Activar a ') + user.displayName">
                    {{ user.isActive ? 'Desactivar' : 'Activar' }}
                  </button>
                }
              }
            </li>
          }
        </ul>
      </section>
    </section>
  `,
  styles: [`ul{list-style:none;margin:0;padding:0}li{display:flex;justify-content:space-between;align-items:center;gap:.8rem;flex-wrap:wrap;padding:.75rem 0;border-top:1px solid var(--line)} .confirm{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}`],
})
export class Admin {
  private readonly http = inject(HttpClient);
  readonly selfId = inject(Auth).user()?.id;
  readonly users = signal<AdminUser[]>([]);
  readonly loading = signal(true);
  readonly busy = signal('');
  readonly confirming = signal('');
  readonly error = signal('');
  readonly notice = signal('');

  constructor() {
    this.http.get<AdminUser[]>('/api/admin/users').pipe(finalize(() => this.loading.set(false))).subscribe({
      next: users => this.users.set(users),
      error: error => this.error.set(requestError(error, 'No se pudo consultar la lista de usuarios.')),
    });
  }

  select(user: AdminUser) {
    if (user.isActive) this.confirming.set(user.id);
    else this.update(user, true);
  }

  update(user: AdminUser, isActive: boolean) {
    this.busy.set(user.id);
    this.error.set('');
    this.notice.set('');
    this.http.patch<void>('/api/admin/users/' + encodeURIComponent(user.id) + '/status', { isActive })
      .pipe(finalize(() => this.busy.set(''))).subscribe({
        next: () => {
          this.confirming.set('');
          this.users.update(items => items.map(item => item.id === user.id ? { ...item, isActive } : item));
          this.notice.set(isActive ? 'Cuenta activada.' : 'Cuenta desactivada.');
        },
        error: error => this.error.set(requestError(error, 'No se pudo actualizar la cuenta.')),
      });
  }
}
