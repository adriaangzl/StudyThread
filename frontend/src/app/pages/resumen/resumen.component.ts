import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-resumen',
  imports: [RouterLink],
  templateUrl: './resumen.component.html',
  styleUrl: './resumen.component.css',
})
export class ResumenComponent implements OnInit {
  sesion: any = null;
  error = '';

  tipos: Record<string, { nombre: string; icono: string; color: string }> = {
    distraccion: { nombre: 'Distracción', icono: '!', color: 'ambar' },
    'no-entiendo': { nombre: 'No lo entiendo', icono: '?', color: 'violeta' },
    cansancio: { nombre: 'Cansancio', icono: 'z', color: 'turquesa' },
    bloqueo: { nombre: 'Bloqueo', icono: 'II', color: 'gris' },
  };

  constructor(private ruta: ActivatedRoute, private servicio: SesionService) {}

  ngOnInit() {
    const id = this.ruta.snapshot.paramMap.get('id')!;
    this.servicio.obtener(id).subscribe({
      next: (s) => (this.sesion = s),
      error: () => (this.error = 'No se pudo cargar el resumen'),
    });
  }

  get hechos() {
    return this.sesion.pasos.filter((p: any) => p.completado).length;
  }
  get siguiente() {
    return this.sesion.pasos.find((p: any) => !p.completado);
  }

  // Tiempo transcurrido entre el inicio y el cierre (incluye pausas)
  get minutos(): string {
    const fin = this.sesion.cerradaEn ? new Date(this.sesion.cerradaEn) : new Date();
    const m = Math.round((+fin - +new Date(this.sesion.createdAt)) / 60000);
    return m < 1 ? '<1' : String(m);
  }

  // Qué hacer la próxima vez
  get proxima(): string {
    return this.sesion.nota?.alVolver || this.siguiente?.texto || '';
  }

  resultado(d: any): string {
    switch (d.valoracion) {
      case 'ayudo': return 'Estrategia útil';
      case 'no-ayudo': return 'No ayudó';
      case 'interrumpio': return 'Sesión interrumpida';
      default: return 'Sin valorar';
    }
  }
}