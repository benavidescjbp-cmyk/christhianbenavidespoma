import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

declare var bootstrap: any;

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-usuarios.html',
  styleUrl: './gestion-usuarios.css'
})
export class GestionUsuariosComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/personas';
  
  personas: any[] = [];
  filtro: string = '';
  tipoPersonal: string = 'Todos'; 
  estadoFiltro: number = 1; 


  nuevaPersona: any = {
    nombre: '', ap: '', am: '', genero: 'M', tipoper: 'P', estado: 1, foto: null,
    dato: { ci: null }, telefonos: [{ numero: '' }]
  };
  archivoSeleccionado: File | null = null;
  nombreArchivo: string = '';


  personaEditando: any = { telefonos: [], dato: { ci: null } };
  archivoSeleccionadoEdicion: File | null = null;
  nombreArchivoEdicion: string = '';


  personaSeleccionada: any = null;
  accionEstado: string = ''; 


  personaAcceso: any = {};
  loginAsignado: string = '';
  passAsignado: string = '';
  passRepetido: string = '';


  personaAImprimir: any = {};
  fechaHoy: Date = new Date();


  paginaActual: number = 1;
  registrosPorPagina: number = 10;

  ngOnInit() {
    this.cargarPersonas();
  }

  cargarPersonas() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => this.personas = data,
      error: (err) => console.error(err)
    });
  }

  get personasFiltradas() {
    return this.personas.filter(p => {
      const estadoReal = p.estado === null || p.estado === undefined ? 1 : p.estado;
      if (this.estadoFiltro === 1 && estadoReal !== 1) return false;
      if (this.estadoFiltro === 0 && estadoReal !== 0) return false;
      if (this.tipoPersonal !== 'Todos' && p.tipoper !== this.tipoPersonal) return false;
      if (this.filtro.trim() !== '') {
        const busqueda = this.filtro.toLowerCase();
        const nombreCompleto = `${p.nombre} ${p.ap} ${p.am}`.toLowerCase();
        if (!nombreCompleto.includes(busqueda)) return false;
      }
      return true;
    });
  }

  get personasPaginadas() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    return this.personasFiltradas.slice(inicio, inicio + this.registrosPorPagina);
  }

get totalPaginas() {
    return Math.ceil(this.personasFiltradas.length / this.registrosPorPagina) || 1;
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

 
  onFileSelectedNuevaPersona(event: any) {
    const file: File = event.target.files[0];
    if (file) { this.archivoSeleccionado = file; this.nombreArchivo = file.name; }
  }

  agregarTelefono() { this.nuevaPersona.telefonos.push({ numero: '' }); }
  eliminarTelefono(index: number) { this.nuevaPersona.telefonos.splice(index, 1); }

  ejecutarGuardado() {
    if (!this.nuevaPersona.nombre) { Swal.fire('Atención', 'El nombre es obligatorio', 'warning'); return; }

    const personaAEnviar: any = {
      nombre: this.nuevaPersona.nombre, ap: this.nuevaPersona.ap, am: this.nuevaPersona.am,
      genero: this.nuevaPersona.genero, tipoper: this.nuevaPersona.tipoper, estado: 1,
      foto: this.nombreArchivo || null
    };

    if (this.nuevaPersona.dato && this.nuevaPersona.dato.ci) {
      personaAEnviar.dato = { ci: this.nuevaPersona.dato.ci };
    } else {
      personaAEnviar.dato = null;
    }

    const telefonosValidos = this.nuevaPersona.telefonos.map((t: any) => t.numero).filter((n: string) => n && n.trim() !== '');
    personaAEnviar.telefonos = telefonosValidos;

    this.http.post(this.apiUrl, personaAEnviar).subscribe({
      next: (res: any) => {
        if (this.archivoSeleccionado && res.codper) {
          this.subirFotoFisica(this.archivoSeleccionado, res.codper);
        } else {
          this.finalizarGuardado();
        }
      },
      error: (err) => {
        let mensajeError = typeof err.error === 'string' ? err.error : "Error al guardar";
        Swal.fire('Error', mensajeError, 'error');
      }
    });
  }

  subirFotoFisica(file: File, codper: number) {
    const formData = new FormData();
    formData.append('file', file);
    this.http.post('http://localhost:8080/api/personas/subir-foto/' + codper, formData).subscribe({
      next: () => this.finalizarGuardado(),
      error: () => this.finalizarGuardado()
    });
  }

  finalizarGuardado() {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Persona registrada correctamente!', showConfirmButton: false, timer: 3000, timerProgressBar: true });
    this.cargarPersonas(); 
    this.limpiarFormulario();
    const modalNuevo = document.getElementById('nuevoUsuarioModal');
    if (modalNuevo) bootstrap.Modal.getInstance(modalNuevo)?.hide();
    const modalConfirm = document.getElementById('confirmacionModal');
    if (modalConfirm) bootstrap.Modal.getInstance(modalConfirm)?.hide();
  }

  limpiarFormulario() {
    this.nuevaPersona = { nombre: '', ap: '', am: '', genero: 'M', tipoper: 'P', estado: 1, foto: null, dato: { ci: null }, telefonos: [{ numero: '' }] };
    this.archivoSeleccionado = null; this.nombreArchivo = '';
  }


  abrirModalEditar(persona: any) {
    this.personaEditando = JSON.parse(JSON.stringify(persona));
    if (this.personaEditando.telefonos) {
      this.personaEditando.telefonos = this.personaEditando.telefonos.map((t: any) => typeof t === 'string' ? { numero: t } : t);
    } else {
      this.personaEditando.telefonos = [];
    }
    if (!this.personaEditando.dato) this.personaEditando.dato = { ci: null };
    this.archivoSeleccionadoEdicion = null; this.nombreArchivoEdicion = '';

    const modalElement = document.getElementById('editarUsuarioModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  onFileSelectedEdicion(event: any) {
    const file: File = event.target.files[0];
    if (file) { this.archivoSeleccionadoEdicion = file; this.nombreArchivoEdicion = file.name; }
  }

  agregarTelefonoEdicion() { this.personaEditando.telefonos.push({ numero: '' }); }
  eliminarTelefonoEdicion(index: number) { this.personaEditando.telefonos.splice(index, 1); }

  ejecutarEdicion() {
    const telefonosValidos = this.personaEditando.telefonos.map((t: any) => t.numero).filter((n: string) => n && n.trim() !== '');
    const personaAEnviar = {
      nombre: this.personaEditando.nombre, ap: this.personaEditando.ap, am: this.personaEditando.am,
      genero: this.personaEditando.genero, tipoper: this.personaEditando.tipoper,
      dato: this.personaEditando.dato ? { ci: this.personaEditando.dato.ci } : null, telefonos: telefonosValidos
    };

    this.http.put(`${this.apiUrl}/${this.personaEditando.codper}`, personaAEnviar).subscribe({
      next: () => {
        if (this.archivoSeleccionadoEdicion) {
          this.subirFotoEdicion(this.archivoSeleccionadoEdicion, this.personaEditando.codper);
        } else {
          Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Datos modificados!', showConfirmButton: false, timer: 3000 });
          this.cargarPersonas();
          bootstrap.Modal.getInstance(document.getElementById('confirmacionEditarModal'))?.hide();
          bootstrap.Modal.getInstance(document.getElementById('editarUsuarioModal'))?.hide();
        }
      },
      error: (err) => Swal.fire('Error', typeof err.error === 'string' ? err.error : "Error al modificar", 'error')
    });
  }

  subirFotoEdicion(file: File, codper: number) {
    const formData = new FormData();
    formData.append('file', file);
    this.http.post('http://localhost:8080/api/personas/subir-foto/' + codper, formData).subscribe({
      next: () => {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Datos y foto modificados!', showConfirmButton: false, timer: 3000 });
        this.cargarPersonas();
        bootstrap.Modal.getInstance(document.getElementById('confirmacionEditarModal'))?.hide();
        bootstrap.Modal.getInstance(document.getElementById('editarUsuarioModal'))?.hide();
      },
      error: () => { this.cargarPersonas(); }
    });
  }


  abrirConfirmacion(persona: any, accion: string) {
    this.personaSeleccionada = persona;
    this.accionEstado = accion;
    const mensaje = accion === 'baja' ? '¿Seguro de Eliminar Datos de la Persona?' : '¿Seguro de Habilitar a la Persona?';

    Swal.fire({
      title: 'Confirmación', text: mensaje, icon: 'question',
      showCancelButton: true, confirmButtonColor: '#0078d7', cancelButtonColor: '#6c757d',
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) this.ejecutarCambioEstado();
    });
  }

  ejecutarCambioEstado() {
    if (!this.personaSeleccionada) return;
    const url = `${this.apiUrl}/${this.personaSeleccionada.codper}/${this.accionEstado}`;
    this.http.put(url, {}, { responseType: 'text' }).subscribe({
      next: () => {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Persona ${this.accionEstado === 'baja' ? 'eliminada' : 'habilitada'}`, showConfirmButton: false, timer: 3000 });
        this.cargarPersonas(); 
      },
      error: (err) => Swal.fire('Error', typeof err.error === 'string' ? err.error : 'Error al actualizar', 'error')
    });
  }

  abrirModalAcceso(persona: any) {
    this.personaAcceso = persona;
    this.loginAsignado = persona.usuario ? persona.usuario.login : '';
    this.passAsignado = ''; this.passRepetido = '';

    const modalElement = document.getElementById('accesoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  ejecutarGuardarAcceso() {
    if (!this.loginAsignado || !this.passAsignado) { Swal.fire('Atención', 'Debe llenar todos los campos.', 'warning'); return; }
    if (this.passAsignado !== this.passRepetido) { Swal.fire('Atención', 'Las contraseñas no coinciden.', 'warning'); return; }

    const datos = { login: this.loginAsignado, password: this.passAsignado, codper: this.personaAcceso.codper };

    this.http.post('http://localhost:8080/api/usuarios/asignar-acceso', datos, { responseType: 'text' }).subscribe({
      next: () => {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '¡Datos de acceso guardados!', showConfirmButton: false, timer: 3000 });
        this.cargarPersonas(); 
        bootstrap.Modal.getInstance(document.getElementById('accesoModal'))?.hide();
        bootstrap.Modal.getInstance(document.getElementById('confirmacionAccesoModal'))?.hide();
      },
      error: (err) => Swal.fire('Error', err.error || "No se pudo guardar", 'error')
    });
  }


  abrirReporte(persona: any) {
    this.personaAImprimir = persona;
    this.fechaHoy = new Date();
    const modalElement = document.getElementById('reporteUsuarioModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }

  imprimirNavegador() {
    window.print();
  }
}