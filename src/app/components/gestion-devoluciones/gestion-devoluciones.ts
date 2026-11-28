import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-gestion-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-devoluciones.html',
  styleUrl: './gestion-devoluciones.css'
})
export class GestionDevolucionesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiPrestamos = 'http://localhost:8080/api/prestamos';
  private apiDevoluciones = 'http://localhost:8080/api/devoluciones';
  private apiPersonas = 'http://localhost:8080/api/personas';

  prestamos: any[] = [];
  personas: any[] = [];
  prestamoSeleccionado: any = null;
  librosADevolver: number[] = []; 


  filtroFechaIni: string = '';
  filtroFechaFin: string = '';
  filtroEstudiante: string = '';
  filtroNroPrestamo: string = '';
  estadoFiltro: number = 1; 


  paginaActual: number = 1;
  registrosPorPagina: number = 15; 

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {

    this.http.get<any[]>(this.apiPrestamos).subscribe(data => {
      this.prestamos = data;
    });

    this.http.get<any[]>(this.apiPersonas).subscribe(data => {
      this.personas = data;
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

      if (this.filtroNroPrestamo.trim() !== '') {
        if (p.codp.toString() !== this.filtroNroPrestamo) return false;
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
    this.librosADevolver = []; 
  }

  toggleLibro(codinv: number) {
    const index = this.librosADevolver.indexOf(codinv);
    if (index > -1) {
      this.librosADevolver.splice(index, 1);
    } else {
      this.librosADevolver.push(codinv);
    }
  }

  todosDevueltos(): boolean {
    if (!this.prestamoSeleccionado || !this.prestamoSeleccionado.detalles) return false;
    if (this.prestamoSeleccionado.detalles.length === 0) return false;
    return this.prestamoSeleccionado.detalles.every((d: any) => d.estado === 0);
  }

  hayPendientes(): boolean {
    if (!this.prestamoSeleccionado || !this.prestamoSeleccionado.detalles) return false;
    return this.prestamoSeleccionado.detalles.some((d: any) => d.estado === 1);
  }


  guardarDevolucion() {
    if (!this.prestamoSeleccionado) {
      Swal.fire('Atención', 'Seleccione un préstamo de la lista superior', 'warning');
      return;
    }
    if (this.librosADevolver.length === 0) {
      Swal.fire('Atención', 'Marque al menos un ejemplar para devolver', 'warning');
      return;
    }

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de guardar los Ejemplares Devueltos?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0078d7',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        const devolucion = {
          fecha: new Date().toISOString().split('T')[0],
          codp: this.prestamoSeleccionado.codp,
          login: localStorage.getItem('login') || 'admin',
          detalles: this.librosADevolver.map(codinv => ({ codinv }))
        };

        this.http.post(this.apiDevoluciones, devolucion).subscribe({
          next: () => {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Devolución registrada correctamente', showConfirmButton: false, timer: 3000 });
            this.cargarDatos(); 
            this.prestamoSeleccionado = null; 
            this.librosADevolver = [];
          },
          error: (err) => {
            Swal.fire('Error', err.error || 'No se pudo guardar la devolución', 'error');
          }
        });
      }
    });
  }
}