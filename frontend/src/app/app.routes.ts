import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { InicioComponent } from './pages/inicio/inicio.component';
import { authGuard } from './guards/auth.guard';
import { SesionComponent } from './pages/sesion/sesion.component';
import { PrepararComponent } from './pages/preparar/preparar.component';
import { ResumenComponent } from './pages/resumen/resumen.component';
import { HistorialComponent } from './pages/historial/historial.component';


export const routes: Routes = [
     { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'registro', component: RegistroComponent },
  { path: 'inicio', component: InicioComponent },
  { path: 'preparar', component: PrepararComponent, canActivate: [authGuard] },
  { path: 'sesion/:id', component: SesionComponent, canActivate: [authGuard] },
  { path: 'resumen/:id', component: ResumenComponent, canActivate: [authGuard] },
  { path: 'historial', component: HistorialComponent, canActivate: [authGuard] },
];
