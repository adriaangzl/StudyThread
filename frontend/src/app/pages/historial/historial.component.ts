import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-historial',
  imports: [RouterLink, DatePipe],
  templateUrl: './historial.component.html',
})
export class HistorialComponent implements OnInit {
  sesiones: any[] = [];
  cargando = true;
  error = '';
  filtro = 'todas';

  filtros = [
    { id: 'todas', nombre: 'Todas' },
    { id: 'en curso', nombre: 'En curso' },
    { id: 'terminada', nombre: 'Terminadas' },
    { id: 'interrumpida', nombre: 'Interrumpidas' },
    { id: 'distraccion', nombre: 'Con distracciones' },
  ];
  nombresTipo: Record<string, string> = {
    distraccion: 'Distracción',
    'no-entiendo': 'No lo entiendo',
    cansancio: 'Cansancio',
    bloqueo: 'Bloqueo',
  };

  constructor(private servicio: SesionService) {}

  ngOnInit() {
    this.servicio.listar().subscribe({
      next: (s) => { this.sesiones = s; this.cargando = false; },
      error: () => { this.error = 'No se pudo cargar el historial'; this.cargando = false; },
    });
  }

  get lista() {
    if (this.filtro === 'todas') return this.sesiones;
    if (this.filtro === 'distraccion') {
      return this.sesiones.filter((s) => (s.dificultades || []).some((d: any) => d.tipo === 'distraccion'));
    }
    return this.sesiones.filter((s) => s.estado === this.filtro);
  }

  hechos(s: any) { return s.pasos.filter((p: any) => p.completado).length; }
  numDificultades(s: any) { return (s.dificultades || []).length; }
  tiposDe(s: any): string[] {
    return [...new Set<string>((s.dificultades || []).map((d: any) => d.tipo))];
  }
  clase(s: any) { return s.estado.replace(' ', '-'); }

  // Dónde abre cada sesión: las abiertas, en la sesión; las cerradas, en su resumen
  destino(s: any) {
    return s.estado === 'en curso' ? ['/sesion', s._id] : ['/resumen', s._id];
  }

  // Texto del motivo de cierre
  motivo(s: any): string {
    const m: string = s.motivoCierre || '';
    if (m === 'voluntaria') return 'Parada por ti';
    if (m.startsWith('sin-estrategias-')) {
      return 'Sin estrategias nuevas: ' + (this.nombresTipo[m.replace('sin-estrategias-', '')] || '');
    }
    return '';
  }
}