import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  correo = '';
  contrasena = '';
  error = '';
  cargando = false;

  constructor(private auth: AuthService, private router: Router) {}

  entrar() {
    this.error = '';
    this.cargando = true;
    this.auth.login(this.correo, this.contrasena).subscribe({
      next: () => this.router.navigate(['/inicio']),
      error: (e) => {
        this.error = e.error?.error?.mensaje ?? 'No se pudo conectar con el servidor';
        this.cargando = false;
      },
    });
  }
}