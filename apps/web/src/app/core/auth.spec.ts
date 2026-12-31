import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { describe, afterEach, beforeEach, expect, it } from 'vitest';
import { adminGuard, Auth, sessionGuard } from './auth';

describe('Acceso a rutas', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  function runGuard(guard: typeof sessionGuard) {
    return TestBed.runInInjectionContext(() =>
      firstValueFrom(guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot) as Observable<unknown>));
  }

  it('redirige a inicio de sesión cuando la cookie no permite renovar', async () => {
    const result = runGuard(sessionGuard);
    const request = http.expectOne('/api/auth/refresh');
    expect(request.request.headers.get('X-HomeLab-Client')).toBe('web');
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(await result).toEqual(TestBed.inject(Router).parseUrl('/ingresar'));
  });

  it('comparte la renovación y bloquea la administración para usuarios estándar', async () => {
    const session = runGuard(sessionGuard);
    const admin = runGuard(adminGuard);
    http.expectOne('/api/auth/refresh').flush({
      accessToken: 'example',
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      user: { id: 'ficticio', displayName: 'Prueba', isAdministrator: false },
    });
    expect(await session).toBe(true);
    expect(await admin).toEqual(TestBed.inject(Router).parseUrl('/'));
    expect(TestBed.inject(Auth).user()?.displayName).toBe('Prueba');
  });
});
