import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-tipos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-tipos.html',
  styleUrl: './gestion-tipos.css'
})
export class GestionTiposComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/tipos';
  
  tipos: any[] = [];
  filtro: string = '';
  estadoFiltro: number = 1; 

  tipoActual: any = { codtipo: null, nombre: '', sw: 0 };
  esEdicion: boolean = false;


  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarTipos();
  }

  cargarTipos() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.tipos = data,
      error: (err) => console.error(err)
    });
  }


  get tiposFiltrados() {
    return this.tipos.filter(t => {
      if (this.estadoFiltro === 1 && t.estado !== 1) return false;
      if (this.estadoFiltro === 0 && t.estado !== 0) return false;
      if (this.filtro.trim() !== '') {
        if (!t.nombre.toLowerCase().includes(this.filtro.toLowerCase())) return false;
      }
      return true;
    });
  }

 
  get tiposPaginados() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.tiposFiltrados.slice(inicio, inicio + this.registrosPorPagina);
  }


  get totalPaginas() {
    return Math.ceil(this.tiposFiltrados.length / this.registrosPorPagina) || 1;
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
    this.tipoActual = { nombre: '', sw: 0 };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(tipo: any) {
    this.tipoActual = { ...tipo };
    this.esEdicion = true;
    this.abrirModal();
  }


  toggleDocumento(event: any) {
    this.tipoActual.sw = event.target.checked ? 1 : 0;
  }

  private abrirModal() {
    const modalElement = document.getElementById('tipoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  guardarTipo() {
    if (!this.tipoActual.nombre || this.tipoActual.nombre.trim() === '') {
      Swal.fire('Atención', 'El nombre del tipo es obligatorio', 'warning');
      return;
    }

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos del Tipo?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
          this.http.put(`${this.apiUrl}/${this.tipoActual.codtipo}`, this.tipoActual).subscribe(() => {
            this.notificarExito('Tipo modificado correctamente');
            this.cerrarModal();
            this.cargarTipos();
          });
        } else {
          this.http.post(this.apiUrl, this.tipoActual).subscribe(() => {
            this.notificarExito('Tipo registrado correctamente');
            this.cerrarModal();
            this.cargarTipos();
          });
        }
      }
    });
  }

  abrirConfirmacion(tipo: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Tipo?' : '¿Seguro de Habilitar el Tipo?';
    
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${tipo.codtipo}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Tipo ${accion === 'baja' ? 'eliminado' : 'habilitado'} correctamente`);
          this.cargarTipos();
        });
      }
    });
  }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 3000, timerProgressBar: true });
  }

  cerrarModal() {
    const modalElement = document.getElementById('tipoModal');
    if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
  }
}