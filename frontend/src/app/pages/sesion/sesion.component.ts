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

  // Ayuda ante dificultades (RF-05, RF-07)
  tipos = [
    { id: 'distraccion', nombre: 'Me he distraído', desc: 'Móvil, ruido, pensamientos…', icono: '!', color: 'ambar' },
    { id: 'no-entiendo', nombre: 'No lo entiendo', desc: 'No sé cómo seguir con esto', icono: '?', color: 'violeta' },
    { id: 'cansancio', nombre: 'Estoy cansado/a', desc: 'Me cuesta mantener la energía', icono: 'z', color: 'turquesa' },
    { id: 'bloqueo', nombre: 'Estoy bloqueado/a', desc: 'No sé por dónde empezar', icono: 'II', color: 'gris' },
  ];
  fase: 'normal' | 'eligiendo' | 'estrategia' | 'agotadas' = 'normal';
  estrategia: any = null;
  dificultad: any = null;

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

    // Puntos de la barra: uno por dificultad, colocado en el tramo de su paso
  get marcas(): { izq: number; nombre: string }[] {
    const pasos = this.sesion?.pasos || [];
    const total = pasos.length;
    if (!total) return [];
    const repetidas: Record<number, number> = {};
    return (this.sesion.dificultades || [])
      .map((d: any) => ({ i: pasos.findIndex((p: any) => p._id === d.pasoId), tipo: d.tipo }))
      .filter((m: any) => m.i >= 0)
      .map((m: any) => {
        const n = (repetidas[m.i] = (repetidas[m.i] || 0) + 1); // varias en el mismo paso: se separan un poco
        return { izq: ((m.i + 0.5) / total) * 100 + (n - 1) * 2.5, nombre: this.nombreTipo(m.tipo) };
      });
  }

  nombreTipo(id: string) {
    return this.tipos.find((t) => t.id === id)?.nombre || id;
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

  // --- Ayuda ---
  pedirAyuda() {
    this.error = '';
    this.fase = 'eligiendo';
  }

  elegir(tipo: string) {
    this.servicio.registrarDificultad(this.sesion._id, tipo).subscribe({
      next: (d) => {
        if (d.agotadas) {
          this.fase = 'agotadas';
          return;
        }
        this.dificultad = d;
        this.estrategia = d.estrategia;
        this.sesion.dificultades = [...(this.sesion.dificultades || []), d];
        this.fase = 'estrategia';
      },
      error: () => (this.error = 'No se ha podido pedir ayuda. Inténtalo de nuevo.'),
    });
  }

  volver() {
    this.fase = 'normal';
    this.estrategia = null;
    this.dificultad = null;
  }
}