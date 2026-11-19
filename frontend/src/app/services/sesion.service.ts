import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

const API = 'http://localhost:3000/api/sesiones';

@Injectable({ providedIn: 'root' })
export class SesionService {
  constructor(private http: HttpClient) {}
  
  listar() {
    return this.http.get<any[]>(API);
  }
  crear(objetivo: string, pasos: string[], planDistraccion?: string) {
    return this.http.post<any>(API, { objetivo, pasos, planDistraccion });
  }
  obtener(id: string) {
    return this.http.get<any>(`${API}/${id}`);
  }
  anadirPaso(id: string, texto: string) {
    return this.http.post<any>(`${API}/${id}/pasos`, { texto });
  }
  marcarPaso(id: string, pasoId: string, completado: boolean) {
    return this.http.put<any>(`${API}/${id}/pasos/${pasoId}`, { completado });
  }

  // Pedir ayuda: registra la dificultad y devuelve la estrategia propuesta
  registrarDificultad(id: string, tipo: string) {
    return this.http.post<any>(`${API}/${id}/dificultades`, { tipo });
  }
  // Guardar lo que escribe el estudiante en una dificultad (se usa más adelante)
  guardarNota(id: string, difId: string, nota: string) {
    return this.http.put<any>(`${API}/${id}/dificultades/${difId}`, { nota });
  }
    // Guardar si la estrategia ayudó o no
  guardarValoracion(id: string, difId: string, valoracion: string) {
    return this.http.put<any>(`${API}/${id}/dificultades/${difId}`, { valoracion });
  }
    cambiarEstado(id: string, estado: string, motivo?: string, nota?: { donde: string; alVolver: string }) {
    return this.http.put<any>(`${API}/${id}/estado`, { estado, motivo, nota });
  }
  dividirPaso(id: string, partes: string[]) {
    return this.http.post<any>(`${API}/${id}/pasos/dividir`, { partes });
  }
}