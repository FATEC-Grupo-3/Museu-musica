import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
import { StatusBadgeComponent } from '../shared/status-badge/status-badge';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog';

interface ItemAcervo {
  id: number;
  nome: string;
  categoria: string;
  localizacao: string;
  situacao: 'No museu' | 'Fora do museu';
  conservacao: string;
  origem: string;
  dataAquisicao: string;
  descricao: string;
}

interface AtividadeResumo {
  id: number;
  titulo: string;
  tipo: string;
  destino: string;
  dataInicio: string;
  dataFimPrevista: string;
  status: string;
  qtdItens: number;
  atrasada: boolean;
}

interface CategoriaResumo {
  nome: string;
  quantidade: number;
  percentual: number;
}

@Component({
  selector: 'app-dashboard-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
    RouterLink,
    AppShellHeaderComponent,
    AppShellFooterComponent,
    StatusBadgeComponent,
    FeedbackBannerComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: './dashboard-component.html',
  styleUrl: './dashboard-component.css',
})
export class DashboardComponent implements OnInit {
  usuario: UsuarioSessao = {
    usuario: '',
    nome: 'Usuário',
    cargo: '',
  };

  dataAtual = new Date();

  itens: ItemAcervo[] = [];
  categorias: ApiCategoria[] = [];
  atividadesRecentes: AtividadeResumo[] = [];
  exposicoesDestaque: AtividadeResumo[] = [];
  atividadesAtrasadas: AtividadeResumo[] = [];
  distribuicaoCategorias: CategoriaResumo[] = [];

  atividadesPlanejadas = 0;
  atividadesEmAndamento = 0;
  atividadesConcluidas = 0;
  exposicoesAtivas = 0;

  erroApi = '';
  sucesso = '';
  carregando = false;
  salvando = false;

  filtroRapido = '';
  mostrarFormulario = false;
  itemParaExcluir: ItemAcervo | null = null;
  excluindo = false;

  readonly estadosConservacao = ESTADOS_CONSERVACAO_VALIDOS;

  novoItem: ItemAcervo = this.criarItemVazio();

  constructor(
    private readonly router: Router,
    private readonly api: AcervoApiService,
    private readonly auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const sessao = this.auth.obterSessao();
    if (!sessao) {
      void this.router.navigate(['/login']);
      return;
    }

    this.usuario = sessao;
    void this.carregarAcervo();
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin(this.usuario);
  }

  async carregarAcervo(): Promise<void> {
    this.carregando = true;
    this.erroApi = '';
    try {
      const [itens, categorias, atividades, relacoes, destinos, localizacoes] = await Promise.all([
        this.api.listarItens(),
        this.api.listarCategorias(),
        this.api.listarAtividades(),
        this.api.listarAtividadesItem(),
        this.api.listarDestinosCompletos(),
        this.api.listarLocalizacoes(),
      ]);

      this.categorias = categorias;
      const hoje = this.hojeIso();
      const destinosMap = new Map(destinos.map((d: ApiDestinoCompleto) => [d.id_destino, d.nome_local]));
      const categoriasMap = new Map(categorias.map((c: ApiCategoria) => [c.id_categoria, c.nome]));

      const atividadesAtivas = new Set(
        atividades.filter((a) => a.status === 'Em andamento').map((a) => a.id_atividade),
      );
      const itensFora = new Set(
        relacoes.filter((r) => atividadesAtivas.has(r.id_atividade)).map((r) => r.id_item),
      );

      const relacoesPorAtividade = new Map<number, ApiAtividadeItem[]>();
      for (const r of relacoes) {
        const atual = relacoesPorAtividade.get(r.id_atividade) ?? [];
        atual.push(r);
        relacoesPorAtividade.set(r.id_atividade, atual);
      }

      const locAtivaPorItem = new Map<number, ApiLocalizacao>();
      for (const loc of localizacoes) {
        if (!loc.data_fim) {
          const prev = locAtivaPorItem.get(loc.id_item);
          if (!prev || String(loc.data_inicio) > String(prev.data_inicio)) {
            locAtivaPorItem.set(loc.id_item, loc);
          }
        }
      }

      this.itens = itens.map((item: ApiItem) => {
        const loc = locAtivaPorItem.get(item.id_item);
        const locTexto = loc
          ? `Sala ${loc.id_sala}`
          : item.descricao?.match(/\[Localização\]: ([^\n]*)/)?.[1] ?? 'Não registrada';

        return {
          id: item.id_item,
          nome: item.titulo,
          categoria: categoriasMap.get(item.id_categoria) ?? 'Sem categoria',
          localizacao: locTexto,
          situacao: itensFora.has(item.id_item) ? 'Fora do museu' : 'No museu',
          conservacao: normalizarEstadoConservacao(item.estado_conservacao),
          origem: item.origem ?? '',
          dataAquisicao: item.data_aquisicao ? String(item.data_aquisicao).slice(0, 10) : '',
          descricao: item.descricao?.replace(/^\[Localização\]: [^\n]*\n?/, '').trim() ?? '',
        };
      });

      this.atividadesPlanejadas = atividades.filter((a) => a.status === 'Planejada').length;
      this.atividadesEmAndamento = atividades.filter((a) => a.status === 'Em andamento').length;
      this.atividadesConcluidas = atividades.filter((a) => a.status === 'Concluída').length;
      this.exposicoesAtivas = atividades.filter(
        (a) => this.isExposicao(a.tipo_atividade) && a.status === 'Em andamento',
      ).length;

      const resumos: AtividadeResumo[] = atividades
        .map((a: ApiAtividade) => {
          const inicio = String(a.data_inicio).slice(0, 10);
          const prevista = a.data_fim_prevista ? String(a.data_fim_prevista).slice(0, 10) : '';
          const real = a.data_fim_real ? String(a.data_fim_real).slice(0, 10) : '';
          const atrasada =
            Boolean(prevista) &&
            prevista < hoje &&
            !real &&
            a.status !== 'Concluída' &&
            a.status !== 'Cancelada';
          return {
            id: a.id_atividade,
            titulo: a.titulo,
            tipo: a.tipo_atividade || 'Atividade',
            destino: destinosMap.get(a.id_destino) ?? 'Destino não encontrado',
            dataInicio: inicio,
            dataFimPrevista: prevista,
            status: a.status,
            qtdItens: (relacoesPorAtividade.get(a.id_atividade) ?? []).length,
            atrasada,
          };
        })
        .sort((a, b) => b.dataInicio.localeCompare(a.dataInicio) || b.id - a.id);

      this.atividadesRecentes = resumos.slice(0, 5);
      this.exposicoesDestaque = resumos
        .filter((r) => this.isExposicao(r.tipo))
        .slice(0, 4);
      this.atividadesAtrasadas = resumos.filter((r) => r.atrasada);

      const total = this.itens.length;
      const contagemCat = new Map<string, number>();
      for (const item of this.itens) {
        contagemCat.set(item.categoria, (contagemCat.get(item.categoria) ?? 0) + 1);
      }
      this.distribuicaoCategorias = [...contagemCat.entries()]
        .map(([nome, quantidade]) => ({
          nome,
          quantidade,
          percentual: total > 0 ? Math.round((quantidade / total) * 100) : 0,
        }))
        .sort((a, b) => b.quantidade - a.quantidade);
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    } finally {
      this.carregando = false;
    }
  }

  private isExposicao(tipo: string | null | undefined): boolean {
    const t = (tipo ?? '').trim().toLowerCase();
    return t === 'exposição' || t === 'exposicao';
  }

  private hojeIso(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  get saudacao(): string {
    const hora = new Date().getHours();
    if (hora < 12) return 'Bom dia';
    if (hora < 18) return 'Boa tarde';
    return 'Boa noite';
  }

  private criarItemVazio(): ItemAcervo {
    return {
      id: 0,
      nome: '',
      categoria: '',
      localizacao: '',
      situacao: 'No museu',
      conservacao: 'Bom',
      origem: '',
      dataAquisicao: '',
      descricao: '',
    };
  }

  get totalAcervo(): number {
    return this.itens.length;
  }

  get totalCategorias(): number {
    return this.categorias.length;
  }

  get totalNoMuseu(): number {
    return this.itens.filter((item) => item.situacao === 'No museu').length;
  }

  get totalForaMuseu(): number {
    return this.itens.filter((item) => item.situacao === 'Fora do museu').length;
  }

  get percentualNoMuseu(): string {
    if (this.totalAcervo === 0) return '0,0';
    return ((this.totalNoMuseu / this.totalAcervo) * 100).toFixed(1).replace('.', ',');
  }

  get percentualNoMuseuNum(): number {
    if (this.totalAcervo === 0) return 0;
    return Math.round((this.totalNoMuseu / this.totalAcervo) * 100);
  }

  get percentualForaMuseu(): string {
    if (this.totalAcervo === 0) return '0,0';
    return ((this.totalForaMuseu / this.totalAcervo) * 100).toFixed(1).replace('.', ',');
  }

  get totalExposicoes(): number {
    return this.exposicoesAtivas;
  }

  get itensAtencaoConservacao(): ItemAcervo[] {
    return this.itens.filter(
      (i) => i.conservacao === 'Ruim' || i.conservacao === 'Precisa de restauração',
    );
  }

  get itensFiltrados(): ItemAcervo[] {
    const q = this.filtroRapido.trim().toLowerCase();
    const lista = q
      ? this.itens.filter((i) =>
          [i.nome, i.categoria, i.localizacao, i.conservacao, i.situacao].some((v) =>
            v.toLowerCase().includes(q),
          ),
        )
      : this.itens;
    return lista.slice(0, 6);
  }

  abrirFormulario(): void {
    this.novoItem = this.criarItemVazio();
    this.erroApi = '';
    this.mostrarFormulario = true;
  }

  cancelarCadastro(): void {
    this.novoItem = this.criarItemVazio();
    this.mostrarFormulario = false;
  }

  async adicionarItem(): Promise<void> {
    const nome = this.novoItem.nome.trim();
    const categoria = this.novoItem.categoria.trim();

    if (!nome || !categoria) {
      return;
    }

    const categoriaApi = this.categorias.find((c) => c.nome === categoria);
    if (!categoriaApi) {
      this.erroApi = 'A categoria selecionada não existe na API. Cadastre-a primeiro em Acervo ou Cadastros.';
      return;
    }

    this.salvando = true;
    this.erroApi = '';
    this.sucesso = '';

    const localizacaoTexto = this.novoItem.localizacao.trim();
    const descBase = this.novoItem.descricao.trim();
    const descricao = localizacaoTexto
      ? `[Localização]: ${localizacaoTexto}${descBase ? `\n${descBase}` : ''}`
      : descBase;

    try {
      await this.api.criarItem({
        id_categoria: categoriaApi.id_categoria,
        titulo: nome,
        descricao,
        origem: this.novoItem.origem.trim(),
        data_aquisicao: this.novoItem.dataAquisicao,
        estado_conservacao: this.novoItem.conservacao,
      });
      this.sucesso = `Peça "${nome}" cadastrada no acervo com sucesso.`;
      this.cancelarCadastro();
      await this.carregarAcervo();
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    } finally {
      this.salvando = false;
    }
  }

  solicitarExclusao(item: ItemAcervo): void {
    if (!this.isAdmin) {
      this.erroApi = 'Apenas usuários com perfil Administrador podem excluir peças do acervo.';
      return;
    }
    this.itemParaExcluir = item;
  }

  async confirmarExclusao(): Promise<void> {
    if (!this.itemParaExcluir) return;
    this.excluindo = true;
    try {
      await this.removerItem(this.itemParaExcluir.id);
      this.sucesso = `Peça "${this.itemParaExcluir.nome}" removida do acervo.`;
      this.itemParaExcluir = null;
    } finally {
      this.excluindo = false;
    }
  }

  async removerItem(id: number): Promise<void> {
    this.erroApi = '';
    try {
      await this.api.removerItem(id);
      this.itens = this.itens.filter((item) => item.id !== id);
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    }
  }

  sair(): void {
    this.auth.sair();
  }
}
