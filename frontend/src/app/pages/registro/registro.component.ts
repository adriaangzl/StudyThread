import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.component.html',
})
export class RegistroComponent {
  correo = '';
  contrasena = '';
  repetir = '';
  error = '';
  cargando = false;

  constructor(private auth: AuthService, private router: Router) {}

  crear() {
    this.error = '';
    if (this.contrasena.length < 6) {
      this.error = 'La contraseña debe tener al menos 6 caracteres';
      return;
    }
    if (this.contrasena !== this.repetir) {
      this.error = 'Las contraseñas no coinciden';
      return;
    }
    this.cargando = true;
    this.auth.registro(this.correo, this.contrasena).subscribe({
      next: () => this.router.navigate(['/inicio']),
      error: (e) => {
        this.error = e.error?.error?.mensaje ?? 'No se pudo conectar con el servidor';
        this.cargando = false;
      },
    });
  }
}