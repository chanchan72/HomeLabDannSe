import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Icon } from '../../shared/icon';
import { ProfileMenu } from '../account/profile-menu';

@Component({
  imports: [Icon, ProfileMenu, RouterLink],
  template: `
    <header class="hero">
      <div class="welcome">
        <p class="greeting">Hola, {{ auth.user()?.displayName }}</p>
        <h1>Bienvenido a<br>HomeLab DannSe</h1>
        <p class="introduction">Una aplicación privada para reunir tus documentos, organizar tus proyectos y acceder a los servicios digitales de casa.</p>
        <a class="primary" routerLink="/mi-espacio">Ir a Mi espacio <hl-icon name="arrow"/></a>
      </div>
      <hl-profile-menu />
    </header>

    @if (auth.user()?.isAdministrator) {
      <section class="overview" aria-labelledby="equipment-title">
        <h2 id="equipment-title">Equipos y servicios</h2>
        <p class="section-description">Equipos previstos para supervisión. El monitoreo todavía no está configurado.</p>
        <ul class="grid">
          @for (device of devices; track device.icon) {
            <li class="device">
              <div class="device-header">
                <span class="device-icon"><hl-icon [name]="device.icon"/></span>
                <span class="status">Sin datos</span>
              </div>
              <h3>{{ device.name }}</h3>
              <p>{{ device.purpose }}</p>
              <dl>
                <div><dt>CPU</dt><dd>Sin lectura</dd></div>
                <div><dt>Memoria</dt><dd>Sin lectura</dd></div>
              </dl>
            </li>
          }
        </ul>
      </section>
    } @else {
      <section class="overview" aria-labelledby="features-title">
        <h2 id="features-title">Qué encontrarás en HomeLab</h2>
        <p class="section-description">Los módulos se habilitarán a medida que estén disponibles.</p>
        <ul class="grid">
          <li class="feature">
            <hl-icon name="chat"/>
            <h3>Inteligencia artificial</h3>
            <p>Conversaciones y consultas sobre tus archivos.</p>
          </li>
          <li class="feature">
            <hl-icon name="folder"/>
            <h3>Organización personal</h3>
            <p>Documentos, agenda, notas y proyectos.</p>
          </li>
          <li class="feature">
            <hl-icon name="play"/>
            <h3>Biblioteca multimedia</h3>
            <p>Fotos, música y videos de tu colección.</p>
          </li>
        </ul>
      </section>
    }
  `,
  styleUrl: './welcome.css',
})
export class Welcome {
  readonly auth = inject(Auth);
  readonly devices = [
    { icon: 'server', name: 'Servidor doméstico', purpose: 'API, almacenamiento y servicios de la biblioteca.' },
    { icon: 'chip', name: 'Equipo de IA', purpose: 'Modelos de lenguaje y procesamiento de audio e imágenes.' },
    { icon: 'laptop', name: 'Estación de desarrollo', purpose: 'Desarrollo y compilación de la aplicación.' },
  ];
}
