import { Routes } from '@angular/router';
import { AsignarMenusComponent } from './components/asignar-menus/asignar-menus';
import { AsignarProcesosComponent } from './components/asignar-procesos/asignar-procesos';
import { AsignarRolesComponent } from './components/asignar-roles/asignar-roles';
import { BusquedaEjemplaresComponent } from './components/busqueda-ejemplares/busqueda-ejemplares';
import { GestionAnulacionDevolucionesComponent } from './components/gestion-anulacion-devoluciones/gestion-anulacion-devoluciones';
import { GestionAreasComponent } from './components/gestion-areas/gestion-areas';
import { GestionAutoresComponent } from './components/gestion-autores/gestion-autores';
import { GestionDevolucionesComponent } from './components/gestion-devoluciones/gestion-devoluciones';
import { GestionEditorialesComponent } from './components/gestion-editoriales/gestion-editoriales';
import { GestionEjemplaresComponent } from './components/gestion-ejemplares/gestion-ejemplares';
import { GestionMenusComponent } from './components/gestion-menus/gestion-menus';
import { GestionPrestamosComponent } from './components/gestion-prestamos/gestion-prestamos';
import { GestionRolesComponent } from './components/gestion-roles/gestion-roles';
import { GestionTextosComponent } from './components/gestion-textos/gestion-textos';
import { GestionTiposComponent } from './components/gestion-tipos/gestion-tipos';
import { GestionUsuariosComponent } from './components/gestion-usuarios/gestion-usuarios';

export const routes: Routes = [
  { path: 'usuarios', component: GestionUsuariosComponent },
  { path: 'areas', component: GestionAreasComponent },
  { path: 'editoriales', component: GestionEditorialesComponent },
  { path: 'tipos', component: GestionTiposComponent },
  { path: 'autores', component: GestionAutoresComponent },
  { path: 'textos', component: GestionTextosComponent },
  { path: 'ejemplares', component: GestionEjemplaresComponent },
  { path: 'prestamos', component: GestionPrestamosComponent },
  { path: 'devoluciones', component: GestionDevolucionesComponent },
  { path: 'anular-devoluciones', component: GestionAnulacionDevolucionesComponent },
  { path: 'roles', component: GestionRolesComponent },
  { path: 'menus', component: GestionMenusComponent },
  { path: 'asignar-procesos', component: AsignarProcesosComponent },
  { path: 'asignar-menus', component: AsignarMenusComponent },
  { path: 'asignar-roles', component: AsignarRolesComponent },
  { path: 'buscar', component: BusquedaEjemplaresComponent },
  { path: '', redirectTo: '/buscar', pathMatch: 'full' }
];