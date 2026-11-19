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

  constructor(private servicio: SesionService) {}

  ngOnInit() {
    this.servicio.listar().subscribe({
      next: (s) => { this.sesiones = s; this.cargando = false; },
      error: () => { this.error = 'No se pudieron cargar las sesiones'; this.cargando = false; },
    });
  }

  // Sesión que se puede continuar o retomar (la más reciente sin terminar)
  get enCurso() {
    return this.sesiones.find((s) => s.estado === 'en curso' || s.estado === 'interrumpida');
  }
  // Última sesión distinta de la que se puede continuar
  get ultima() {
    return this.sesiones.find((s) => s !== this.enCurso);
  }

  hechos(s: any) { return s.pasos.filter((p: any) => p.completado).length; }
  numDificultades(s: any) { return (s.dificultades || []).length; }
  clase(s: any) { return s.estado.replace(' ', '-'); }
}