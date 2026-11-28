import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-gestion-anulacion-devoluciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-anulacion-devoluciones.html',
  styleUrl: './gestion-anulacion-devoluciones.css'
})
export class GestionAnulacionDevolucionesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiDevoluciones = 'http://localhost:8080/api/devoluciones';
  private apiPersonas = 'http://localhost:8080/api/personas';
  private apiPrestamos = 'http://localhost:8080/api/prestamos';

  devoluciones: any[] = [];
  personas: any[] = [];
  prestamos: any[] = [];
  
  devolucionSeleccionada: any = null;

  filtroFechaIni: string = '';
  filtroFechaFin: string = '';
  filtroEstudiante: string = '';
  estadoFiltro: number = 1; 

  
  paginaActual: number = 1;
  registrosPorPagina: number = 15; 

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.http.get<any[]>(this.apiDevoluciones).subscribe(data => this.devoluciones = data);
    this.http.get<any[]>(this.apiPersonas).subscribe(data => this.personas = data);
    this.http.get<any[]>(this.apiPrestamos).subscribe(data => this.prestamos = data);
  }

  getNombreEstudiante(codp: number): string {
    if (!codp) return 'Desconocido';
    const prestamo = this.prestamos.find(p => p.codp === codp);
    if (!prestamo || !prestamo.ci) return `Préstamo #${codp}`;
    
    const persona = this.personas.find(p => p.dato && p.dato.ci === prestamo.ci);
    return persona ? `${persona.ap} ${persona.am}, ${persona.nombre}` : `CI: ${prestamo.ci}`;
  }

 
  get devolucionesFiltradas() {
    return this.devoluciones.filter(d => {
      if (this.estadoFiltro === 1 && d.estado !== 1) return false;
      if (this.estadoFiltro === 0 && d.estado !== 0) return false;

      if (this.filtroFechaIni && d.fecha < this.filtroFechaIni) return false;
      if (this.filtroFechaFin && d.fecha > this.filtroFechaFin) return false;

      if (this.filtroEstudiante.trim() !== '') {
        const nombre = this.getNombreEstudiante(d.codp).toLowerCase();
        if (!nombre.includes(this.filtroEstudiante.toLowerCase())) return false;
      }
      return true;
    });
  }

  get devolucionesPaginadas() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.devolucionesFiltradas.slice(inicio, inicio + this.registrosPorPagina);
  }

  get totalPaginas() { return Math.ceil(this.devolucionesFiltradas.length / this.registrosPorPagina) || 1; }
  get paginasArray() { return Array.from({ length: this.totalPaginas }, (_, i) => i + 1); }
  cambiarPagina(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginas) this.paginaActual = pagina; }
  resetearPagina() { this.paginaActual = 1; }

  seleccionarDevolucion(d: any) {
    this.devolucionSeleccionada = d;
  }

 
  anularDevolucion() {
    if (!this.devolucionSeleccionada) return;

    Swal.fire({
      title: 'Confirmación',
      text: '¿Seguro de Anular esta Devolución? Los ejemplares volverán a estar Prestados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33', 
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.http.put(`${this.apiDevoluciones}/${this.devolucionSeleccionada.codd}/baja`, {}, { responseType: 'text' }).subscribe({
          next: () => {
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Devolución anulada correctamente', showConfirmButton: false, timer: 3000 });
            this.cargarDatos(); 
            this.devolucionSeleccionada = null;
          },
          error: (err) => {
            Swal.fire('Error', err.error || 'No se pudo anular la devolución', 'error');
          }
        });
      }
    });
  }
}