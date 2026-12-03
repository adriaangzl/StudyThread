import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-sesion',
  imports: [FormsModule, RouterLink],
  templateUrl: './sesion.component.html',
  styleUrl: './sesion.component.css',
})
export class SesionComponent implements OnInit, OnDestroy {
  sesion: any = null;
  nuevoPaso = '';
  error = '';

  // Tipos de dificultad que ve el estudiante en «¿Qué te pasa?»
  tipos = [
    { id: 'distraccion', nombre: 'Me he distraído', desc: 'Móvil, ruido, pensamientos…', icono: '!', color: 'ambar' },
    { id: 'no-entiendo', nombre: 'No lo entiendo', desc: 'No sé cómo seguir con esto', icono: '?', color: 'violeta' },
    { id: 'cansancio', nombre: 'Estoy cansado/a', desc: 'Me cuesta mantener la energía', icono: 'z', color: 'turquesa' },
    { id: 'bloqueo', nombre: 'Estoy bloqueado/a', desc: 'No sé por dónde empezar', icono: 'II', color: 'gris' },
  ];

  // Estado de la pantalla
  fase: 'normal' | 'eligiendo' | 'estrategia' | 'agotadas' | 'nota' = 'normal';
  estrategia: any = null;
  dificultad: any = null;
  pendiente: any = null; // estrategia probada pendiente de valorar
  ultimoTipo = '';
  motivoCierre = 'voluntaria';
  nota = { donde: '', alVolver: '' };

  // Reloj 
  texto = '';
  partes = ['', '', ''];
  segundos = 0;
  private reloj: any;

  // Comprobación periódica (RF-04)
  comprobando = false;
  private comprobador: any;

  constructor(
    private ruta: ActivatedRoute,
    private servicio: SesionService,
    private router: Router
  ) {}

  ngOnInit() {
    const id = this.ruta.snapshot.paramMap.get('id')!;
    this.servicio.obtener(id).subscribe({
      next: (s) => {
        this.sesion = s;
        this.iniciarComprobacion();
      },
      error: () => (this.error = 'No se pudo cargar la sesión'),
    });
  }
    get puedeConfirmar() {
    switch (this.estrategia?.accion) {
      case 'escribir': return !!this.texto.trim();
      case 'dividir': return this.partes.some((p) => p.trim());
      default: return true;
    }
  }
  // --- Datos derivados de la sesión ---
  get hechos() {
    return this.sesion.pasos.filter((p: any) => p.completado).length;
  }
  get porcentaje() {
    return this.sesion.pasos.length ? (this.hechos / this.sesion.pasos.length) * 100 : 0;
  }
  get siguiente() {
    return this.sesion.pasos.find((p: any) => !p.completado);
  }
  get abierta() {
    return this.sesion.estado === 'en curso';
  }
  get todosHechos() {
    return this.sesion.pasos.length > 0 && this.hechos === this.sesion.pasos.length;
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

  // --- Comprobación periódica ---
  // Cada «intervaloComprobacion» minutos pregunta si sigue con el paso (0 = no comprobar)
  private iniciarComprobacion() {
    this.detenerComprobacion();
    const minutos = Number(this.sesion?.ajustes?.intervaloComprobacion) || 0;
    if (minutos <= 0 || !this.abierta) return;
    this.comprobador = setInterval(() => {
      // Solo interrumpe si está trabajando: no si ya está pidiendo ayuda o valorando
      if (this.abierta && this.fase === 'normal' && !this.pendiente && this.siguiente) {
        this.comprobando = true;
      }
    }, minutos * 60000);
  }

  private detenerComprobacion() {
    clearInterval(this.comprobador);
    this.comprobando = false;
  }

  sigoConElPaso() {
    this.iniciarComprobacion(); // vuelve a contar desde ahora
  }

  meHeDistraido() {
    this.iniciarComprobacion();
    this.elegir('distraccion');
  }

  // --- Pasos ---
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

  // --- Ayuda ante dificultades ---
  pedirAyuda() {
    this.error = '';
    this.pendiente = null;
    this.fase = 'eligiendo';
  }

  elegir(tipo: string) {
    this.ultimoTipo = tipo;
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

  // «Voy a probarlo»: vuelve a la sesión y pregunta después si ayudó
  probar() {
    this.pendiente = this.dificultad;
    this.fase = 'normal';
    this.estrategia = null;
  }

  valorar(valoracion: 'ayudo' | 'no-ayudo') {
    const d = this.pendiente;
    if (!d) return;
    this.servicio.guardarValoracion(this.sesion._id, d._id, valoracion).subscribe({
      next: () => {
        d.valoracion = valoracion;
        this.pendiente = null;
        if (valoracion === 'no-ayudo') this.elegir(d.tipo); // propone la siguiente estrategia
      },
      error: () => (this.error = 'No se pudo guardar tu respuesta'),
    });
  }

  volver() {
    this.fase = 'normal';
    this.estrategia = null;
    this.dificultad = null;
  }

  // --- Cierre de la sesión ---
  // Abre el panel «Nota para volver»
  parar(motivo = 'voluntaria') {
    this.detenerComprobacion();
    this.motivoCierre = motivo;
    this.nota = { donde: '', alVolver: '' };
    this.fase = 'nota';
  }

  // «Interrumpir la sesión» desde la tarjeta de valoración
  interrumpirDesdeValoracion() {
    const d = this.pendiente;
    if (d) {
      this.servicio.guardarValoracion(this.sesion._id, d._id, 'interrumpio').subscribe();
      d.valoracion = 'interrumpio';
      this.pendiente = null;
    }
    this.parar('voluntaria');
  }

  cerrarPorAgotadas() {
    this.parar('sin-estrategias-' + this.ultimoTipo);
  }

  guardarNotaYCerrar() {
    this.servicio.cambiarEstado(this.sesion._id, 'interrumpida', this.motivoCierre, this.nota).subscribe({
      next: () => this.irAlResumen(),
      error: (e) => (this.error = e.error?.error?.mensaje || 'No se pudo guardar la nota'),
    });
  }

  terminar() {
    this.servicio.cambiarEstado(this.sesion._id, 'terminada', 'completada').subscribe({
      next: () => this.irAlResumen(),
      error: (e) => (this.error = e.error?.error?.mensaje || 'No se pudo terminar la sesión'),
    });
  }

  reanudar() {
    this.servicio.cambiarEstado(this.sesion._id, 'en curso').subscribe({
      next: (s) => {
        this.sesion = s;
        this.fase = 'normal';
        this.iniciarComprobacion();
      },
      error: () => (this.error = 'No se pudo reanudar la sesión'),
    });
  }
    get relojTexto() {
    return Math.floor(this.segundos / 60) + ':' + String(this.segundos % 60).padStart(2, '0');
  }

  iniciarPausa() {
    this.segundos = (this.estrategia?.minutos || 5) * 60;
    clearInterval(this.reloj);
    this.reloj = setInterval(() => {
      if (--this.segundos <= 0) clearInterval(this.reloj);
    }, 1000);
  }

  // «Voy a probarlo»: ejecuta la acción de la estrategia y vuelve a la sesión
  confirmar() {
    const e = this.estrategia;
    if (e?.accion === 'escribir' && this.texto.trim() && this.dificultad) {
      const nota = this.texto.trim();
      this.dificultad.nota = nota;
      this.servicio.guardarNota(this.sesion._id, this.dificultad._id, nota).subscribe();
    }
    if (e?.accion === 'dividir') {
      const partes = this.partes.map((p) => p.trim()).filter(Boolean);
      if (partes.length) {
        this.servicio.dividirPaso(this.sesion._id, partes).subscribe({
          next: (s) => (this.sesion = s),
          error: () => (this.error = 'No se pudo dividir el paso'),
        });
      }
    }
    clearInterval(this.reloj);
    this.segundos = 0;
    this.texto = '';
    this.partes = ['', '', ''];
    this.probar();
  }

  ngOnDestroy() {
    clearInterval(this.reloj);
    clearInterval(this.comprobador);
  }


  private irAlResumen() {
    this.router.navigate(['/resumen', this.sesion._id]);
  }
}