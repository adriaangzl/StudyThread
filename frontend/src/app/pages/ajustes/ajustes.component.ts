import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

const API = '/api/usuarios/me';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './ajustes.component.html',
})
export class AjustesComponent implements OnInit {
  plan = '';
  intervalo = 20;
  guardado = false;
  error = '';

  readonly sugerencias = [
    'Dejar el móvil en otra habitación',
    'Apuntar lo que me distrae y seguir',
    'Respirar y releer el paso actual',
  ];
  readonly intervalos = [
    { valor: 0, texto: 'No comprobar' },
    { valor: 0.5, texto: 'Cada 30 segundos (para probar el aviso)' },
    { valor: 10, texto: 'Cada 10 minutos' },
    { valor: 15, texto: 'Cada 15 minutos' },
    { valor: 20, texto: 'Cada 20 minutos' },
    { valor: 30, texto: 'Cada 30 minutos' },
  ];

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.http.get<any>(API).subscribe({
      next: (r) => {
        const u = r.usuario ?? r;
        this.plan = u.ajustes?.planDistraccion ?? '';
        this.intervalo = u.ajustes?.intervaloComprobacion ?? 20;
      },
      error: () => (this.error = 'No se pudieron cargar tus ajustes'),
    });
  }

  usar(texto: string) {
    this.plan = texto;
    this.guardado = false;
  }

  guardar() {
    this.error = '';
    this.guardado = false;
    this.http
      .put<any>(`${API}/ajustes`, {
        planDistraccion: this.plan.trim(),
        intervaloComprobacion: Number(this.intervalo),
      })
      .subscribe({
        next: () => (this.guardado = true),
        error: (e) => (this.error = e.error?.error?.mensaje || 'No se pudo guardar'),
      });
  }
}
