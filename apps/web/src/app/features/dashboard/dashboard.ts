import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Icon } from '../../shared/icon';
import { ProfileMenu } from '../account/profile-menu';
import { dashboardModules } from '../modules';

const exampleEvents = {
  personal: [
    { day: 'VIE', date: '31', title: 'Salida a la montaña', hour: '7:00 a. m.' },
    { day: 'SÁB', date: '1', title: 'Sesión de estudio musical', hour: '4:00 p. m.' },
    { day: 'DOM', date: '2', title: 'Noche de película', hour: '8:00 p. m.' },
  ],
  shared: [
    { day: 'SÁB', date: '1', title: 'Almuerzo en casa', hour: '12:30 p. m.' },
    { day: 'DOM', date: '2', title: 'Noche de película', hour: '8:00 p. m.' },
  ],
};

@Component({
  imports: [Icon, ProfileMenu, RouterLink],
  template: `
    <header class="hero">
      <div class="hero-title">
        <h1>Hola, {{ auth.user()?.displayName }} <hl-icon name="heart"/></h1>
        <div class="spaces" role="group" aria-label="Espacio de trabajo">
          <button type="button" [attr.aria-pressed]="space() === 'personal'" (click)="space.set('personal')"><hl-icon name="lock"/> Mi espacio</button>
          <button type="button" [attr.aria-pressed]="space() === 'shared'" (click)="space.set('shared')"><hl-icon name="users"/> Compartido</button>
        </div>
      </div>
      <hl-profile-menu class="profile-menu" />
    </header>
    <div class="dashboard-content">
      <section class="cards" aria-label="Accesos rápidos">
        @for (item of cards; track item.path) {
          <a class="module-card" [class.photo-card]="item.image" [routerLink]="['/', item.path]">
            @if (item.image) { <img [src]="'assets/' + item.image" alt="" width="360" height="160"> }
            <div class="card-body">
              <hl-icon class="card-icon" [name]="item.icon" />
              <h2>{{ item.title }}</h2>
              <p>{{ item.description }}</p>
              <span class="card-arrow"><hl-icon name="arrow"/></span>
            </div>
          </a>
        }
      </section>
      <section class="events" aria-labelledby="events-title">
        <h2 id="events-title"><hl-icon name="calendar"/> Próximos eventos</h2>
        <p class="hint">Eventos de ejemplo</p>
        <ul>
          @for (event of events[space()]; track event.title) {
            <li>
              <span class="date" aria-label="{{ event.day }} {{ event.date }}"><small>{{ event.day }}</small>{{ event.date }}</span>
              <span><strong>{{ event.title }}</strong><span class="hour">{{ event.hour }}</span></span>
            </li>
          }
        </ul>
        <a class="secondary" routerLink="/productividad">Ver agenda <hl-icon name="arrow"/></a>
      </section>
    </div>
  `,
  styleUrl: './dashboard.css',
})
export class Dashboard {
  readonly auth = inject(Auth);
  readonly space = signal<'personal' | 'shared'>('personal');
  readonly events = exampleEvents;
  readonly cards = dashboardModules;
}
