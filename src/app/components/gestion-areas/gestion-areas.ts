import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-areas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-areas.html',
  styleUrl: './gestion-areas.css'
})
export class GestionAreasComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/areas';
  
  areas: any[] = [];
  filtro: string = '';
  estadoFiltro: number = 1; 

  areaActual: any = { coda: null, nombre: '' };
  esEdicion: boolean = false;

    paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarAreas();
  }

  cargarAreas() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.areas = data,
      error: (err) => console.error(err)
    });
  }

  get areasFiltradas() {
    return this.areas.filter(a => {
      if (this.estadoFiltro === 1 && a.estado !== 1) return false;
      if (this.estadoFiltro === 0 && a.estado !== 0) return false;
      if (this.filtro.trim() !== '') {
        if (!a.nombre.toLowerCase().includes(this.filtro.toLowerCase())) return false;
      }
      return true;
    });
  }

  get areasPaginadas() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    const fin = inicio + this.registrosPorPagina;
    return this.areasFiltradas.slice(inicio, fin);
  }

  get totalPaginas() {
    return Math.ceil(this.areasFiltradas.length / this.registrosPorPagina);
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
    this.areaActual = { nombre: '' };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(area: any) {
    this.areaActual = { ...area }; // Copia
    this.esEdicion = true;
    this.abrirModal();
  }

  private abrirModal() {
    const modalElement = document.getElementById('areaModal');
    if (modalElement) {
      const modal = new bootstrap.Modal(modalElement);
      modal.show();
    }
  }

  guardarArea() {
    if (!this.areaActual.nombre || this.areaActual.nombre.trim() === '') {
      Swal.fire('Atención', 'El nombre del área es obligatorio', 'warning');
      return;
    }

    
    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos del Área?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
       
          this.http.put(`${this.apiUrl}/${this.areaActual.coda}`, this.areaActual).subscribe(() => {
            this.notificarExito('Área modificada correctamente');
            this.cerrarModal();
            this.cargarAreas();
          });
        } else {
   
          this.http.post(this.apiUrl, this.areaActual).subscribe(() => {
            this.notificarExito('Área registrada correctamente');
            this.cerrarModal();
            this.cargarAreas();
          });
        }
      }
    });
  }

  abrirConfirmacion(area: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Área?' : '¿Seguro de Habilitar el Área?';
    
    Swal.fire({
      title: 'Confirmación',
      text: mensaje,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${area.coda}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Área ${accion === 'baja' ? 'eliminada' : 'habilitada'} correctamente`);
          this.cargarAreas();
        });
      }
    });
  }

  notificarExito(mensaje: string) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: mensaje,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true
    });
  }

  cerrarModal() {
    const modalElement = document.getElementById('areaModal');
    if (modalElement) {
      bootstrap.Modal.getInstance(modalElement)?.hide();
    }
  }
}