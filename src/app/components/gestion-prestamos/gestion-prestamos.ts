import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-prestamos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-prestamos.html',
  styleUrl: './gestion-prestamos.css'
})
export class GestionPrestamosComponent implements OnInit {
  private http = inject(HttpClient);
  
  private apiPrestamos = 'http://localhost:8080/api/prestamos';
  private apiPersonas = 'http://localhost:8080/api/personas';
  private apiEjemplares = 'http://localhost:8080/api/ejemplares';

  prestamos: any[] = [];
  personas: any[] = [];
  ejemplaresLibres: any[] = [];
  
  prestamoSeleccionado: any = null;


  filtroFechaIni: string = '';
  filtroFechaFin: string = '';
  filtroEstudiante: string = '';
  estadoFiltro: number = 1;

  
  paginaActual: number = 1;
  registrosPorPagina: number = 15; 


  nuevoPrestamo: any = {
    fecha: new Date().toISOString().split('T')[0],
    fini: new Date().toISOString().split('T')[0],
    ffin: new Date().toISOString().split('T')[0],
    tipopres: 2,
    ci: null,
    detalles: []
  };


  prestamoAImprimir: any = {};
  fechaHoy: Date = new Date();

  ngOnInit() {
    this.cargarPrestamos();
    this.cargarDatosModal();
  }

  cargarPrestamos() {
    this.http.get<any[]>(this.apiPrestamos).subscribe({
      next: (data) => this.prestamos = data,
      error: (err) => console.error("Error al cargar préstamos", err)
    });
  }

  cargarDatosModal() {
    this.http.get<any[]>(this.apiPersonas).subscribe(data => {
      this.personas = data.filter(p => p.dato && p.dato.ci && p.estado === 1);
    });

    this.http.get<any[]>(this.apiEjemplares).subscribe(data => {
      this.ejemplaresLibres = data.filter(e => e.disponible === 'L' && e.estado === 1);
    });
  }

  getNombreEstudiante(ci: any): string {
    if (!ci) return 'Sin asignar';
    const persona = this.personas.find(p => p.dato && p.dato.ci === ci);
    return persona ? `${persona.ap} ${persona.am}, ${persona.nombre}` : `CI: ${ci}`;
  }


  get prestamosFiltrados() {
    return this.prestamos.filter(p => {
      if (this.estadoFiltro === 1 && p.estado !== 1) return false;
      if (this.estadoFiltro === 0 && p.estado !== 0) return false;

      if (this.filtroFechaIni && p.fecha < this.filtroFechaIni) return false;
      if (this.filtroFechaFin && p.fecha > this.filtroFechaFin) return false;

      if (this.filtroEstudiante.trim() !== '') {
        const nombre = this.getNombreEstudiante(p.ci).toLowerCase();
        if (!nombre.includes(this.filtroEstudiante.toLowerCase())) return false;
      }
      return true;
    });
  }

  get prestamosPaginados() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.prestamosFiltrados.slice(inicio, inicio + this.registrosPorPagina);
  }

  get totalPaginas() { return Math.ceil(this.prestamosFiltrados.length / this.registrosPorPagina) || 1; }
  get paginasArray() { return Array.from({ length: this.totalPaginas }, (_, i) => i + 1); }
  cambiarPagina(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginas) this.paginaActual = pagina; }
  resetearPagina() { this.paginaActual = 1; }

  seleccionarPrestamo(prestamo: any) {
    this.prestamoSeleccionado = prestamo;
  }


  abrirModalCrear() {
    this.nuevoPrestamo = {
      fecha: new Date().toISOString().split('T')[0],
      fini: new Date().toISOString().split('T')[0],
      ffin: new Date().toISOString().split('T')[0],
      tipopres: 2,
      ci: null,
      detalles: []
    };
    this.agregarFilaEjemplar();
    
    const modalElement = document.getElementById('prestamoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  agregarFilaEjemplar() {
    this.nuevoPrestamo.detalles.push({ codinv: null });
  }

  eliminarFilaEjemplar(index: number) {
    this.nuevoPrestamo.detalles.splice(index, 1);
  }

    guardarPrestamo() {
  
    if (!this.nuevoPrestamo.ci) {
      Swal.fire('Atención', 'Debe seleccionar un Estudiante', 'warning');
      return;
    }


    const estudianteSeleccionado = this.personas.find(p => p.dato && p.dato.ci === this.nuevoPrestamo.ci);
    if (estudianteSeleccionado && estudianteSeleccionado.usuario) {
      this.nuevoPrestamo.login = estudianteSeleccionado.usuario.login;
    } else {
      Swal.fire('Atención', 'El estudiante seleccionado no tiene un usuario asignado en el sistema.', 'warning');
      return;
    }


    const detallesValidos = this.nuevoPrestamo.detalles.filter((d: any) => d.codinv !== null);
    
    if (detallesValidos.length === 0) {
      Swal.fire('Atención', 'Debe agregar al menos un ejemplar', 'warning');
      return;
    }
    

    this.nuevoPrestamo.detalles = detallesValidos;


    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de registrar el Préstamo?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.post(this.apiPrestamos, this.nuevoPrestamo).subscribe({
          next: () => {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Préstamo registrado correctamente', showConfirmButton: false, timer: 3000, timerProgressBar: true });
            const modalElement = document.getElementById('prestamoModal');
            if (modalElement) bootstrap.Modal.getInstance(modalElement)?.hide();
            this.cargarPrestamos();
            this.cargarDatosModal(); 
          },
          error: (err: any) => {
            let mensaje = typeof err.error === 'string' ? err.error : "Error al registrar el préstamo";
            Swal.fire('Error', mensaje, 'error');
          }
        });
      }
    });
  }

  abrirConfirmacion(prestamo: any, accion: string) {
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar el Préstamo?' : '¿Seguro de Habilitar el Préstamo?';
    
    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiPrestamos}/${prestamo.codp}/${accion}`, {}, { responseType: 'text' }).subscribe({
          next: () => {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Préstamo ${accion === 'baja' ? 'eliminado' : 'habilitado'}`, showConfirmButton: false, timer: 3000 });
            this.cargarPrestamos();
            this.cargarDatosModal();
            this.prestamoSeleccionado = null;
          },
          error: (err: any) => {
            let msg = typeof err.error === 'string' ? err.error : 'Error al actualizar el estado';
            Swal.fire('Error', msg, 'error');
          }
        });
      }
    });
  }

  abrirReporte(prestamo: any) {
    this.prestamoAImprimir = prestamo;
    this.fechaHoy = new Date();
    const modalElement = document.getElementById('reportePrestamoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  imprimirNavegador() {
    window.print();
  }
}