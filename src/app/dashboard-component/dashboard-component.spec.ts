import { ComponentFixture, TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideRouter } from '@angular/router';

import { DashboardComponent } from './dashboard-component';
import { AcervoApiService } from '../services/acervo-api.service';

registerLocaleData(localePt);

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  const apiMock = {
    museumId: 1,
    mensagemErro: vi.fn().mockReturnValue('Erro'),
    listarItens: vi.fn().mockResolvedValue([
      {
        id_item: 1,
        id_categoria: 1,
        titulo: 'Violino Stradivarius',
        descricao: 'Peça histórica',
        origem: 'Doação',
        data_aquisicao: '1998-05-10',
        estado_conservacao: 'Bom',
      },
    ]),
    listarCategorias: vi.fn().mockResolvedValue([{ id_categoria: 1, nome: 'Instrumentos de Corda' }]),
    listarAtividades: vi.fn().mockResolvedValue([]),
    listarAtividadesItem: vi.fn().mockResolvedValue([]),
    listarDestinosCompletos: vi.fn().mockResolvedValue([]),
    listarLocalizacoes: vi.fn().mockResolvedValue([]),
    criarItem: vi.fn().mockResolvedValue({
      id_item: 2,
      id_categoria: 1,
      titulo: 'Violino',
      descricao: '',
      origem: null,
      data_aquisicao: null,
      estado_conservacao: 'Bom',
    }),
    removerItem: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    sessionStorage.setItem(
      'usuarioLogado',
      JSON.stringify({
        usuario: 'admin',
        nome: 'Administrador',
        cargo: 'Administrador',
      }),
    );

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([]), { provide: AcervoApiService, useValue: apiMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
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

  it('creates a new collection item via the REST API', async () => {
    component.novoItem = {
      id: 0,
      nome: 'Violino',
      categoria: 'Instrumentos de Corda',
      localizacao: 'Sala A',
      situacao: 'No museu',
      conservacao: 'Bom',
      origem: '',
      dataAquisicao: '',
      descricao: '',
    };

    await component.adicionarItem();

    expect(apiMock.criarItem).toHaveBeenCalledWith(
      expect.objectContaining({
        id_categoria: 1,
        titulo: 'Violino',
        estado_conservacao: 'Bom',
      }),
    );
  });
});
