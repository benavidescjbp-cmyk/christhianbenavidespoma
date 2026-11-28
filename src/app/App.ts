import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterOutlet } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from './services/auth';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private authService = inject(AuthService);
  private http = inject(HttpClient);
  private apiMenus = 'http://localhost:8080/api/asignacion-menus';

  // Variables de Login
  loginUser: string = '';
  loginPass: string = '';
  
  // Variables de Sesión
  usuarioConectado: string | null = localStorage.getItem('nombreUsuario');
  tipoUsuario: string | null = localStorage.getItem('tipoUsuario');
  fotoUsuario: string | null = localStorage.getItem('fotoUsuario');
  
  // Fecha y Menú
  fechaLiteral: string = new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  menuColapsado: boolean = false;

  // 🔥 AHORA EL MENÚ ES DINÁMICO (Se llena desde la base de datos)
  menusDinamicos: any[] = [];

  // Variables para la foto
  archivoSeleccionado: File | null = null;
  nombreArchivo: string = '';

  ngOnInit() {
    // Si el usuario ya estaba conectado (recargó la página), volvemos a cargar su menú
    const loginGuardado = localStorage.getItem('login');
    if (loginGuardado && this.usuarioConectado) {
      this.cargarMenu(loginGuardado);
    }
  }

  hacerLogin() {
    const credenciales = { login: this.loginUser, password: this.loginPass };
    
    this.authService.login(credenciales).subscribe({
      next: (res: any) => {
        localStorage.setItem('nombreUsuario', res.nombreCompleto);
        localStorage.setItem('login', res.login);
        localStorage.setItem('tipoUsuario', res.tipoPersonal);
        localStorage.setItem('codper', res.codper.toString());
        localStorage.setItem('fotoUsuario', res.foto || ''); 
        
        this.fotoUsuario = res.foto || ''; 
        this.usuarioConectado = res.nombreCompleto;
        this.tipoUsuario = res.tipoPersonal;
        
        // 🔥 CARGAMOS EL MENÚ SEGÚN EL ROL
        this.cargarMenu(res.login);

        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `¡Bienvenido ${res.nombreCompleto}!`,
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true
        });
      },
      error: (err: any) => {
        Swal.fire({
          icon: 'error',
          title: 'Error de acceso',
          text: 'Usuario o contraseña incorrectos',
          confirmButtonColor: '#0078d7'
        });
      }
    });
  }

  // 🔥 MÉTODO PARA TRAER LOS MENÚS DEL BACKEND
  cargarMenu(login: string) {
    this.http.get<any[]>(`${this.apiMenus}/usuario/${login}`).subscribe({
      next: (menus) => {
        // Le asignamos un ícono según el nombre del menú
        this.menusDinamicos = menus.map(m => {
          let icono = '📁';
          if (m.nombre === 'Mantenimiento') icono = '⚙️';
          if (m.nombre === 'procesos') icono = '📚';
          if (m.nombre === 'Seguridad') icono = '🔒';
          if (m.nombre === 'Administración') icono = '🚧';
          return { ...m, icono };
        });
      },
      error: (err) => console.error("Error al cargar menú", err)
    });
  }

  desconectar() {
    localStorage.clear(); 
    this.usuarioConectado = null;
    this.tipoUsuario = null;
    this.fotoUsuario = null; 
    this.menusDinamicos = []; // Limpiamos el menú
    
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Sesión cerrada correctamente',
      showConfirmButton: false,
      timer: 2500,
      timerProgressBar: true
    });
  }

  // Métodos para la foto
  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.archivoSeleccionado = file;
      this.nombreArchivo = file.name;
    }
  }

  subirFoto() {
    if (!this.archivoSeleccionado) { 
      Swal.fire('Atención', 'Por favor, seleccione una imagen.', 'warning');
      return; 
    }
    const codper = localStorage.getItem('codper');
    
    const formData = new FormData();
    formData.append('file', this.archivoSeleccionado);
    formData.append('codper', codper!);

    this.http.post('http://localhost:8080/api/usuarios/subir-foto', formData).subscribe({
      next: (res: any) => {
        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Foto actualizada correctamente', showConfirmButton: false, timer: 3000 });
        localStorage.setItem('fotoUsuario', res.nombreArchivo);
        this.fotoUsuario = res.nombreArchivo; 
        this.archivoSeleccionado = null;
        this.nombreArchivo = '';
      },
      error: (err: any) => {
        console.error(err);
        Swal.fire('Error', 'No se pudo subir la foto', 'error');
      }
    });
  }
}