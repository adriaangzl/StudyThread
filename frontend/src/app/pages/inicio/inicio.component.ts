import { Component } from '@angular/core';
import { Router,RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.component.html',
})
export class InicioComponent {
  constructor(private auth: AuthService, private router: Router) {}

  salir() {
    this.auth.cerrarSesion();
    this.router.navigate(['/login']);
  }
}