import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asignar-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './asignar-procesos.html',
  styleUrl: './asignar-procesos.css'
})
export class AsignarProcesosComponent implements OnInit {
  private http = inject(HttpClient);
  private apiMenus = 'http://localhost:8080/api/menus';
  private apiAsignacion = 'http://localhost:8080/api/asignacion-procesos';

  menus: any[] = [];
  procesos: any[] = [];
  procesosAsignados: number[] = []; 

  menuSeleccionado: any = null;
  filtroMenu: string = '';
  filtroProceso: string = '';
  filtroEstado: number = 2; 

  paginaMenus: number = 1;
  registrosPorPaginaMenus: number = 10;

  paginaProcesos: number = 1;
  registrosPorPaginaProcesos: number = 10;

  ngOnInit() {
    this.cargarMenus();
    this.cargarProcesos();
  }

  cargarMenus() {
    this.http.get<any[]>(this.apiMenus).subscribe(data => {
      this.menus = data.filter(m => m.estado === 1);
    });
  }

  cargarProcesos() {
    this.http.get<any[]>(`${this.apiAsignacion}/procesos`).subscribe(data => {
      this.procesos = data;
    });
  }

  seleccionarMenu(menu: any) {
    this.menuSeleccionado = menu;
    this.filtroEstado = 2;
    
    this.http.get<number[]>(`${this.apiAsignacion}/menu/${menu.codm}`).subscribe(asignados => {
      this.procesosAsignados = asignados;
    });
  }

  estaAsignado(codp: number): boolean {
    return this.procesosAsignados.includes(codp);
  }

  toggleProceso(codp: number) {
    if (!this.menuSeleccionado) return;

    if (this.estaAsignado(codp)) {
      this.http.delete(`${this.apiAsignacion}/quitar/${this.menuSeleccionado.codm}/${codp}`).subscribe(() => {
        this.procesosAsignados = this.procesosAsignados.filter(id => id !== codp);
        this.notificarExito('Proceso removido');
      });
    } else {
      this.http.post(`${this.apiAsignacion}/asignar/${this.menuSeleccionado.codm}/${codp}`, {}).subscribe(() => {
        this.procesosAsignados.push(codp);
        this.notificarExito('Proceso asignado');
      });
    }
  }


  get menusFiltrados() {
    return this.menus.filter(m => {
      if (this.filtroMenu && !m.nombre.toLowerCase().includes(this.filtroMenu.toLowerCase())) return false;
      return true;
    });
  }

  get menusPaginados() {
    const inicio = (this.paginaMenus - 1) * this.registrosPorPaginaMenus;
    return this.menusFiltrados.slice(inicio, inicio + this.registrosPorPaginaMenus);
  }

  get totalPaginasMenus() { return Math.ceil(this.menusFiltrados.length / this.registrosPorPaginaMenus); }
  get paginasMenusArray() { return Array.from({ length: this.totalPaginasMenus }, (_, i) => i + 1); }
  cambiarPaginaMenus(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasMenus) this.paginaMenus = pagina; }
  resetearPaginaMenus() { this.paginaMenus = 1; }


  get procesosFiltrados() {
    return this.procesos.filter(p => {
      if (this.filtroProceso && !p.nombre.toLowerCase().includes(this.filtroProceso.toLowerCase())) return false;
      
      const asignado = this.estaAsignado(p.codp);
      if (this.filtroEstado === 1 && !asignado) return false;
      if (this.filtroEstado === 0 && asignado) return false;

      return true;
    });
  }

  get procesosPaginados() {
    const inicio = (this.paginaProcesos - 1) * this.registrosPorPaginaProcesos;
    return this.procesosFiltrados.slice(inicio, inicio + this.registrosPorPaginaProcesos);
  }

  get totalPaginasProcesos() { return Math.ceil(this.procesosFiltrados.length / this.registrosPorPaginaProcesos); }
  get paginasProcesosArray() { return Array.from({ length: this.totalPaginasProcesos }, (_, i) => i + 1); }
  cambiarPaginaProcesos(pagina: number) { if (pagina >= 1 && pagina <= this.totalPaginasProcesos) this.paginaProcesos = pagina; }
  resetearPaginaProcesos() { this.paginaProcesos = 1; }

  notificarExito(mensaje: string) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: mensaje, showConfirmButton: false, timer: 1500 });
  }
}