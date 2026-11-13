import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-sesion',
  imports: [FormsModule],
  templateUrl: './sesion.component.html',
})
export class SesionComponent implements OnInit {
  sesion: any = null;
  nuevoPaso = '';
  error = '';

  constructor(private ruta: ActivatedRoute, private servicio: SesionService) {}

  ngOnInit() {
    const id = this.ruta.snapshot.paramMap.get('id')!;
    this.servicio.obtener(id).subscribe({
      next: (s) => (this.sesion = s),
      error: () => (this.error = 'No se pudo cargar la sesión'),
    });
  }

  get hechos() {
    return this.sesion.pasos.filter((p: any) => p.completado).length;
  }
  get porcentaje() {
  return this.sesion.pasos.length ? (this.hechos / this.sesion.pasos.length) * 100 : 0;
  }

  get siguiente() {
    return this.sesion.pasos.find((p: any) => !p.completado);
  }

  marcar(paso: any) {
    this.servicio.marcarPaso(this.sesion._id, paso._id, !paso.completado).subscribe({
      next: (s) => (this.sesion = s),
      error: () => (this.error = 'No se pudo actualizar el paso'),
    });
  }

  anadir() {
    const texto = this.nuevoPaso.trim();
    if (!texto) return;
    this.servicio.anadirPaso(this.sesion._id, texto).subscribe({
      next: (s) => {
        this.sesion = s;
        this.nuevoPaso = '';
      },
      error: () => (this.error = 'No se pudo añadir el paso'),
    });
  }
}