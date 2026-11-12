import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

const API = 'http://localhost:3000/api';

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

  estaAutenticado() {
    return !!this.obtenerToken();
  }

  cerrarSesion() {
    localStorage.removeItem('token');
  }
}