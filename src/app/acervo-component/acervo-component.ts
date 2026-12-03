import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AcervoApiService,
  ApiAtividade,
  ApiAtividadeItem,
  ApiCategoria,
  ApiDestinoCompleto,
  ApiItem,
  ApiLocalizacao,
  ESTADOS_CONSERVACAO_VALIDOS,
  normalizarEstadoConservacao,
} from '../services/acervo-api.service';
import { AuthService, UsuarioSessao } from '../services/auth.service';
import { AppShellHeaderComponent } from '../shared/app-shell-header/app-shell-header';
import { AppShellFooterComponent } from '../shared/app-shell-footer/app-shell-footer';
import { PageHeaderComponent } from '../shared/page-header/page-header';
import { StatusBadgeComponent } from '../shared/status-badge/status-badge';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog';
import { PaginationComponent } from '../shared/pagination/pagination';

interface ItemView extends ApiItem {
  categoria_nome: string;
  situacao: 'No museu' | 'Fora do museu';
  localizacao: string;
  conservacao_normalizada: string;
  atividade_atual?: string;
  destino_atual?: string;
}

interface HistoricoAtividadeItem {
  id_atividade: number;
  titulo: string;
  tipo_atividade: string;
  status: string;
  destino: string;
  data_inicio: string;
  data_fim_prevista: string | null;
  data_fim_real: string | null;
  laudo_saida: string | null;
  laudo_retorno: string | null;
}

@Component({
  selector: 'app-acervo-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
    AppShellHeaderComponent,
    AppShellFooterComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    FeedbackBannerComponent,
    ConfirmDialogComponent,
    PaginationComponent,
  ],
  templateUrl: './acervo-component.html',
  styleUrl: './acervo-component.css',
})
export class AcervoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  usuario: UsuarioSessao = { usuario: '', nome: 'Usuário', cargo: '' };
  itens: ItemView[] = [];
  categorias: ApiCategoria[] = [];
  localizacoes: ApiLocalizacao[] = [];
  atividades: ApiAtividade[] = [];
  relacoes: ApiAtividadeItem[] = [];
  destinos: ApiDestinoCompleto[] = [];

  filtro = '';
  filtroCategoria = 0;
  filtroConservacao = 'Todos';
  filtroSituacao = 'Todas';

  paginaAtual = 1;
  readonly itensPorPagina = 10;

  mostrandoFormulario = false;
  editandoId: number | null = null;
  carregando = false;
  salvando = false;
  erro = '';
  sucesso = '';

  mostrarCategoria = false;
  novaCategoria = '';
  salvandoCategoria = false;

  detalheItem: ItemView | null = null;
  itemParaExcluir: ItemView | null = null;
  excluindo = false;

  readonly estadosConservacao = ESTADOS_CONSERVACAO_VALIDOS;

  formulario = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    id_categoria: [0, Validators.min(1)],
    origem: ['', Validators.maxLength(100)],
    descricao: ['', Validators.maxLength(5000)],
    estado_conservacao: ['Bom', Validators.required],
    data_aquisicao: [''],
  });

  constructor(
    private readonly api: AcervoApiService,
    private readonly auth: AuthService,
    private readonly router: Router,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const sessao = this.auth.obterSessao();
    if (!sessao) {
      void this.router.navigate(['/login']);
      return;
    }
    this.usuario = sessao;
    void this.carregar();
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin(this.usuario);
  }

  get totalNoMuseu(): number {
    return this.itens.filter((i) => i.situacao === 'No museu').length;
  }

  get totalForaMuseu(): number {
    return this.itens.filter((i) => i.situacao === 'Fora do museu').length;
  }

  get totalAtencao(): number {
    return this.itens.filter(
      (i) => i.conservacao_normalizada === 'Ruim' || i.conservacao_normalizada === 'Precisa de restauração',
    ).length;
  }

  get filtrados(): ItemView[] {
    const termo = this.filtro.trim().toLowerCase();
    return this.itens.filter((i) => {
      const textoMatch =
        !termo ||
        [i.titulo, i.categoria_nome, i.localizacao, i.origem ?? '', i.descricao ?? '', i.situacao, i.conservacao_normalizada]
          .some((v) => v.toLowerCase().includes(termo));
      const catMatch = !this.filtroCategoria || i.id_categoria === +this.filtroCategoria;
      const consMatch =
        this.filtroConservacao === 'Todos' || i.conservacao_normalizada === this.filtroConservacao;
      const sitMatch = this.filtroSituacao === 'Todas' || i.situacao === this.filtroSituacao;
      return textoMatch && catMatch && consMatch && sitMatch;
    });
  }

  get itensPaginados(): ItemView[] {
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    return this.filtrados.slice(inicio, inicio + this.itensPorPagina);
  }

  aoAlterarFiltro(): void {
    this.paginaAtual = 1;
  }

  limparFiltros(): void {
    this.filtro = '';
    this.filtroCategoria = 0;
    this.filtroConservacao = 'Todos';
    this.filtroSituacao = 'Todas';
    this.paginaAtual = 1;
  }

  async carregar(): Promise<void> {
    this.carregando = true;
    this.erro = '';
    try {
      const [itens, categorias, atividades, relacoes, localizacoes, destinos] = await Promise.all([
        this.api.listarItens(),
        this.api.listarCategorias(),
        this.api.listarAtividades(),
        this.api.listarAtividadesItem(),
        this.api.listarLocalizacoes(),
        this.api.listarDestinosCompletos(),
      ]);

      this.categorias = categorias;
      this.localizacoes = localizacoes;
      this.atividades = atividades;
      this.relacoes = relacoes;
      this.destinos = destinos;

      const destinosMap = new Map(destinos.map((d) => [d.id_destino, d.nome_local]));
      const categoriasMap = new Map(categorias.map((c) => [c.id_categoria, c.nome]));
      const atividadesAtivasMap = new Map(
        atividades.filter((a) => a.status === 'Em andamento').map((a) => [a.id_atividade, a]),
      );

      const atividadePorItem = new Map<number, ApiAtividade>();
      for (const rel of relacoes) {
        const atv = atividadesAtivasMap.get(rel.id_atividade);
        if (atv) atividadePorItem.set(rel.id_item, atv);
      }

      this.itens = itens.map((i) => {
        const atvAtiva = atividadePorItem.get(i.id_item);
        const locAtual = this.localizacaoAtual(i.id_item);
        return {
          ...i,
          categoria_nome: categoriasMap.get(i.id_categoria) ?? 'Sem categoria',
          localizacao: locAtual?.id_sala
            ? `Sala ${locAtual.id_sala}`
            : i.descricao?.match(/\[Localização\]: ([^\n]*)/)?.[1] ?? 'Não registrada',
          situacao: atvAtiva ? 'Fora do museu' : 'No museu',
          conservacao_normalizada: normalizarEstadoConservacao(i.estado_conservacao),
          atividade_atual: atvAtiva?.titulo,
          destino_atual: atvAtiva ? destinosMap.get(atvAtiva.id_destino) : undefined,
        };
      });
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.carregando = false;
    }
  }

  localizacaoAtual(itemId: number): ApiLocalizacao | undefined {
    return this.localizacoes
      .filter((l) => l.id_item === itemId && !l.data_fim)
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)))[0];
  }

  historicoDoItem(itemId: number): ApiLocalizacao[] {
    return this.localizacoes
      .filter((l) => l.id_item === itemId)
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)));
  }

  historicoAtividadesDoItem(itemId: number): HistoricoAtividadeItem[] {
    const destinosMap = new Map(this.destinos.map((d) => [d.id_destino, d.nome_local]));
    return this.relacoes
      .filter((r) => r.id_item === itemId)
      .map((r) => {
        const atv = this.atividades.find((a) => a.id_atividade === r.id_atividade);
        return {
          id_atividade: r.id_atividade,
          titulo: atv?.titulo ?? `Atividade #${r.id_atividade}`,
          tipo_atividade: atv?.tipo_atividade ?? 'Atividade',
          status: atv?.status ?? '—',
          destino: atv ? (destinosMap.get(atv.id_destino) ?? 'Destino não encontrado') : '—',
          data_inicio: atv?.data_inicio ?? '',
          data_fim_prevista: atv?.data_fim_prevista ?? null,
          data_fim_real: atv?.data_fim_real ?? null,
          laudo_saida: r.laudo_saida,
          laudo_retorno: r.laudo_retorno,
        };
      })
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)));
  }

  abrirDetalhes(item: ItemView): void {
    this.detalheItem = item;
  }

  abrirNovo(): void {
    this.editandoId = null;
    this.mostrarCategoria = false;
    this.formulario.reset({
      titulo: '',
      id_categoria: 0,
      origem: '',
      descricao: '',
      estado_conservacao: 'Bom',
      data_aquisicao: '',
    });
    this.erro = '';
    this.mostrandoFormulario = true;
  }

  editar(item: ItemView): void {
    this.editandoId = item.id_item;
    this.mostrarCategoria = false;
    this.formulario.patchValue({
      titulo: item.titulo,
      id_categoria: item.id_categoria,
      origem: item.origem ?? '',
      descricao: item.descricao?.replace(/^\[Localização\]: [^\n]*\n?/, '') ?? '',
      estado_conservacao: item.conservacao_normalizada || 'Bom',
      data_aquisicao: item.data_aquisicao ? String(item.data_aquisicao).slice(0, 10) : '',
    });
    this.erro = '';
    this.mostrandoFormulario = true;
  }

  async salvar(): Promise<void> {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const f = this.formulario.getRawValue();
    this.salvando = true;
    this.erro = '';
    this.sucesso = '';

    const payload: Record<string, unknown> = {
      id_categoria: Number(f.id_categoria),
      titulo: f.titulo.trim(),
      origem: f.origem.trim(),
      descricao: f.descricao.trim(),
      estado_conservacao: f.estado_conservacao,
      data_aquisicao: f.data_aquisicao,
    };

    try {
      if (this.editandoId) {
        await this.api.atualizarItem(this.editandoId, payload);
        this.sucesso = `Peça “${f.titulo.trim()}” atualizada com sucesso.`;
      } else {
        await this.api.criarItem(payload);
        this.sucesso = `Peça “${f.titulo.trim()}” cadastrada no acervo.`;
      }
      this.mostrandoFormulario = false;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.salvando = false;
    }
  }

  solicitarExclusao(item: ItemView): void {
    if (!this.isAdmin) {
      this.erro = 'A exclusão de peças do acervo é restrita a usuários com perfil Administrador.';
      return;
    }
    this.itemParaExcluir = item;
  }

  async confirmarExclusao(): Promise<void> {
    if (!this.itemParaExcluir) return;
    this.excluindo = true;
    this.erro = '';
    this.sucesso = '';
    try {
      await this.api.removerItem(this.itemParaExcluir.id_item);
      this.sucesso = `Peça “${this.itemParaExcluir.titulo}” removida do acervo.`;
      this.itemParaExcluir = null;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.excluindo = false;
    }
  }

  async cadastrarCategoria(): Promise<void> {
    const nome = this.novaCategoria.trim();
    if (nome.length < 3) {
      this.erro = 'O nome da categoria deve ter pelo menos 3 caracteres.';
      return;
    }
    this.salvandoCategoria = true;
    this.erro = '';
    try {
      const categoria = await this.api.criarCategoria({ nome });
      this.categorias = [...this.categorias, categoria];
      this.formulario.controls.id_categoria.setValue(categoria.id_categoria);
      this.novaCategoria = '';
      this.mostrarCategoria = false;
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.salvandoCategoria = false;
    }
  }

  sair(): void {
    this.auth.sair();
  }
}
