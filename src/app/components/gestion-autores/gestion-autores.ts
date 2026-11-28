import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-autores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-autores.html',
  styleUrl: './gestion-autores.css'
})
export class GestionAutoresComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/autores';
  
  autores: any[] = [];
  filtro: string = '';
  estadoFiltro: number = 1; 

  autorActual: any = { coda: null, nombre: '', ap: '', am: '', genero: 'M' };
  esEdicion: boolean = false;


  autorAImprimir: any = {};
  fechaHoy: Date = new Date();


  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarAutores();
  }

  cargarAutores() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.autores = data,
      error: (err) => console.error(err)
    });
  }

 
  get autoresFiltrados() {
    return this.autores.filter(a => {
      if (this.estadoFiltro === 1 && a.estado !== 1) return false;
      if (this.estadoFiltro === 0 && a.estado !== 0) return false;
      if (this.filtro.trim() !== '') {
        const nombreCompleto = `${a.nombre} ${a.ap} ${a.am}`.toLowerCase();
        if (!nombreCompleto.includes(this.filtro.toLowerCase())) return false;
      }
      return true;
    });
  }


  get autoresPaginados() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.autoresFiltrados.slice(inicio, inicio + this.registrosPorPagina);
  }


  get totalPaginas() {
    return Math.ceil(this.autoresFiltrados.length / this.registrosPorPagina) || 1;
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
    this.autorActual = { nombre: '', ap: '', am: '', genero: 'M' };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(autor: any) {
    this.autorActual = { ...autor };
    this.esEdicion = true;
    this.abrirModal();
  }

  private abrirModal() {
    const modalElement = document.getElementById('autorModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  guardarAutor() {
  
    if (!this.autorActual.nombre || this.autorActual.nombre.trim() === '') {
      Swal.fire('Atención', 'El Nombre es obligatorio', 'warning');
      return;
    }
    if (!this.autorActual.ap || this.autorActual.ap.trim() === '') {
      Swal.fire('Atención', 'El Apellido Paterno es obligatorio', 'warning');
      return;
    }
    if (!this.autorActual.am || this.autorActual.am.trim() === '') {
      Swal.fire('Atención', 'El Apellido Materno es obligatorio', 'warning');
      return;
    }

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos del Autor?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
          this.http.put(`${this.apiUrl}/${this.autorActual.coda}`, this.autorActual).subscribe(() => {
            this.notificarExito('Autor modificado correctamente');
            this.cerrarModal();
            this.cargarAutores();
          });
        } else {
          this.http.post(this.apiUrl, this.autorActual).subscribe(() => {
            this.notificarExito('Autor registrado correctamente');
            this.cerrarModal();
            this.cargarAutores();
          });
        }
      }
    });
  }

  abrirConfirmacion(autor: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Autor?' : '¿Seguro de Habilitar el Autor?';
    
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiUrl}/${autor.coda}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Autor ${accion === 'baja' ? 'eliminado' : 'habilitado'} correctamente`);
          this.cargarAutores();
        });
      }
    });
  }


  abrirReporte(autor: any) {
    this.autorAImprimir = autor;
    this.fechaHoy = new Date();
    const modalElement = document.getElementById('reporteAutorModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  imprimirNavegador() {
    window.print();
  }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 3000, timerProgressBar: true });
  }

  cerrarModal() {
    const modalElement = document.getElementById('autorModal');
    if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
  }
}