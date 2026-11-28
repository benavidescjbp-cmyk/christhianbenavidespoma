import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-textos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-textos.html',
  styleUrl: './gestion-textos.css'
})
export class GestionTextosComponent implements OnInit {
  private http = inject(HttpClient);
  
  private apiTextos = 'http://localhost:8080/api/textos';
  private apiAreas = 'http://localhost:8080/api/areas';
  private apiEditoriales = 'http://localhost:8080/api/editoriales';
  private apiTipos = 'http://localhost:8080/api/tipos';
  private apiAutores = 'http://localhost:8080/api/autores';

  
  textos: any[] = [];
  areas: any[] = [];
  editoriales: any[] = [];
  tipos: any[] = [];
  autoresDisponibles: any[] = [];


  filtroTitulo: string = '';
  filtroArea: string = '';
  filtroEditorial: string = '';
  filtroTipo: string = '';
  estadoFiltro: number = 1;


  textoActual: any = { autores: [], tipo: null, area: null, editorial: null, docum: null };
  esEdicion: boolean = false;


  tipoImpreso: any = null;
  tipoDigital: any = null;


  textoAImprimir: any = {};
  fechaHoy: Date = new Date();


  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.http.get<any[]>(this.apiTextos).subscribe(data => this.textos = data);
    this.http.get<any[]>(this.apiAreas).subscribe(data => this.areas = data.filter(a => a.estado === 1));
    this.http.get<any[]>(this.apiEditoriales).subscribe(data => this.editoriales = data.filter(e => e.estado === 1));
    this.http.get<any[]>(this.apiAutores).subscribe(data => this.autoresDisponibles = data.filter(a => a.estado === 1));
    
    this.http.get<any[]>(this.apiTipos).subscribe(data => {
      this.tipos = data.filter(t => t.estado === 1);
      this.tipoImpreso = this.tipos.find(t => t.sw === 0) || null;
      this.tipoDigital = this.tipos.find(t => t.sw === 1) || null;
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
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.textosFiltrados.slice(inicio, inicio + this.registrosPorPagina);
  }

 
  get totalPaginas() {
    return Math.ceil(this.textosFiltrados.length / this.registrosPorPagina) || 1;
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
    this.textoActual = { autores: [], tipo: null, area: null, editorial: null, docum: null };
    this.esEdicion = false;
    this.abrirModal();
  }

  abrirModalEditar(texto: any) {
    this.textoActual = JSON.parse(JSON.stringify(texto));
    if (!this.textoActual.autores) this.textoActual.autores = [];
    this.esEdicion = true;
    this.abrirModal();
  }

  private abrirModal() {
    const modalElement = document.getElementById('textoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  seleccionarTipo(tipo: any) {
    this.textoActual.tipo = tipo;
    if (tipo && tipo.sw === 0) this.textoActual.docum = null;
  }

  agregarFilaAutor() {
    this.textoActual.autores.push({ coda: null });
  }

  eliminarFilaAutor(index: number) {
    this.textoActual.autores.splice(index, 1);
  }

  guardarTexto() {
    if (!this.textoActual.titulo || this.textoActual.titulo.trim() === '') {
      Swal.fire('Atención', 'El título es obligatorio', 'warning');
      return;
    }
    if (!this.textoActual.area || !this.textoActual.editorial || !this.textoActual.tipo) {
      Swal.fire('Atención', 'Debe seleccionar Área, Editorial y Tipo', 'warning');
      return;
    }


    this.textoActual.autores = this.textoActual.autores.filter((a: any) => a.coda !== null);

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los datos del Texto?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        if (this.esEdicion) {
          this.http.put(`${this.apiTextos}/${this.textoActual.codt}`, this.textoActual).subscribe(() => {
            this.notificarExito('Texto modificado correctamente');
            this.cerrarModal();
            this.cargarDatos();
          });
        } else {
          this.http.post(this.apiTextos, this.textoActual).subscribe(() => {
            this.notificarExito('Texto registrado correctamente');
            this.cerrarModal();
            this.cargarDatos();
          });
        }
      }
    });
  }

  abrirConfirmacion(texto: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Texto?' : '¿Seguro de Habilitar el Texto?';
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiTextos}/${texto.codt}/${accion}`, {}, { responseType: 'text' }).subscribe(() => {
          this.notificarExito(`Texto ${accion === 'baja' ? 'eliminado' : 'habilitado'} correctamente`);
          this.cargarDatos();
        });
      }
    });
  }


  abrirReporte(texto: any) {
    this.textoAImprimir = texto;
    this.fechaHoy = new Date();
    const modalElement = document.getElementById('reporteTextoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  imprimirNavegador() {
    window.print();
  }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 3000, timerProgressBar: true });
  }

  cerrarModal() {
    const modalElement = document.getElementById('textoModal');
    if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
  }
}