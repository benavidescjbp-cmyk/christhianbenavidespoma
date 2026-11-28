import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-menus',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-menus.html',
  styleUrl: './gestion-menus.css'
})
export class GestionMenusComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/menus';
  
  menus: any[] = [];
  filtro: string = '';
  estadoFiltro: number = 1; 

  menuActual: any = { codm: null, nombre: '' };
  esEdicion: boolean = false;


  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarMenus();
  }

  cargarMenus() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.menus = data,
      error: (err) => console.error(err)
    });
  }

 
  get menusFiltrados() {
    return this.menus.filter(m => {
      if (this.estadoFiltro === 1 && m.estado !== 1) return false;
      if (this.estadoFiltro === 0 && m.estado !== 0) return false;
      if (this.filtro.trim() !== '') {
        if (!m.nombre.toLowerCase().includes(this.filtro.toLowerCase())) return false;
      }
      return true;
    });
  }

  
  get menusPaginados() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.menusFiltrados.slice(inicio, inicio + this.registrosPorPagina);
  }


  get totalPaginas() {
    return Math.ceil(this.menusFiltrados.length / this.registrosPorPagina) || 1;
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
    this.menuActual = { nombre: '' };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(menu: any) {
    this.menuActual = { ...menu };
    this.esEdicion = true;
    this.abrirModal();
  }

  private abrirModal() {
    const modalElement = document.getElementById('menuModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  guardarMenu() {
    if (!this.menuActual.nombre || this.menuActual.nombre.trim() === '') {
      Swal.fire('Atención', 'El nombre del menú es obligatorio', 'warning');
      return;
    }

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos del Menú?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
          this.http.put(`${this.apiUrl}/${this.menuActual.codm}`, this.menuActual).subscribe(() => {
            this.notificarExito('Menú modificado correctamente');
            this.cerrarModal();
            this.cargarMenus();
          });
        } else {
          this.http.post(this.apiUrl, this.menuActual).subscribe(() => {
            this.notificarExito('Menú registrado correctamente');
            this.cerrarModal();
            this.cargarMenus();
          });
        }
      }
    });
  }

  abrirConfirmacion(menu: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Menú?' : '¿Seguro de Habilitar el Menú?';
    
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${menu.codm}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Menú ${accion === 'baja' ? 'eliminado' : 'habilitado'} correctamente`);
          this.cargarMenus();
        });
      }
    });
  }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 3000, timerProgressBar: true });
  }

  cerrarModal() {
    const modalElement = document.getElementById('menuModal');
    if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
  }
}