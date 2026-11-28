import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-ejemplares.html',
  styleUrl: './gestion-ejemplares.css'
})
export class GestionEjemplaresComponent implements OnInit {
  private http = inject(HttpClient);
  private apiTextos = 'http://localhost:8080/api/textos';
  private apiEjemplares = 'http://localhost:8080/api/ejemplares';
  private apiAreas = 'http://localhost:8080/api/areas';
  private apiEditoriales = 'http://localhost:8080/api/editoriales';
  private apiTipos = 'http://localhost:8080/api/tipos';

 
  textos: any[] = [];
  ejemplares: any[] = [];
  areas: any[] = [];
  editoriales: any[] = [];
  tipos: any[] = [];
  
  textoSeleccionado: any = null;

  
  filtroTitulo: string = '';
  filtroArea: string = '';
  filtroEditorial: string = '';
  filtroTipo: string = '';
  estadoFiltro: number = 1;

  estadoFiltroEjemplar: number = 1;

  paginaTextos: number = 1;
  registrosPorPaginaTextos: number = 5; 

 
  paginaEjemplares: number = 1;
  registrosPorPaginaEjemplares: number = 5; 


  nuevoEjemplar: any = { codinv: null };
  ejemplarAEditar: any = { codinvAntiguo: null, codinvNuevo: null };

  ngOnInit() {
    this.cargarTextos();
    this.cargarCombos();
  }

  cargarCombos() {
    this.http.get<any[]>(this.apiAreas).subscribe(data => this.areas = data.filter(a => a.estado === 1));
    this.http.get<any[]>(this.apiEditoriales).subscribe(data => this.editoriales = data.filter(e => e.estado === 1));
    this.http.get<any[]>(this.apiTipos).subscribe(data => this.tipos = data.filter(t => t.estado === 1));
  }

  cargarTextos() {
    this.http.get<any[]>(this.apiTextos).subscribe(data => {
      this.textos = data;
    });
  }

  seleccionarTexto(texto: any) {
    this.textoSeleccionado = texto;
    this.paginaEjemplares = 1; 
    this.cargarEjemplaresDelTexto(texto.codt);
  }

  cargarEjemplaresDelTexto(codt: number) {
    this.http.get<any[]>(`${this.apiEjemplares}/texto/${codt}`).subscribe(data => {
      this.ejemplares = data;
    });
  }


  get textosFiltrados() {
    return this.textos.filter(t => {
      if (this.estadoFiltro === 1 && t.estado !== 1) return false;
      if (this.estadoFiltro === 0 && t.estado !== 0) return false;
      if (this.filtroTitulo && !t.titulo.toLowerCase().includes(this.filtroTitulo.toLowerCase())) return false;
      if (this.filtroArea && t.area?.coda != this.filtroArea) return false;
      if (this.filtroEditorial && t.editorial?.code != this.filtroEditorial) return false;
      if (this.filtroTipo && t.tipo?.codtipo != this.filtroTipo) return false;
      return true;
    });
  }

  get textosPaginados() {
    const inicio = (this.paginaTextos - 1) * this.registrosPorPaginaTextos;
    return this.textosFiltrados.slice(inicio, inicio + this.registrosPorPaginaTextos);
  }

  get totalPaginasTextos() { return Math.ceil(this.textosFiltrados.length / this.registrosPorPaginaTextos) || 1; }
  get paginasTextosArray() { return Array.from({ length: this.totalPaginasTextos }, (_, i) => i + 1); }
  cambiarPaginaTextos(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasTextos) this.paginaTextos = pagina; }
  resetearPaginaTextos() { this.paginaTextos = 1; }


  get ejemplaresFiltrados() {
    return this.ejemplares.filter(e => {
      if (this.estadoFiltroEjemplar === 1 && e.estado !== 1) return false;
      if (this.estadoFiltroEjemplar === 0 && e.estado !== 0) return false;
      return true;
    });
  }

  get ejemplaresPaginados() {
    const inicio = (this.paginaEjemplares - 1) * this.registrosPorPaginaEjemplares;
    return this.ejemplaresFiltrados.slice(inicio, inicio + this.registrosPorPaginaEjemplares);
  }

  get totalPaginasEjemplares() { return Math.ceil(this.ejemplaresFiltrados.length / this.registrosPorPaginaEjemplares) || 1; }
  get paginasEjemplaresArray() { return Array.from({ length: this.totalPaginasEjemplares }, (_, i) => i + 1); }
  cambiarPaginaEjemplares(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasEjemplares) this.paginaEjemplares = pagina; }
  resetearPaginaEjemplares() { this.paginaEjemplares = 1; }

  abrirModalCrear() {
    if (!this.textoSeleccionado) {
      Swal.fire('Atención', 'Debe seleccionar un Texto de la lista superior primero.', 'warning');
      return;
    }
    this.nuevoEjemplar = { codinv: null };
    const modalElement = document.getElementById('ejemplarModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  guardarEjemplar() {
    if (!this.nuevoEjemplar.codinv) {
      Swal.fire('Atención', 'El Nro. de Inventario es obligatorio', 'warning');
      return;
    }
    this.nuevoEjemplar.texto = this.textoSeleccionado;

    this.http.post(this.apiEjemplares, this.nuevoEjemplar).subscribe({
      next: () => {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Ejemplar registrado', showConfirmButton: false, timer: 3000 });
        const modalElement = document.getElementById('ejemplarModal');
        if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
        this.cargarEjemplaresDelTexto(this.textoSeleccionado.codt);
      },
      error: () => Swal.fire('Error', 'No se pudo guardar. Verifique que el Nro. Inventario no esté duplicado.', 'error')
    });
  }

  abrirModalEditarEjemplar(ejemplar: any) {
    this.ejemplarAEditar = { codinvAntiguo: ejemplar.codinv, codinvNuevo: ejemplar.codinv };
    const modalElement = document.getElementById('modificarEjemplarModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  modificarEjemplar() {
    if (!this.ejemplarAEditar.codinvNuevo) {
      Swal.fire('Atención', 'Debe ingresar el nuevo Nro. de Inventario', 'warning');
      return;
    }
    if (this.ejemplarAEditar.codinvAntiguo === this.ejemplarAEditar.codinvNuevo) {
      Swal.fire('Atención', 'El nuevo número es igual al anterior.', 'info');
      return;
    }

    Swal.fire({
      title: 'Confirmación', text: '¿Seguro de Modificar los datos del Ejemplar?', icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        const payload = { codinv: this.ejemplarAEditar.codinvNuevo };
        this.http.put(`${this.apiEjemplares}/${this.ejemplarAEditar.codinvAntiguo}/modificar-inventario`, payload, { responseType: 'text' }).subscribe({
          next: () => {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Ejemplar modificado', showConfirmButton: false, timer: 3000 });
            const modalElement = document.getElementById('modificarEjemplarModal');
            if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
            this.cargarEjemplaresDelTexto(this.textoSeleccionado.codt);
          },
          error: (err) => Swal.fire('Error', err.error || 'Error al modificar', 'error')
        });
      }
    });
  }

  abrirConfirmacion(ejemplar: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Ejemplar?' : '¿Seguro de Habilitar el Ejemplar?';
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiEjemplares}/${ejemplar.codinv}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Ejemplar ${accion === 'baja' ? 'eliminado' : 'habilitado'}`, showConfirmButton: false, timer: 3000 });
          this.cargarEjemplaresDelTexto(this.textoSeleccionado.codt);
        });
      }
    });
  }
}