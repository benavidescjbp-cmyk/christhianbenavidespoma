import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionAnulacionDevoluciones } from './gestion-anulacion-devoluciones';

describe('GestionAnulacionDevoluciones', () => {
  let component: GestionAnulacionDevoluciones;
  let fixture: ComponentFixture<GestionAnulacionDevoluciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionAnulacionDevoluciones]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionAnulacionDevoluciones);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
