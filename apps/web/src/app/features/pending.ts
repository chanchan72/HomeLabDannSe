import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';

@Component({
  imports: [Icon, RouterLink],
  template: `
    <section class="subpage">
      <a class="back-link" routerLink="/">← Inicio</a>
      <div class="panel narrow">
        <hl-icon [name]="module['icon']" class="feature-icon"/>
        <h1>{{ module['title'] }}</h1>
        <p>{{ module['description'] }}</p>
        <p class="notice">Este módulo está pendiente de implementación.</p>
      </div>
    </section>
  `,
  styles: [`.feature-icon{font-size:2.2rem;color:var(--forest)}`],
})
export class Pending {
  readonly module = inject(ActivatedRoute).snapshot.data['module'];
}
