import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AcervoApiService,
  ApiAtividade,
  ApiAtividadeItem,
  ApiDestino,
  ApiDestinoCompleto,
  ApiInstituicao,
  ApiItem,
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

interface ItemAcervo {
  id: number;
  nome: string;
  categoria: string;
  localizacao: string;
  situacao: 'No museu' | 'Fora do museu';
  conservacao: string;
  descricao: string;
}

interface ItemMovimentacao {
  idItem: number;
  nomeItem: string;
  categoria: string;
  estadoNaSaida: string;
  estadoNoRetorno: string;
  possuiRetorno: boolean;
}

interface Movimentacao {
  id: number;
  codigo: string;
  titulo: string;
  tipo: string;
  destino: string;
  instituicao: string;
  responsavel: string;
  dataSaida: string;
  dataRetornoPrevista: string;
  dataRetornoReal: string;
  observacao: string;
  situacao: 'Planejada' | 'Em andamento' | 'Concluída' | 'Cancelada';
  idDestino: number;
  atrasada: boolean;
  itens: ItemMovimentacao[];
}

interface ItemExternoView {
  idItem: number;
  nomeItem: string;
  categoria: string;
  idAtividade: number;
  codigoAtividade: string;
  tituloAtividade: string;
  tipoAtividade: string;
  destino: string;
  instituicao: string;
  dataInicio: string;
  dataRetornoPrevista: string;
  laudoSaida: string;
  laudoRetorno: string;
  atrasada: boolean;
}

@Component({
  selector: 'app-movimentacoes-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
    RouterLink,
    AppShellHeaderComponent,
    AppShellFooterComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    FeedbackBannerComponent,
    ConfirmDialogComponent,
    PaginationComponent,
  ],
  templateUrl: './movimentacoes-component.html',
  styleUrl: './movimentacoes-component.css',
})
export class MovimentacoesComponent implements OnInit {
  usuario: UsuarioSessao = { usuario: '', nome: 'Usuário', cargo: '' };
  abaAtiva: 'movimentacoes' | 'externos' | 'no-museu' = 'movimentacoes';

  movimentacoes: Movimentacao[] = [];
  itensAcervo: ItemAcervo[] = [];
  destinos: ApiDestino[] = [];
  destinosCompletos: ApiDestinoCompleto[] = [];
  instituicoes: ApiInstituicao[] = [];

  erroApi = '';
  sucesso = '';
  carregando = false;
  salvando = false;

  mostrarFormulario = false;
  mostrarRetorno = false;
  movimentacaoSelecionada: Movimentacao | null = null;
  detalheMovimentacao: Movimentacao | null = null;
  movimentacaoCancelar: Movimentacao | null = null;

  pesquisa = '';
  filtroSituacao = 'Todas';
  filtroTipo = 'Todos';
  periodoInicio = '';
  periodoFim = '';

  paginaAtual = 1;
  readonly itensPorPagina = 10;

  novaMovimentacao = this.criarMovimentacaoVazia();
  readonly estadosConservacao = ESTADOS_CONSERVACAO_VALIDOS;

  constructor(
    private readonly router: Router,
    private readonly api: AcervoApiService,
    private readonly auth: AuthService,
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
    void this.carregarDados();
  }

  private dataIso(valor: string | Date | null | undefined): string {
    if (!valor) return '';
    if (typeof valor === 'string') return valor.slice(0, 10);
    return new Date(valor).toISOString().slice(0, 10);
  }

  async carregarDados(): Promise<void> {
    this.carregando = true;
    this.erroApi = '';
    try {
      const [itens, categorias, atividades, relacoes, destinos] = await Promise.all([
        this.api.listarItens(),
        this.api.listarCategorias(),
        this.api.listarAtividades(),
        this.api.listarAtividadesItem(),
        this.api.listarDestinos(),
      ]);

      // Chamadas complementares opcionais para exibir instituição vinculada ao destino
      let instituicoes: ApiInstituicao[] = [];
      let destinosCompletos: ApiDestinoCompleto[] = [];
      try {
        if (typeof this.api.listarInstituicoes === 'function') {
          instituicoes = await this.api.listarInstituicoes();
        }
        if (typeof this.api.listarDestinosCompletos === 'function') {
          destinosCompletos = await this.api.listarDestinosCompletos();
        }
      } catch {
        // Mantém funcionamento mesmo se os endpoints auxiliares falharem ou em mocks parciais
      }

      this.destinos = destinos;
      this.destinosCompletos = destinosCompletos;
      this.instituicoes = instituicoes;

      const categoriasPorId = new Map(categorias.map((c) => [c.id_categoria, c.nome]));
      const atividadesAtivas = new Set(
        atividades.filter((a) => a.status === 'Em andamento').map((a) => a.id_atividade),
      );
      const itensFora = new Set(
        relacoes.filter((r) => atividadesAtivas.has(r.id_atividade)).map((r) => r.id_item),
      );

      this.itensAcervo = itens.map((item: ApiItem) => ({
        id: item.id_item,
        nome: item.titulo,
        categoria: categoriasPorId.get(item.id_categoria) ?? 'Sem categoria',
        localizacao: item.descricao?.match(/\[Localização\]: ([^\n]*)/)?.[1] ?? 'Não informada',
        situacao: itensFora.has(item.id_item) ? 'Fora do museu' : 'No museu',
        conservacao: normalizarEstadoConservacao(item.estado_conservacao),
        descricao: item.descricao ?? '',
      }));

      const relacoesPorAtividade = new Map<number, ApiAtividadeItem[]>();
      for (const relacao of relacoes) {
        relacoesPorAtividade.set(relacao.id_atividade, [
          ...(relacoesPorAtividade.get(relacao.id_atividade) ?? []),
          relacao,
        ]);
      }

      this.movimentacoes = atividades
        .map((a) => this.mapearAtividade(a, relacoesPorAtividade.get(a.id_atividade) ?? [], this.itensAcervo))
        .sort((a, b) => b.dataSaida.localeCompare(a.dataSaida) || b.id - a.id);
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    } finally {
      this.carregando = false;
    }
  }

  private mapearAtividade(
    a: ApiAtividade,
    relacoes: ApiAtividadeItem[],
    itens: ItemAcervo[],
  ): Movimentacao {
    const texto = a.descricao ?? '';
    const responsavel = texto.match(/\[Responsável\]: ([^\n]*)/)?.[1]?.trim() ?? '';
    const observacao =
      texto.match(/\[Observações\]: ([\s\S]*)/)?.[1]?.trim() ??
      texto.replace(/\[Responsável\]: [^\n]*\n?/, '').trim();

    const destCompleto = this.destinosCompletos.find((d) => d.id_destino === a.id_destino);
    const destSimples = this.destinos.find((d) => d.id_destino === a.id_destino);
    const instNome = destCompleto
      ? this.instituicoes.find((i) => i.id_instituicao === destCompleto.id_instituicao)?.nome ?? ''
      : '';

    const dataSaida = this.dataIso(a.data_inicio);
    const dataRetornoPrevista = this.dataIso(a.data_fim_prevista);
    const dataRetornoReal = this.dataIso(a.data_fim_real);
    const situacao = (
      ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'].includes(a.status) ? a.status : 'Planejada'
    ) as Movimentacao['situacao'];
    const hoje = this.dataHoje();
    const atrasada =
      Boolean(dataRetornoPrevista) &&
      dataRetornoPrevista < hoje &&
      !dataRetornoReal &&
      situacao !== 'Concluída' &&
      situacao !== 'Cancelada';

    return {
      id: a.id_atividade,
      codigo: `MOV-${String(a.id_atividade).padStart(6, '0')}`,
      titulo: a.titulo,
      tipo: a.tipo_atividade || 'Atividade',
      destino: destCompleto?.nome_local ?? destSimples?.nome_local ?? 'Destino não encontrado',
      instituicao: instNome,
      responsavel: responsavel || 'Não informado (sem campo no banco)',
      dataSaida,
      dataRetornoPrevista,
      dataRetornoReal,
      observacao,
      situacao,
      idDestino: a.id_destino,
      atrasada,
      itens: relacoes.map((r) => {
        const item = itens.find((i) => i.id === r.id_item);
        return {
          idItem: r.id_item,
          nomeItem: item?.nome ?? `Item ${r.id_item}`,
          categoria: item?.categoria ?? '',
          estadoNaSaida: r.laudo_saida ?? 'Não registrado',
          estadoNoRetorno: r.laudo_retorno ?? '',
          possuiRetorno: Boolean(r.laudo_retorno && r.laudo_retorno.trim()),
        };
      }),
    };
  }

  get totalMovimentacoes(): number {
    return this.movimentacoes.length;
  }

  get totalPlanejadas(): number {
    return this.movimentacoes.filter((m) => m.situacao === 'Planejada').length;
  }

  get totalEmAndamento(): number {
    return this.movimentacoes.filter((m) => m.situacao === 'Em andamento').length;
  }

  get totalConcluidas(): number {
    return this.movimentacoes.filter((m) => m.situacao === 'Concluída').length;
  }

  get itensForaDoMuseu(): ItemExternoView[] {
    const lista: ItemExternoView[] = [];
    for (const mov of this.movimentacoes) {
      if (mov.situacao !== 'Em andamento') continue;
      for (const item of mov.itens) {
        lista.push({
          idItem: item.idItem,
          nomeItem: item.nomeItem,
          categoria: item.categoria || 'Sem categoria',
          idAtividade: mov.id,
          codigoAtividade: mov.codigo,
          tituloAtividade: mov.titulo,
          tipoAtividade: mov.tipo,
          destino: mov.destino,
          instituicao: mov.instituicao,
          dataInicio: mov.dataSaida,
          dataRetornoPrevista: mov.dataRetornoPrevista,
          laudoSaida: item.estadoNaSaida,
          laudoRetorno: item.estadoNoRetorno,
          atrasada: mov.atrasada,
        });
      }
    }
    return lista;
  }

  get itensDisponiveis(): ItemAcervo[] {
    return this.itensAcervo.filter((item) => item.situacao === 'No museu');
  }

  get movimentacoesFiltradas(): Movimentacao[] {
    const termo = this.pesquisa.toLowerCase().trim();
    return this.movimentacoes.filter((m) => {
      const textoMatch =
        !termo ||
        m.codigo.toLowerCase().includes(termo) ||
        m.titulo.toLowerCase().includes(termo) ||
        m.destino.toLowerCase().includes(termo) ||
        m.instituicao.toLowerCase().includes(termo) ||
        m.responsavel.toLowerCase().includes(termo) ||
        m.itens.some((i) => i.nomeItem.toLowerCase().includes(termo));

      const sitMatch = this.filtroSituacao === 'Todas' || m.situacao === this.filtroSituacao;
      const tipoMatch = this.filtroTipo === 'Todos' || m.tipo === this.filtroTipo;
      const inicioMatch = !this.periodoInicio || m.dataSaida >= this.periodoInicio;
      const fimMatch = !this.periodoFim || m.dataSaida <= this.periodoFim;
      return textoMatch && sitMatch && tipoMatch && inicioMatch && fimMatch;
    });
  }

  get movimentacoesPaginadas(): Movimentacao[] {
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    return this.movimentacoesFiltradas.slice(inicio, inicio + this.itensPorPagina);
  }

  aoAlterarFiltro(): void {
    this.paginaAtual = 1;
  }

  limparFiltros(): void {
    this.pesquisa = '';
    this.filtroSituacao = 'Todas';
    this.filtroTipo = 'Todos';
    this.periodoInicio = '';
    this.periodoFim = '';
    this.paginaAtual = 1;
  }

  private criarMovimentacaoVazia() {
    return {
      tipo: '',
      destinoId: 0,
      responsavel: '',
      statusInicial: 'Em andamento' as 'Planejada' | 'Em andamento',
      dataSaida: this.dataHoje(),
      dataRetornoPrevista: '',
      observacao: '',
      itensSelecionados: [] as number[],
      estadosSaida: {} as Record<number, string>,
    };
  }

  private dataHoje(): string {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  }

  abrirFormulario(): void {
    this.novaMovimentacao = this.criarMovimentacaoVazia();
    this.erroApi = '';
    this.mostrarFormulario = true;
  }

  cancelarCadastro(): void {
    this.mostrarFormulario = false;
    this.novaMovimentacao = this.criarMovimentacaoVazia();
  }

  alternarItem(id: number, selecionado: boolean): void {
    if (selecionado && !this.novaMovimentacao.itensSelecionados.includes(id)) {
      this.novaMovimentacao.itensSelecionados.push(id);
      this.novaMovimentacao.estadosSaida[id] =
        this.itensAcervo.find((i) => i.id === id)?.conservacao || 'Bom';
    } else {
      this.novaMovimentacao.itensSelecionados = this.novaMovimentacao.itensSelecionados.filter(
        (itemId) => itemId !== id,
      );
      delete this.novaMovimentacao.estadosSaida[id];
    }
  }

  itemSelecionado(id: number): boolean {
    return this.novaMovimentacao.itensSelecionados.includes(id);
  }

  async adicionarMovimentacao(): Promise<void> {
    const dados = this.novaMovimentacao;
    if (!dados.tipo || !dados.destinoId || !dados.dataSaida || !dados.itensSelecionados.length) {
      return;
    }
    if (dados.dataRetornoPrevista && dados.dataRetornoPrevista < dados.dataSaida) {
      this.erroApi = 'A data prevista de retorno deve ser igual ou posterior à data de saída.';
      return;
    }

    this.salvando = true;
    this.erroApi = '';
    this.sucesso = '';

    try {
      const destino = this.destinos.find((d) => d.id_destino === Number(dados.destinoId));
      if (!destino) throw new Error('Selecione um destino cadastrado na API.');

      const partesDesc: string[] = [];
      if (dados.responsavel.trim()) {
        partesDesc.push(`[Responsável]: ${dados.responsavel.trim()}`);
      }
      if (dados.observacao.trim()) {
        partesDesc.push(`[Observações]: ${dados.observacao.trim()}`);
      }

      const atividade = await this.api.criarAtividade({
        id_museu: this.api.museumId,
        id_destino: destino.id_destino,
        titulo: `${dados.tipo} - ${destino.nome_local}`,
        tipo_atividade: dados.tipo,
        descricao: partesDesc.join('\n'),
        data_inicio: dados.dataSaida,
        data_fim_prevista: dados.dataRetornoPrevista || null,
        status: dados.statusInicial,
      });

      await Promise.all(
        dados.itensSelecionados.map((id) =>
          this.api.vincularItem({
            id_atividade: atividade.id_atividade,
            id_item: id,
            laudo_saida: dados.estadosSaida[id] || 'Bom',
          }),
        ),
      );

      this.sucesso = `Movimentação ${dados.tipo} para “${destino.nome_local}” registrada com ${dados.itensSelecionados.length} ${dados.itensSelecionados.length === 1 ? 'peça' : 'peças'}.`;
      this.cancelarCadastro();
      await this.carregarDados();
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
      await this.carregarDados();
    } finally {
      this.salvando = false;
    }
  }

  async iniciarMovimentacao(m: Movimentacao): Promise<void> {
    this.erroApi = '';
    this.sucesso = '';
    try {
      await this.api.atualizarAtividade(m.id, { status: 'Em andamento' });
      this.sucesso = `Movimentação ${m.codigo} iniciada. As peças vinculadas constam agora como fora do museu.`;
      await this.carregarDados();
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    }
  }

  abrirDetalhes(m: Movimentacao): void {
    this.detalheMovimentacao = {
      ...m,
      itens: m.itens.map((i) => ({ ...i })),
    };
  }

  async salvarLaudosDetalhe(): Promise<void> {
    if (!this.detalheMovimentacao) return;
    this.salvando = true;
    this.erroApi = '';
    this.sucesso = '';
    try {
      await Promise.all(
        this.detalheMovimentacao.itens.map((item) =>
          this.api.atualizarLaudo(this.detalheMovimentacao!.id, item.idItem, {
            laudo_saida: item.estadoNaSaida === 'Não registrado' ? null : item.estadoNaSaida,
            laudo_retorno: item.estadoNoRetorno.trim() || null,
          }),
        ),
      );
      this.sucesso = `Laudos da movimentação ${this.detalheMovimentacao.codigo} atualizados.`;
      this.detalheMovimentacao = null;
      await this.carregarDados();
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    } finally {
      this.salvando = false;
    }
  }

  abrirRetorno(movimentacao: Movimentacao): void {
    this.movimentacaoSelecionada = {
      ...movimentacao,
      itens: movimentacao.itens.map((i) => ({ ...i })),
    };
    this.mostrarRetorno = true;
  }

  cancelarRetorno(): void {
    this.mostrarRetorno = false;
    this.movimentacaoSelecionada = null;
  }

  async registrarRetorno(): Promise<void> {
    const m = this.movimentacaoSelecionada;
    if (!m) return;
    this.salvando = true;
    this.erroApi = '';
    this.sucesso = '';
    try {
      await Promise.all([
        this.api.atualizarAtividade(m.id, { status: 'Concluída', data_fim_real: this.dataHoje() }),
        ...m.itens.map((item) =>
          this.api.atualizarLaudo(m.id, item.idItem, {
            laudo_saida: item.estadoNaSaida === 'Não registrado' ? null : item.estadoNaSaida,
            laudo_retorno:
              item.estadoNoRetorno.trim() ||
              (item.estadoNaSaida === 'Não registrado' ? 'Retorno registrado' : item.estadoNaSaida),
          }),
        ),
      ]);
      this.sucesso = `Retorno da movimentação ${m.codigo} confirmado. Peças devolvidas ao acervo disponível.`;
      this.cancelarRetorno();
      await this.carregarDados();
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    } finally {
      this.salvando = false;
    }
  }

  solicitarCancelamento(m: Movimentacao): void {
    this.movimentacaoCancelar = m;
  }

  async confirmarCancelamento(): Promise<void> {
    if (!this.movimentacaoCancelar) return;
    this.salvando = true;
    this.erroApi = '';
    this.sucesso = '';
    try {
      await this.api.atualizarAtividade(this.movimentacaoCancelar.id, { status: 'Cancelada' });
      this.sucesso = `Movimentação ${this.movimentacaoCancelar.codigo} cancelada.`;
      this.movimentacaoCancelar = null;
      await this.carregarDados();
    } catch (erro) {
      this.erroApi = this.api.mensagemErro(erro);
    } finally {
      this.salvando = false;
    }
  }

  sair(): void {
    this.auth.sair();
  }
}
