import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asignar-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-roles.html',
  styleUrl: './asignar-roles.css'
})
export class AsignarRolesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiAsignacion = 'http://localhost:8080/api/asignacion-roles';

  usuarios: any[] = [];
  roles: any[] = [];
  rolesAsignados: number[] = [];

  usuarioSeleccionado: any = null;
  filtroUsuario: string = '';
  filtroRol: string = '';
  filtroEstado: number = 2;

  paginaUsuarios: number = 1;
  registrosPorPaginaUsuarios: number = 10;

  paginaRoles: number = 1;
  registrosPorPaginaRoles: number = 10;

  ngOnInit() {
    this.cargarUsuarios();
    this.cargarRoles();
  }

  cargarUsuarios() {
    this.http.get<any[]>(`${this.apiAsignacion}/usuarios`).subscribe(data => {
      this.usuarios = data;
    });
  }

  cargarRoles() {
    this.http.get<any[]>(`${this.apiAsignacion}/roles`).subscribe(data => {
      this.roles = data;
    });
  }

  seleccionarUsuario(usuario: any) {
    this.usuarioSeleccionado = usuario;
    this.filtroEstado = 2;
    
    this.http.get<number[]>(`${this.apiAsignacion}/usuario/${usuario.usuario.login}`).subscribe(asignados => {
      this.rolesAsignados = asignados;
    });
  }

  estaAsignado(codr: number): boolean {
    return this.rolesAsignados.includes(codr);
  }

  toggleRol(codr: number) {
    if (!this.usuarioSeleccionado) return;

    const login = this.usuarioSeleccionado.usuario.login;

    if (this.estaAsignado(codr)) {
      this.http.delete(`${this.apiAsignacion}/quitar/${login}/${codr}`).subscribe(() => {
        this.rolesAsignados = this.rolesAsignados.filter(id => id !== codr);
        this.notificarExito('Rol removido');
      });
    } else {
      this.http.post(`${this.apiAsignacion}/asignar/${login}/${codr}`, {}).subscribe(() => {
        this.rolesAsignados.push(codr);
        this.notificarExito('Rol asignado');
      });
    }
  }

  get usuariosFiltrados() {
    return this.usuarios.filter(u => {
      if (this.filtroUsuario && !u.nombre.toLowerCase().includes(this.filtroUsuario.toLowerCase())) return false;
      return true;
    });
  }

  get usuariosPaginados() {
    const inicio = (this.paginaUsuarios - 1) * this.registrosPorPaginaUsuarios;
    return this.usuariosFiltrados.slice(inicio, inicio + this.registrosPorPaginaUsuarios);
  }

  get totalPaginasUsuarios() { return Math.ceil(this.usuariosFiltrados.length / this.registrosPorPaginaUsuarios); }
  get paginasUsuariosArray() { return Array.from({ length: this.totalPaginasUsuarios }, (_, i) => i + 1); }
  cambiarPaginaUsuarios(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasUsuarios) this.paginaUsuarios = pagina; }
  resetearPaginaUsuarios() { this.paginaUsuarios = 1; }

  get rolesFiltrados() {
    return this.roles.filter(r => {
      if (this.filtroRol && !r.nombre.toLowerCase().includes(this.filtroRol.toLowerCase())) return false;
      const asignado = this.estaAsignado(r.codr);
      if (this.filtroEstado === 1 && !asignado) return false;
      if (this.filtroEstado === 0 && asignado) return false;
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

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 1500 });
  }
}