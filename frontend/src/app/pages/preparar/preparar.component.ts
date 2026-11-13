import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-preparar',
  imports: [FormsModule],
  templateUrl: './preparar.component.html',
})
export class PrepararComponent {
  objetivo = '';
  nuevoPaso = '';
  pasos: string[] = [];
  error = '';
  cargando = false;

  constructor(private servicio: SesionService, private router: Router) {}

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
    this.servicio.crear(this.objetivo.trim(), this.pasos).subscribe({
      next: (s) => this.router.navigate(['/sesion', s._id]),
      error: (e) => {
        this.error = e.error?.error?.mensaje ?? 'No se pudo crear la sesión';
        this.cargando = false;
      },
    });
  }
}