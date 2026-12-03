import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-historial',
  imports: [RouterLink, DatePipe],
  templateUrl: './historial.component.html',
  styleUrl: './historial.component.css',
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

  // --- Gráfica lineal: evolución por semanas o por meses ---
  vista: 'semana' | 'mes' = 'semana';
  metrica: 'pasos' | 'dificultades' = 'pasos';

  private lunes(f: Date) {
    const d = new Date(f.getFullYear(), f.getMonth(), f.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }

  get linea() {
    const W = 600, H = 170, L = 44, R = 24, T = 26, B = 28;
    const semanal = this.vista === 'semana';
    const n = semanal ? 8 : 6;
    const ahora = new Date();
    const periodos = [];
    for (let i = n - 1; i >= 0; i--) {
      let ini: Date, fin: Date;
      if (semanal) {
        ini = this.lunes(ahora);
        ini.setDate(ini.getDate() - 7 * i);
        fin = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 7);
      } else {
        ini = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
        fin = new Date(ini.getFullYear(), ini.getMonth() + 1, 1);
      }
      const ses = this.sesiones.filter((s) => {
        const t = new Date(s.createdAt);
        return t >= ini && t < fin;
      });
      let valor: number | null = null;
      if (ses.length) {
        if (this.metrica === 'pasos') {
          const total = ses.reduce((a, s) => a + s.pasos.length, 0);
          const hechos = ses.reduce((a, s) => a + this.hechos(s), 0);
          valor = total ? Math.round((hechos / total) * 100) : 0;
        } else {
          valor = Math.round((ses.reduce((a, s) => a + this.numDificultades(s), 0) / ses.length) * 10) / 10;
        }
      }
      const etiqueta = semanal
        ? ini.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })
        : ini.toLocaleDateString('es-ES', { month: 'short' });
      periodos.push({ etiqueta, valor, sesiones: ses.length });
    }
    const valores = periodos.map((p) => p.valor).filter((v): v is number => v !== null);
    const max = this.metrica === 'pasos' ? 100 : Math.max(1, Math.ceil(Math.max(0, ...valores)));
    const yDe = (v: number) => T + (1 - v / max) * (H - T - B);
    const puntos = periodos.map((p, i) => ({
      ...p,
      x: L + 28 + (i * (W - L - R - 56)) / (n - 1), // margen interior para que los números no se pisen con el eje
      y: p.valor === null ? 0 : yDe(p.valor),
      ayuda:
        p.valor === null
          ? `Sin sesiones`
          : `${p.sesiones} sesión(es): ` + (this.metrica === 'pasos' ? `${p.valor}% de pasos completados` : `${p.valor} dificultades por sesión`),
    }));
    // Un trazo continuo; si un periodo no tiene sesiones, la línea se corta
    let d = '';
    let anteriorConDatos = false;
    for (const p of puntos) {
      if (p.valor === null) { anteriorConDatos = false; continue; }
      d += `${anteriorConDatos ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
      anteriorConDatos = true;
    }
    const marcas = this.metrica === 'pasos' ? [0, 25, 50, 75, 100] : max <= 4 ? Array.from({ length: max + 1 }, (_, i) => i) : [0, max / 2, max];
    const ticks = marcas.map((v) => ({ y: yDe(v), texto: this.metrica === 'pasos' ? v + '%' : String(v) }));
    return { W, H, L, R, T, B, puntos, d, ticks, hayDatos: valores.length > 0 };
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