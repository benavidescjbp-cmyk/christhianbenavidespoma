import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-roles',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-roles.html',
  styleUrl: './gestion-roles.css'
})
export class GestionRolesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/roles';
  
  roles: any[] = [];
  filtro: string = '';
  estadoFiltro: number = 1; 

  rolActual: any = { codr: null, nombre: '' };
  esEdicion: boolean = false;


  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarRoles();
  }

  cargarRoles() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.roles = data,
      error: (err) => console.error(err)
    });
  }

 
  get rolesFiltrados() {
    return this.roles.filter(r => {
      if (this.estadoFiltro === 1 && r.estado !== 1) return false;
      if (this.estadoFiltro === 0 && r.estado !== 0) return false;
      if (this.filtro.trim() !== '') {
        if (!r.nombre.toLowerCase().includes(this.filtro.toLowerCase())) return false;
      }
      return true;
    });
  }


  get rolesPaginados() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.rolesFiltrados.slice(inicio, inicio + this.registrosPorPagina);
  }


  get totalPaginas() {
    return Math.ceil(this.rolesFiltrados.length / this.registrosPorPagina) || 1;
  }

  get paginasArray() {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }


  cambiarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
    }
  }


  resetearPagina() {
    this.paginaActual = 1;
  }

  abrirModalCrear() {
    this.rolActual = { nombre: '' };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(rol: any) {
    this.rolActual = { ...rol };
    this.esEdicion = true;
    this.abrirModal();
  }

  private abrirModal() {
    const modalElement = document.getElementById('rolModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  guardarRol() {
    if (!this.rolActual.nombre || this.rolActual.nombre.trim() === '') {
      Swal.fire('Atención', 'El nombre del rol es obligatorio', 'warning');
      return;
    }

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos del Rol?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
          this.http.put(`${this.apiUrl}/${this.rolActual.codr}`, this.rolActual).subscribe(() => {
            this.notificarExito('Rol modificado correctamente');
            this.cerrarModal();
            this.cargarRoles();
          });
        } else {
          this.http.post(this.apiUrl, this.rolActual).subscribe(() => {
            this.notificarExito('Rol registrado correctamente');
            this.cerrarModal();
            this.cargarRoles();
          });
        }
      }
    });
  }

  abrirConfirmacion(rol: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Rol?' : '¿Seguro de Habilitar el Rol?';
    
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${rol.codr}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Rol ${accion === 'baja' ? 'eliminado' : 'habilitado'} correctamente`);
          this.cargarRoles();
        });
      }
    });
  }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 3000, timerProgressBar: true });
  }

  cerrarModal() {
    const modalElement = document.getElementById('rolModal');
    if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
  }
}