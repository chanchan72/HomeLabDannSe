import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from '../core/auth';
import { modules } from '../features/modules';
import { Brand } from '../shared/brand';
import { Icon } from '../shared/icon';

@Component({
  imports: [Brand, Icon, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="frame">
      <header class="mobile-bar">
        <button type="button" class="icon-button" (click)="menuOpen.set(!menuOpen())" aria-controls="navigation"
          [attr.aria-expanded]="menuOpen()" aria-label="Menú principal"><hl-icon name="menu"/></button>
        <a routerLink="/" (click)="menuOpen.set(false)">HomeLab <b>DannSe</b></a>
      </header>
      <aside id="navigation" class="sidebar" [class.open]="menuOpen()">
        <a class="side-brand" routerLink="/" aria-label="HomeLab DannSe, inicio" (click)="menuOpen.set(false)">
          <hl-brand class="inverse" />
        </a>
        <nav aria-label="Navegación principal">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}" ariaCurrentWhenActive="page" (click)="menuOpen.set(false)">
            <hl-icon name="home"/> Inicio
          </a>
          <a routerLink="/mi-espacio" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="menuOpen.set(false)">
            <hl-icon name="lock"/> Mi espacio
          </a>
          @for (item of modules; track item.path) {
            <a [routerLink]="['/', item.path]" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="menuOpen.set(false)">
              <hl-icon [name]="item.icon"/> {{item.nav}}
            </a>
          }
          @if (auth.user()?.isAdministrator) {
            <a class="admin-link" routerLink="/administracion" routerLinkActive="active" ariaCurrentWhenActive="page" (click)="menuOpen.set(false)">
              <hl-icon name="shield"/> Administración
            </a>
          }
        </nav>
      </aside>
      <main id="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    :host{display:block;padding:clamp(.6rem,2.2vw,2rem);min-height:100dvh;background:radial-gradient(ellipse at 25% 0,#e0e7dd,var(--canvas))}
    .frame{display:grid;grid-template-columns:13rem minmax(0,1fr);grid-template-areas:"navigation content";max-width:95rem;min-height:calc(100dvh - clamp(1.2rem,4.4vw,4rem));margin:auto;border-radius:var(--radius-lg);background:var(--ivory);box-shadow:var(--shadow)}
    .sidebar{grid-area:navigation;background:linear-gradient(160deg,#3d2742,var(--aubergine));color:var(--ivory);padding:1.45rem .85rem;border-radius:var(--radius-lg) 0 0 var(--radius-lg)}
    .side-brand{display:grid;justify-content:center;text-decoration:none;margin:0 .45rem .9rem;padding-bottom:1.2rem;border-bottom:1px solid #e6dae065}
    nav{display:grid;gap:.17rem}
    nav a{display:flex;align-items:center;gap:.68rem;padding:.62rem .65rem;border-radius:var(--radius-sm);color:inherit;font-size:.9rem;font-weight:550;text-decoration:none;line-height:1.2}
    nav a:hover,nav a.active{background:#735b78}
    nav .admin-link{margin-top:.6rem;border-top:1px solid #e6dae065}
    main{grid-area:content;min-width:0}
    .mobile-bar{grid-area:header;display:none}
    @media(max-width:800px){
      .frame{grid-template-columns:minmax(0,1fr);grid-template-areas:"header" "navigation" "content"}
      .mobile-bar{display:flex;align-items:center;gap:.65rem;padding:.65rem 1rem;background:var(--aubergine);color:var(--ivory);border-radius:var(--radius-lg) var(--radius-lg) 0 0}
      .mobile-bar a{font:800 1.16rem var(--font-title);text-decoration:none;color:inherit}
      .mobile-bar b{color:#dfcce3}
      .sidebar{display:none;border-radius:0}
      .sidebar.open{display:block}
      .side-brand{display:none}
      nav{grid-template-columns:repeat(2,minmax(0,1fr))}
      nav .admin-link{margin-top:0;border:0}
    }
    @media(max-width:350px){nav{grid-template-columns:1fr}}
  `],
})
export class HomeLayout {
  readonly auth = inject(Auth);
  readonly modules = modules;
  readonly menuOpen = signal(false);
}
