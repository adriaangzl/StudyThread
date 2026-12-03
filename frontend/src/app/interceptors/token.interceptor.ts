import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem('token');
  const peticion = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(peticion).pipe(
    catchError((e: HttpErrorResponse) => {
      // Token caducado o no válido: cerrar la sesión y volver al login (no en login/registro)
      if (e.status === 401 && !req.url.includes('/auth/')) {
        localStorage.removeItem('token');
        router.navigate(['/login']);
      }
      return throwError(() => e);
    }),
  );
};
