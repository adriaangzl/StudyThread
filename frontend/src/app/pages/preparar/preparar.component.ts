import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-preparar',
  imports: [FormsModule],
  templateUrl: './preparar.component.html',
  styleUrl: './preparar.component.css',
})
export class PrepararComponent implements OnInit {
  objetivo = '';
  nuevoPaso = '';
  plan = '';
  pasos: string[] = [];
  error = '';
  cargando = false;
  editandoPlan = false;

  constructor(
    private servicio: SesionService,
    private router: Router,
    private http: HttpClient,
  ) {}

  ngOnInit() {
    // El plan por defecto viene de los ajustes del usuario
    this.http.get<any>('/api/usuarios/me').subscribe({
      next: (r) => {
        const u = r.usuario ?? r;
        this.plan = u.ajustes?.planDistraccion ?? '';
      },
      error: () => {}, // si falla, la sesión se puede crear igualmente sin plan
    });
  }

  anadir() {
    const texto = this.nuevoPaso.trim();
    if (texto) {
      this.pasos.push(texto);
      this.nuevoPaso = '';
    }
  }

  quitar(i: number) {
    this.pasos.splice(i, 1);
  }

  empezar() {
    this.error = '';
    if (!this.objetivo.trim()) {
      this.error = 'Escribe qué quieres conseguir en esta sesión';
      return;
    }
    this.cargando = true;
    this.servicio.crear(this.objetivo.trim(), this.pasos, this.plan.trim()).subscribe({
      next: (s) => this.router.navigate(['/sesion', s._id]),
      error: (e) => {
        this.error = e.error?.error?.mensaje ?? 'No se pudo crear la sesión';
        this.cargando = false;
      },
    });
  }
}