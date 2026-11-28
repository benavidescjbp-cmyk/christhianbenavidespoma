import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

declare var bootstrap: any;

@Component({
  selector: 'app-busqueda-ejemplares',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './busqueda-ejemplares.html',
  styleUrl: './busqueda-ejemplares.css'
})
export class BusquedaEjemplaresComponent implements OnInit {
  private http = inject(HttpClient);
  private sanitizer = inject(DomSanitizer);

  private apiTextos = 'http://localhost:8080/api/textos';
  private apiAreas = 'http://localhost:8080/api/areas';
  private apiEditoriales = 'http://localhost:8080/api/editoriales';
  private apiTipos = 'http://localhost:8080/api/tipos';

  textos: any[] = [];
  areas: any[] = [];
  editoriales: any[] = [];
  tipos: any[] = [];

  filtroTitulo: string = '';
  filtroAutor: string = '';
  filtroArea: string = '';
  filtroEditorial: string = '';
  filtroTipo: string = '';

  tituloVisor: string = '';
  urlDocumentoSegura: SafeResourceUrl | null = null;

  ngOnInit() {
    this.cargarDatos();
  }

  cargarDatos() {
    this.http.get<any[]>(this.apiTextos).subscribe(data => {
      this.textos = data.filter(t => t.tipo && t.tipo.sw === 1 && t.docum);
    });
    
    this.http.get<any[]>(this.apiAreas).subscribe(data => this.areas = data.filter(a => a.estado === 1));
    this.http.get<any[]>(this.apiEditoriales).subscribe(data => this.editoriales = data.filter(e => e.estado === 1));
    this.http.get<any[]>(this.apiTipos).subscribe(data => this.tipos = data.filter(t => t.estado === 1 && t.sw === 1));
  }

  get resultadosBusqueda() {
    return this.textos.filter(t => {
      if (this.filtroTitulo && !t.titulo.toLowerCase().includes(this.filtroTitulo.toLowerCase())) return false;
      
      if (this.filtroAutor && t.autores) {
        const autorEncontrado = t.autores.some((a: any) => 
          `${a.nombre} ${a.ap} ${a.am}`.toLowerCase().includes(this.filtroAutor.toLowerCase())
        );
        if (!autorEncontrado) return false;
      }

      if (this.filtroArea && t.area?.coda != this.filtroArea) return false;
      
      if (this.filtroEditorial && t.editorial?.code != this.filtroEditorial) return false;
      
      if (this.filtroTipo && t.tipo?.codtipo != this.filtroTipo) return false;

      return true;
    });
  }

  getAutoresTexto(texto: any): string {
    if (!texto.autores || texto.autores.length === 0) return 'Anónimo';
    return texto.autores.map((a: any) => `${a.nombre} ${a.ap}`).join(', ');
  }

  visualizarDocumento(texto: any) {
    this.tituloVisor = texto.titulo;
    const url = `http://localhost:8080/docs/${texto.docum}`;
    this.urlDocumentoSegura = this.sanitizer.bypassSecurityTrustResourceUrl(url);

    const modalElement = document.getElementById('visorDocumentoModal');
    if (modalElement) bootstrap.Modal.getOrCreateInstance(modalElement).show();
  }
}