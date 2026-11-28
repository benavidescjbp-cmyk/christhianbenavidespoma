import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-editoriales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-editoriales.html',
  styleUrl: './gestion-editoriales.css'
})
export class GestionEditorialesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/editoriales';
  
  editoriales: any[] = [];
  filtro: string = '';
  estadoFiltro: number = 1; 

  editorialActual: any = { code: null, nombre: '' };
  esEdicion: boolean = false;

  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarEditoriales();
  }

  cargarEditoriales() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.editoriales = data,
      error: (err) => console.error(err)
    });
  }

 
  get editorialesFiltradas() {
    return this.editoriales.filter(e => {
      if (this.estadoFiltro === 1 && e.estado !== 1) return false;
      if (this.estadoFiltro === 0 && e.estado !== 0) return false;
      if (this.filtro.trim() !== '') {
        if (!e.nombre.toLowerCase().includes(this.filtro.toLowerCase())) return false;
      }
      return true;
    });
  }


  get editorialesPaginadas() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.editorialesFiltradas.slice(inicio, inicio + this.registrosPorPagina);
  }


  get totalPaginas() {
    return Math.ceil(this.editorialesFiltradas.length / this.registrosPorPagina) || 1;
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
    this.editorialActual = { nombre: '' };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(editorial: any) {
    this.editorialActual = { ...editorial };
    this.esEdicion = true;
    this.abrirModal();
  }

  private abrirModal() {
    const modalElement = document.getElementById('editorialModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  guardarEditorial() {
    if (!this.editorialActual.nombre || this.editorialActual.nombre.trim() === '') {
      Swal.fire('Atención', 'El nombre de la editorial es obligatorio', 'warning');
      return;
    }

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos de la Editorial?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
          this.http.put(`${this.apiUrl}/${this.editorialActual.code}`, this.editorialActual).subscribe(() => {
            this.notificarExito('Editorial modificada correctamente');
            this.cerrarModal();
            this.cargarEditoriales();
          });
        } else {
          this.http.post(this.apiUrl, this.editorialActual).subscribe(() => {
            this.notificarExito('Editorial registrada correctamente');
            this.cerrarModal();
            this.cargarEditoriales();
          });
        }
      }
    });
  }

  abrirConfirmacion(editorial: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar la Editorial?' : '¿Seguro de Habilitar la Editorial?';
    
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${editorial.code}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Editorial ${accion === 'baja' ? 'eliminada' : 'habilitada'} correctamente`);
          this.cargarEditoriales();
        });
      }
    });
  }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 3000, timerProgressBar: true });
  }

  cerrarModal() {
    const modalElement = document.getElementById('editorialModal');
    if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
  }
}