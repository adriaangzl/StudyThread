import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private http: HttpClient) {}

  registro(correo: string, contrasena: string) {
    return this.http
      .post<any>(`${API}/auth/registro`, { correo, contrasena })
      .pipe(tap((r) => this.guardarToken(r.token)));
  }

  login(correo: string, contrasena: string) {
    return this.http
      .post<any>(`${API}/auth/login`, { correo, contrasena })
      .pipe(tap((r) => this.guardarToken(r.token)));
  }

  private guardarToken(token: string) {
    localStorage.setItem('token', token);
  }

  obtenerToken() {
    return localStorage.getItem('token');
  }

  // Hay token y no ha caducado (el JWT lleva la caducidad `exp` en segundos)
  estaAutenticado() {
    const token = this.obtenerToken();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        this.cerrarSesion();
        return false;
      }
    } catch {
      this.cerrarSesion();
      return false;
    }
    return true;
  }

  cerrarSesion() {
    localStorage.removeItem('token');
  }
}