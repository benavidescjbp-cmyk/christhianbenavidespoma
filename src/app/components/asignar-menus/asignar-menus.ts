import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asignar-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-menus.html',
  styleUrl: './asignar-menus.css'
})
export class AsignarMenusComponent implements OnInit {
  private http = inject(HttpClient);
  private apiRoles = 'http://localhost:8080/api/roles';
  private apiAsignacion = 'http://localhost:8080/api/asignacion-menus';

  roles: any[] = [];
  menus: any[] = [];
  menusAsignados: number[] = [];

  rolSeleccionado: any = null;
  filtroRol: string = '';
  filtroMenu: string = '';
  filtroEstado: number = 2;

  paginaRoles: number = 1;
  registrosPorPaginaRoles: number = 10;


  paginaMenus: number = 1;
  registrosPorPaginaMenus: number = 10;

  ngOnInit() {
    this.cargarRoles();
    this.cargarMenus();
  }

  cargarRoles() {
    this.http.get<any[]>(this.apiRoles).subscribe(data => {
      this.roles = data.filter(r => r.estado === 1);
    });
  }

  cargarMenus() {
    this.http.get<any[]>(`${this.apiAsignacion}/menus`).subscribe(data => {
      this.menus = data;
    });
  }

  seleccionarRol(rol: any) {
    this.rolSeleccionado = rol;
    this.filtroEstado = 2;
    
    this.http.get<number[]>(`${this.apiAsignacion}/rol/${rol.codr}`).subscribe(asignados => {
      this.menusAsignados = asignados;
    });
  }

  estaAsignado(codm: number): boolean {
    return this.menusAsignados.includes(codm);
  }

  toggleMenu(codm: number) {
    if (!this.rolSeleccionado) return;

    if (this.estaAsignado(codm)) {
      this.http.delete(`${this.apiAsignacion}/quitar/${this.rolSeleccionado.codr}/${codm}`).subscribe(() => {
        this.menusAsignados = this.menusAsignados.filter(id => id !== codm);
        this.notificarExito('Menú removido');
      });
    } else {
      this.http.post(`${this.apiAsignacion}/asignar/${this.rolSeleccionado.codr}/${codm}`, {}).subscribe(() => {
        this.menusAsignados.push(codm);
        this.notificarExito('Menú asignado');
      });
    }
  }


  get rolesFiltrados() {
    return this.roles.filter(r => {
      if (this.filtroRol && !r.nombre.toLowerCase().includes(this.filtroRol.toLowerCase())) return false;
      return true;
    });
  }

  get rolesPaginados() {
    const inicio = (this.paginaRoles - 1) * this.registrosPorPaginaRoles;
    return this.rolesFiltrados.slice(inicio, inicio + this.registrosPorPaginaRoles);
  }

  get totalPaginasRoles() { return Math.ceil(this.rolesFiltrados.length / this.registrosPorPaginaRoles); }
  get paginasRolesArray() { return Array.from({ length: this.totalPaginasRoles }, (_, i) => i + 1); }
  cambiarPaginaRoles(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasRoles) this.paginaRoles = pagina; }
  resetearPaginaRoles() { this.paginaRoles = 1; }


  get menusFiltrados() {
    return this.menus.filter(m => {
      if (this.filtroMenu && !m.nombre.toLowerCase().includes(this.filtroMenu.toLowerCase())) return false;
      const asignado = this.estaAsignado(m.codm);
      if (this.filtroEstado === 1 && !asignado) return false;
      if (this.filtroEstado === 0 && asignado) return false;
      return true;
    });
  }

  get menusPaginados() {
    const inicio = (this.paginaMenus - 1) * this.registrosPorPaginaMenus;
    return this.menusFiltrados.slice(inicio, inicio + this.registrosPorPaginaMenus);
  }

  get totalPaginasMenus() { return Math.ceil(this.menusFiltrados.length / this.registrosPorPaginaMenus); }
  get paginasMenusArray() { return Array.from({ length: this.totalPaginasMenus }, (_, i) => i + 1); }
  cambiarPaginaMenus(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasMenus) this.paginaMenus = pagina; }
  resetearPaginaMenus() { this.paginaMenus = 1; }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 1500 });
  }
}