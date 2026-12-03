import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { SesionService } from '../../services/sesion.service';

const API = '/api/usuarios/me';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, DatePipe, FormsModule],
  templateUrl: './inicio.component.html',
})
export class InicioComponent implements OnInit {
  sesiones: any[] = [];
  cargando = true;
  error = '';

  // Plan de acción ante distracciones (el mismo que en Ajustes)
  plan = '';
  planGuardado = false;
  planError = '';

  constructor(private servicio: SesionService, private http: HttpClient) {}

  ngOnInit() {
    this.http.get<any>(API).subscribe({
      next: (r) => {
        const u = r.usuario ?? r;
        this.plan = u.ajustes?.planDistraccion ?? '';
      },
      error: () => {}, // si falla, la tarjeta queda vacía y se puede escribir igualmente
    });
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

  guardarPlan() {
    this.planGuardado = false;
    this.planError = '';
    this.http.put<any>(`${API}/ajustes`, { planDistraccion: this.plan.trim() }).subscribe({
      next: () => (this.planGuardado = true),
      error: (e) => (this.planError = e.error?.error?.mensaje || 'No se pudo guardar el plan'),
    });
  }

  hechos(s: any) { return s.pasos.filter((p: any) => p.completado).length; }
  numDificultades(s: any) { return (s.dificultades || []).length; }
  clase(s: any) { return s.estado.replace(' ', '-'); }
}