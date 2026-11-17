import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, DatePipe],
  templateUrl: './inicio.component.html',
})
export class InicioComponent implements OnInit {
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
      error: () => { this.error = 'No se pudieron cargar las sesiones'; this.cargando = false; },
    });
  }

  // Sesión que se puede continuar (la más reciente sin terminar)
  get enCurso() {
    return this.sesiones.find((s) => s.estado === 'en curso' || s.estado === 'interrumpida');
  }
  // Última sesión distinta de la que se puede continuar
  get ultima() {
    return this.sesiones.find((s) => s !== this.enCurso);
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
}