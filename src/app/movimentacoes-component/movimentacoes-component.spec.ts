import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AcervoApiService } from '../services/acervo-api.service';

import { MovimentacoesComponent } from './movimentacoes-component';

describe('MovimentacoesComponent', () => {
  let component: MovimentacoesComponent;
  let fixture: ComponentFixture<MovimentacoesComponent>;
  const apiMock = {
    listarItens: vi.fn().mockResolvedValue([{ id_item: 1, id_categoria: 1, titulo: 'Violino', origem: null, descricao: null, data_aquisicao: null, estado_conservacao: 'Bom' }]),
    listarCategorias: vi.fn().mockResolvedValue([{ id_categoria: 1, nome: 'Instrumento de corda' }]),
    listarAtividades: vi.fn().mockResolvedValue([]),
    listarAtividadesItem: vi.fn().mockResolvedValue([]),
    listarDestinos: vi.fn().mockResolvedValue([])
  };

  beforeEach(async () => {
    sessionStorage.setItem('usuarioLogado', JSON.stringify({
      usuario: 'admin',
      nome: 'Administrador',
      cargo: 'Administrador'
    }));

    await TestBed.configureTestingModule({
      imports: [MovimentacoesComponent],
      providers: [provideRouter([]), { provide: AcervoApiService, useValue: apiMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(MovimentacoesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    sessionStorage.removeItem('usuarioLogado');
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads collection items from the REST API', async () => {
    vi.clearAllMocks();
    await component.carregarDados();

    expect(apiMock.listarItens).toHaveBeenCalledOnce();
    expect(component.itensDisponiveis).toEqual([{
      id: 1,
      nome: 'Violino',
      categoria: 'Instrumento de corda',
      localizacao: 'Não informada',
      situacao: 'No museu',
      conservacao: 'Bom',
      descricao: ''
    }]);
  });
});
