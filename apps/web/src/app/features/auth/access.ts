import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Auth, requestError } from '../../core/auth';
import { AccessLayout } from '../../layouts/access-layout';
import { Icon } from '../../shared/icon';

@Component({
  imports: [AccessLayout, Icon, ReactiveFormsModule, RouterLink],
  template: `
    <hl-access-layout>
      <h1 class="visually-hidden">Iniciar sesión</h1>
      @if (notice) { <p class="notice" role="status">{{ notice }}</p> }
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label for="identifier">Usuario o correo electrónico</label>
        <div class="input-wrap">
          <hl-icon name="mail" />
          <input id="identifier" formControlName="identifier" placeholder="Tu usuario o correo" autocomplete="username" maxlength="256" required>
        </div>
        @if (submitted() && form.controls.identifier.invalid) { <p class="field-error">Ingresa tu usuario o correo.</p> }
        <label for="password">Contraseña</label>
        <div class="input-wrap">
          <hl-icon name="lock" />
          <input id="password" formControlName="password" [type]="visible() ? 'text' : 'password'" placeholder="Tu contraseña" autocomplete="current-password" maxlength="128" required>
          <button class="icon-button" type="button" (click)="visible.set(!visible())" [attr.aria-label]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'" [attr.aria-pressed]="visible()">
            <hl-icon [name]="visible() ? 'eye' : 'eye-off'" />
          </button>
        </div>
        @if (submitted() && form.controls.password.invalid) { <p class="field-error">Ingresa tu contraseña.</p> }
        <a class="form-link" routerLink="/recuperar">¿Olvidaste tu contraseña?</a>
        @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
        <button class="primary full" type="submit" [disabled]="loading()">
          @if (loading()) { <span class="spinner" aria-hidden="true"></span> Verificando… } @else { Iniciar sesión }
        </button>
      </form>
    </hl-access-layout>
  `,
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;
  readonly form = inject(FormBuilder).nonNullable.group({
    identifier: ['', Validators.required],
    password: ['', Validators.required],
  });
  readonly submitted = signal(false);
  readonly visible = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notice = this.query.has('sesion') ? 'Tu sesión terminó. Vuelve a iniciar sesión.'
    : this.query.has('servicio') ? 'El servicio de autenticación no está disponible.'
    : this.query.has('actualizada') ? 'Contraseña actualizada. Ya puedes iniciar sesión.' : '';

  submit() {
    this.submitted.set(true);
    this.error.set('');
    const { identifier, password } = this.form.getRawValue();
    if (!identifier.trim() || this.form.invalid || this.loading()) {
      if (!identifier.trim()) this.form.controls.identifier.setErrors({ required: true });
      return;
    }
    this.loading.set(true);
    this.auth.login(identifier, password).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => void this.router.navigate(['/']),
      error: error => this.error.set(requestError(error, 'No se pudo iniciar sesión.')),
    });
  }
}

@Component({
  imports: [AccessLayout, ReactiveFormsModule, RouterLink],
  template: `
    <hl-access-layout>
      <h1>{{ resetMode ? 'Elige una nueva contraseña' : 'Recuperar contraseña' }}</h1>
      @if (sent()) {
        <p class="notice" role="status">Si tu cuenta tiene un correo habilitado, recibirás un enlace para recuperar el acceso.</p>
      } @else if (resetMode && (!id || !token)) {
        <p role="alert">Este enlace no es válido. Solicita otro enlace de recuperación.</p>
        <a class="form-link" routerLink="/recuperar">Solicitar enlace</a>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()">
          @if (resetMode) {
            <label for="new-password">Nueva contraseña</label>
            <input id="new-password" formControlName="value" type="password" autocomplete="new-password" maxlength="128" required aria-describedby="password-rules">
            <p class="hint" id="password-rules">Usa al menos 12 caracteres, con letras mayúsculas y minúsculas, números y símbolos.</p>
          } @else {
            <label for="recovery-identifier">Usuario o correo electrónico</label>
            <input id="recovery-identifier" formControlName="value" autocomplete="username" maxlength="256" required>
          }
          @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
          <button class="primary full" type="submit" [disabled]="loading()">{{ loading() ? 'Procesando…' : resetMode ? 'Guardar contraseña' : 'Solicitar enlace' }}</button>
        </form>
      }
      <a class="form-link" routerLink="/ingresar">Volver al inicio de sesión</a>
    </hl-access-layout>
  `,
})
export class Recovery {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute).snapshot;
  private readonly formBuilder = inject(FormBuilder);
  private readonly params = new URLSearchParams(this.route.fragment ?? '');
  readonly resetMode = this.route.data['reset'] === true;
  readonly id = this.params.get('id');
  readonly token = this.params.get('token');
  readonly form = this.formBuilder.nonNullable.group({ value: ['', Validators.required] });
  readonly sent = signal(false);
  readonly error = signal('');
  readonly loading = signal(false);

  submit() {
    const value = this.form.getRawValue().value;
    if (this.loading()) return;
    if ((this.resetMode && value.length < 12) || !value.trim()) {
      this.error.set(this.resetMode ? 'Ingresa una contraseña de al menos 12 caracteres.' : 'Ingresa tu usuario o correo.');
      return;
    }
    const request = this.resetMode && this.id && this.token
      ? this.auth.reset(this.id, this.token, value)
      : this.auth.forgot(value);
    this.loading.set(true);
    this.error.set('');
    request.pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => {
        if (this.resetMode) void this.router.navigate(['/ingresar'], { queryParams: { actualizada: 'si' } });
        else this.sent.set(true);
      },
      error: error => this.error.set(requestError(error, 'No se pudo completar la solicitud.')),
    });
  }
}
