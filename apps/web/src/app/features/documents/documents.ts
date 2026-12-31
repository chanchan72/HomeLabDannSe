import { Location } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { requestError } from '../../core/auth';
import { Icon } from '../../shared/icon';

interface Connection { mode: 'google' | 'demo' | 'unconfigured'; connected: boolean; }
interface Folder { id: string; name: string; }
interface DriveItem extends Folder { isFolder: boolean; webViewLink: string | null; }
interface DrivePage { files: DriveItem[]; nextPageToken: string | null; }

const api = '/api/documents/drive';
const root: Folder = { id: 'root', name: 'Mi unidad' };

@Component({
  imports: [Icon],
  template: `
    <section class="subpage documents" aria-labelledby="documents-title">
      <header class="heading">
        <div>
          <h1 id="documents-title">Documentos</h1>
          <p>Consulta los archivos de tu Google Drive.</p>
        </div>
        @if (connection()?.mode === 'google' && connection()?.connected) {
          <button class="secondary" type="button" [disabled]="busy()" (click)="disconnect()">Desconectar</button>
        }
      </header>
      @if (error()) { <p class="field-error" role="alert">{{ error() }}</p> }
      @if (busy()) { <p class="hint" role="status">Consultando Documentos…</p> }
      @if (connection(); as current) {
        @if (current.mode === 'unconfigured') {
          <p class="notice">La conexión con Google Drive aún no está configurada.</p>
        } @else if (!current.connected) {
          <section class="panel">
            <h2>Conecta Google Drive</h2>
            <p>Google te pedirá permiso para consultar los nombres y las carpetas de Mi unidad.</p>
            <button class="primary" type="button" [disabled]="busy()" (click)="connect()">Conectar Google Drive</button>
          </section>
        } @else {
          @if (current.mode === 'demo') { <p class="notice">Demostración con archivos ficticios.</p> }
          <section class="panel" aria-label="Archivos de Mi unidad">
            <nav aria-label="Carpeta actual">
              @for (folder of folders(); track folder.id; let last = $last, index = $index) {
                @if (last) { <strong aria-current="location">{{ folder.name }}</strong> }
                @else {
                  <button class="breadcrumb" type="button" [disabled]="busy()" (click)="goTo(index)">{{ folder.name }}</button>
                  <span aria-hidden="true">/</span>
                }
              }
            </nav>
            <form (submit)="$event.preventDefault(); find(search.value)">
              <label for="search-documents">Buscar por el inicio del nombre</label>
              <div class="search">
                <input id="search-documents" #search [value]="filter()" maxlength="120" autocomplete="off">
                <button class="secondary" type="submit" [disabled]="busy()">Buscar</button>
                @if (filter()) {
                  <button class="secondary" type="button" [disabled]="busy()" (click)="find('')">Limpiar</button>
                }
              </div>
            </form>
            @if (!busy() && !error() && !files().length && !nextPage()) {
              <p>{{ filter() ? 'No hay coincidencias en esta carpeta.' : 'Esta carpeta está vacía.' }}</p>
            }
            <ul>
              @for (file of files(); track file.id) {
                <li>
                  <hl-icon [name]="file.isFolder ? 'folder' : 'edit'"/>
                  <span>{{ file.name }}</span>
                  @if (file.isFolder) {
                    <button class="secondary" type="button" [disabled]="busy()" (click)="openFolder(file)"
                      [attr.aria-label]="'Abrir carpeta ' + file.name">Abrir carpeta</button>
                  } @else if (file.webViewLink) {
                    <a class="secondary" [href]="file.webViewLink" target="_blank" rel="noopener noreferrer"
                      [attr.aria-label]="'Abrir ' + file.name + ' en Google'">Abrir en Google</a>
                  }
                </li>
              }
            </ul>
            @if (nextPage()) {
              <button class="secondary" type="button" [disabled]="busy()" (click)="list(nextPage())">Cargar más</button>
            }
          </section>
        }
      }
      @if (error() && connection()?.connected && !busy()) {
        <button class="secondary retry" type="button" (click)="list()">Reintentar listado</button>
      } @else if (error() && !connection() && !busy()) {
        <button class="secondary retry" type="button" (click)="loadStatus()">Reintentar</button>
      }
    </section>
  `,
  styles: [`
    .heading, nav, .search { display:flex; align-items:center; flex-wrap:wrap; gap:.6rem; }
    .heading { justify-content:space-between; margin-bottom:1.2rem; }
    .heading h1 { margin-bottom:.3rem; }
    .heading p { margin:0; color:var(--muted); }
    .breadcrumb { padding:.15rem .25rem; border:0; background:none; color:var(--plum); text-decoration:underline; }
    .panel { padding:clamp(.8rem,3vw,1.5rem); }
    form { padding:.65rem 0 1rem; }
    .search input { flex:1 1 12rem; }
    ul { margin:0; padding:0; list-style:none; }
    li { display:flex; align-items:center; gap:.65rem; padding:.65rem 0; border-top:1px solid var(--line); }
    li span { flex:1; min-width:0; overflow-wrap:anywhere; }
    li hl-icon { color:var(--forest); }
    li .secondary { padding:.35rem .5rem; font-size:.82rem; }
    .retry { margin-top:.65rem; }
  `],
})
export class Documents {
  private readonly http = inject(HttpClient);
  private readonly destroy = inject(DestroyRef);
  readonly connection = signal<Connection | null>(null);
  readonly files = signal<DriveItem[]>([]);
  readonly folders = signal<Folder[]>([root]);
  readonly filter = signal('');
  readonly nextPage = signal<string | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');

  constructor() {
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const code = query.get('code');
    const state = query.get('state');
    const cancelled = query.has('error');
    if (code || state || cancelled)
      inject(Location).replaceState('/documentos');

    if (code && state && !cancelled) {
      this.busy.set(true);
      this.http.post<void>(api + '/complete', { code, state }).pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: () => this.loadStatus(),
        error: error => this.loadStatus(requestError(error, 'No se pudo conectar Google Drive.')),
      });
    } else {
      this.loadStatus(cancelled ? 'Google Drive no se conectó. Puedes intentarlo de nuevo.' : '');
    }
  }

  loadStatus(message = '') {
    this.busy.set(true);
    this.error.set(message);
    this.http.get<Connection>(api + '/status').pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: status => {
        this.connection.set(status);
        if (status.connected) this.list(null, message);
        else this.busy.set(false);
      },
      error: error => this.fail(error),
    });
  }

  connect() {
    this.busy.set(true);
    this.error.set('');
    this.http.post<{ url: string }>(api + '/authorize', null).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: response => window.location.assign(response.url),
      error: error => this.fail(error),
    });
  }

  disconnect() {
    this.busy.set(true);
    this.error.set('');
    this.http.delete<void>(api + '/connection').pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: () => {
        this.files.set([]);
        this.folders.set([root]);
        this.filter.set('');
        this.nextPage.set(null);
        this.connection.set({ mode: 'google', connected: false });
        this.busy.set(false);
      },
      error: error => this.fail(error),
    });
  }

  openFolder(folder: Folder) {
    this.folders.update(items => [...items, folder]);
    this.find('');
  }

  goTo(index: number) {
    this.folders.update(items => items.slice(0, index + 1));
    this.find('');
  }

  find(search: string) {
    this.filter.set(search.trim());
    this.list();
  }

  list(page: string | null = null, message = '') {
    this.busy.set(true);
    this.error.set(message);
    const folder = this.folders().at(-1) ?? root;
    let params = new HttpParams().set('folder', folder.id).set('search', this.filter());
    if (page) params = params.set('page', page);
    else {
      this.files.set([]);
      this.nextPage.set(null);
    }
    this.http.get<DrivePage>(api + '/files', { params })
      .pipe(takeUntilDestroyed(this.destroy), finalize(() => this.busy.set(false))).subscribe({
        next: result => {
          this.files.update(current => {
            const seen = new Set(current.map(file => file.id));
            return [...current, ...result.files.filter(file => !seen.has(file.id))];
          });
          this.nextPage.set(result.nextPageToken);
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 409) {
            this.files.set([]);
            this.folders.set([root]);
            this.filter.set('');
            this.nextPage.set(null);
            this.connection.set({ mode: 'google', connected: false });
          }
          this.fail(error);
        },
      });
  }

  private fail(error: HttpErrorResponse) {
    this.error.set(requestError(error, 'No se pudo consultar Google Drive. Intenta de nuevo.'));
    this.busy.set(false);
  }
}
