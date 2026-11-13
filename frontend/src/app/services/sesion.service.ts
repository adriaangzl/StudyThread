import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

const API = 'http://localhost:3000/api/sesiones';

@Injectable({ providedIn: 'root' })
export class SesionService {
  constructor(private http: HttpClient) {}

  crear(objetivo: string, pasos: string[]) {
    return this.http.post<any>(API, { objetivo, pasos });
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
}