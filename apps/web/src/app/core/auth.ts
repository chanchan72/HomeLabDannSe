import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, defer, finalize, firstValueFrom, from, map, Observable, of, shareReplay, switchMap, tap, throwError } from 'rxjs';

export interface UserProfile {
  id: string;
  userName: string;
  displayName: string;
  isAdministrator: boolean;
  needsPasswordChange: boolean;
}

interface Session {
  accessToken: string;
  expiresAt: string;
  user: UserProfile;
}

const authApi = '/api/auth';
const clientHeaders = { 'X-HomeLab-Client': 'web' };

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(null);
  private refreshRequest?: Observable<Session | null>;
  readonly user = computed(() => this.session()?.user ?? null);

  login(identifier: string, password: string) {
    return this.cookieRequest(this.http.post<Session>(authApi + '/login', { identifier, password }, { headers: clientHeaders }))
      .pipe(tap(session => this.session.set(session)));
  }

  logout() {
    return this.cookieRequest(this.http.post<void>(authApi + '/logout', null, { headers: clientHeaders }))
      .pipe(tap(() => this.clear()));
  }

  forgot(identifier: string) {
    return this.http.post<void>(authApi + '/forgot-password', { identifier }, { headers: clientHeaders });
  }

  reset(userId: string, token: string, password: string) {
    return this.http.post<void>(authApi + '/reset-password', { userId, token, password }, { headers: clientHeaders })
      .pipe(tap(() => this.clear()));
  }

  changePassword(currentPassword: string, password: string) {
    return this.http.post<void>(authApi + '/change-password', { currentPassword, password })
      .pipe(tap(() => this.clear()));
  }

  profile() {
    return this.http.get<UserProfile>(authApi + '/me');
  }

  clear() {
    this.session.set(null);
  }

  accessToken() {
    const session = this.session();
    if (session && Date.parse(session.expiresAt) - Date.now() > 15_000)
      return of(session.accessToken);
    return this.refresh().pipe(map(current => current?.accessToken ?? null));
  }

  refresh() {
    this.refreshRequest ??= this.cookieRequest(this.http.post<Session>(authApi + '/refresh', null, { headers: clientHeaders })).pipe(
      catchError((error: HttpErrorResponse) => error.status === 401 ? of(null) : throwError(() => error)),
      tap(session => this.session.set(session)),
      finalize(() => { this.refreshRequest = undefined; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshRequest;
  }

  private cookieRequest<T>(request: Observable<T>): Observable<T> {
    return defer(() => navigator.locks
      ? from(navigator.locks.request('homelab-session', () => firstValueFrom(request)))
      : request);
  }
}

export const sessionGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return auth.accessToken().pipe(
    map(token => token ? true : router.createUrlTree(['/ingresar'])),
    catchError(() => of(router.createUrlTree(['/ingresar'], { queryParams: { servicio: 'no-disponible' } }))),
  );
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return auth.accessToken().pipe(
    map(token => token && auth.user()?.isAdministrator ? true : router.createUrlTree([token ? '/' : '/ingresar'])),
    catchError(() => of(router.createUrlTree(['/ingresar']))),
  );
};

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const protectedRequest = request.url === authApi + '/me' ||
    request.url === authApi + '/change-password' || request.url.startsWith('/api/admin/') ||
    request.url.startsWith('/api/documents/');
  if (!protectedRequest)
    return next(request);

  const auth = inject(Auth);
  const router = inject(Router);
  const authorize = (accessToken: string) =>
    next(request.clone({ setHeaders: { Authorization: 'Bearer ' + accessToken } }));
  const endSession = () => {
    auth.clear();
    void router.navigate(['/ingresar'], { queryParams: { sesion: 'expirada' } });
    return throwError(() => new HttpErrorResponse({ status: 401 }));
  };

  return auth.accessToken().pipe(switchMap(token => {
    if (!token) return endSession();
    return authorize(token).pipe(catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) return throwError(() => error);
      return auth.refresh().pipe(switchMap(session => session ? authorize(session.accessToken) : endSession()));
    }));
  }));
};

export function requestError(error: HttpErrorResponse, fallback: string): string {
  if (error.status === 0 || error.status >= 500) return 'El servicio no está disponible. Inténtalo de nuevo.';
  if (error.status === 429) return 'Hay demasiados intentos. Espera un momento y vuelve a intentarlo.';
  return error.error?.detail ?? fallback;
}
