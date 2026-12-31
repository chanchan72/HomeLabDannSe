import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth, requestError, UserProfile } from '../../core/auth';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="subpage">
      <a class="back-link" routerLink="/">← Inicio</a>
      <h1>Configuración personal</h1>
      @if (profile(); as user) {
        <p>{{ user.displayName }} <span class="hint">· {{ user.userName }}</span></p>
        @if (user.needsPasswordChange) { <p class="notice">Tu contraseña es temporal. Puedes cambiarla aquí.</p> }
      } @else if (!profileError()) { <p role="status">Consultando tu perfil…</p> }
      @if (profileError()) { <p class="field-error" role="alert">{{ profileError() }}</p> }
      <form class="panel narrow" [formGroup]="form" (ngSubmit)="submit()">
        <h2>Cambiar contraseña</h2>
        <label for="current-password">Contraseña actual</label>
        <input id="current-password" type="password" formControlName="currentPassword" maxlength="128" autocomplete="current-password" required>
        <label for="next-password">Nueva contraseña</label>
        <input id="next-password" type="password" formControlName="password" maxlength="128" autocomplete="new-password" required aria-describedby="rules">
        <p id="rules" class="hint">Usa al menos 12 caracteres, con letras mayúsculas y minúsculas, números y símbolos.</p>
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <button type="submit" class="primary" [disabled]="loading()">{{ loading() ? 'Guardando…' : 'Guardar contraseña' }}</button>
      </form>
    </section>
  `,
})
export class Settings {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  readonly profile = signal<UserProfile | null>(null);
  readonly profileError = signal('');
  readonly error = signal('');
  readonly loading = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    currentPassword: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(12)]],
  });

  constructor() {
    this.auth.profile().subscribe({
      next: user => this.profile.set(user),
      error: error => this.profileError.set(requestError(error, 'No se pudo consultar tu cuenta.')),
    });
  }

  submit() {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.error.set('Ingresa tu contraseña actual y una nueva de al menos 12 caracteres.');
      return;
    }
    this.error.set('');
    this.loading.set(true);
    const { currentPassword, password } = this.form.getRawValue();
    this.auth.changePassword(currentPassword, password).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => void this.router.navigate(['/ingresar'], { queryParams: { actualizada: 'si' } }),
      error: error => this.error.set(requestError(error, 'No se pudo cambiar la contraseña.')),
    });
  }
}
