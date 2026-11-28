import { sessaoGet, sessaoSet, sessaoRemove } from '../ssr-safe';
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AcervoApiService, ApiAtividade, ApiAtividadeItem, ApiDestino, ApiItem } from '../services/acervo-api.service';

interface ItemAcervo { id: number; nome: string; categoria: string; localizacao: string; situacao: 'No museu' | 'Fora do museu'; conservacao: string; descricao: string; }
interface ItemMovimentacao { idItem: number; nomeItem: string; categoria: string; estadoNaSaida: string; estadoNoRetorno: string; }
interface Movimentacao { id: number; codigo: string; tipo: string; destino: string; responsavel: string; dataSaida: string; dataRetornoPrevista: string; dataRetornoReal: string; observacao: string; situacao: 'Planejada' | 'Em andamento' | 'Concluída' | 'Cancelada'; idDestino: number; itens: ItemMovimentacao[]; }

@Component({
  selector: 'app-movimentacoes-component', standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, RouterLink],
  templateUrl: './movimentacoes-component.html', styleUrl: './movimentacoes-component.css'
})
export class MovimentacoesComponent implements OnInit {
  usuario = { nome: 'Usuário', cargo: '' };
  dataAtual = new Date();
  movimentacoes: Movimentacao[] = [];
  itensAcervo: ItemAcervo[] = [];
  destinos: ApiDestino[] = [];
  erroApi = '';
  carregando = false;
  mostrarFormulario = false;
  mostrarRetorno = false;
  movimentacaoSelecionada: Movimentacao | null = null;
  pesquisa = '';
  filtroSituacao = 'Todas';
  filtroTipo = 'Todos';
  novaMovimentacao = this.criarMovimentacaoVazia();
  estadosConservacao = ['Excelente', 'Bom', 'Regular', 'Restauração necessária'];

  constructor(private router: Router, private api: AcervoApiService) {}

  ngOnInit(): void {
    const dados = sessaoGet('usuarioLogado');
    if (!dados) { this.router.navigate(['/login']); return; }
    try {
      const usuario = JSON.parse(dados);
      this.usuario = { nome: usuario.nome ?? 'Usuário', cargo: usuario.cargo ?? '' };
    } catch { sessaoRemove('usuarioLogado'); this.router.navigate(['/login']); return; }
    void this.carregarDados();
  }

  private mensagemErro(erro: unknown): string {
    const httpErro = erro as { error?: { erro?: string; mensagem?: string }; message?: string };
    return httpErro.error?.erro ?? httpErro.error?.mensagem ?? httpErro.message ?? 'Não foi possível conectar à API.';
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
        this.api.listarItens(), this.api.listarCategorias(), this.api.listarAtividades(),
        this.api.listarAtividadesItem(), this.api.listarDestinos()
      ]);
      this.destinos = destinos;
      const categoriasPorId = new Map(categorias.map(c => [c.id_categoria, c.nome]));
      const atividadesAtivas = new Set(atividades.filter(a => a.status === 'Em andamento').map(a => a.id_atividade));
      const itensFora = new Set(relacoes.filter(r => atividadesAtivas.has(r.id_atividade)).map(r => r.id_item));
      this.itensAcervo = itens.map((item: ApiItem) => ({
        id: item.id_item, nome: item.titulo, categoria: categoriasPorId.get(item.id_categoria) ?? 'Sem categoria',
        localizacao: item.descricao?.match(/\[Localização\]: ([^\n]*)/)?.[1] ?? 'Não informada',
        situacao: itensFora.has(item.id_item) ? 'Fora do museu' : 'No museu',
        conservacao: item.estado_conservacao ?? 'Bom', descricao: item.descricao ?? ''
      }));
      const relacoesPorAtividade = new Map<number, ApiAtividadeItem[]>();
      for (const relacao of relacoes) relacoesPorAtividade.set(relacao.id_atividade, [...(relacoesPorAtividade.get(relacao.id_atividade) ?? []), relacao]);
      this.movimentacoes = atividades.map(a => this.mapearAtividade(a, relacoesPorAtividade.get(a.id_atividade) ?? [], this.itensAcervo));
    } catch (erro) { this.erroApi = this.mensagemErro(erro); }
    finally { this.carregando = false; }
  }

  private mapearAtividade(a: ApiAtividade, relacoes: ApiAtividadeItem[], itens: ItemAcervo[]): Movimentacao {
    const texto = a.descricao ?? '';
    const responsavel = texto.match(/\[Responsável\]: (.*)/)?.[1] ?? 'Não informado';
    const observacao = texto.match(/\[Observações\]: ([\s\S]*)/)?.[1] ?? texto.replace(/\[Responsável\]: .*\n?/, '').trim();
    return {
      id: a.id_atividade, codigo: `MOV-${String(a.id_atividade).padStart(6, '0')}`,
      tipo: a.tipo_atividade, destino: this.destinos.find(d => d.id_destino === a.id_destino)?.nome_local ?? 'Destino removido',
      idDestino: a.id_destino, responsavel, dataSaida: this.dataIso(a.data_inicio),
      dataRetornoPrevista: this.dataIso(a.data_fim_prevista), dataRetornoReal: this.dataIso(a.data_fim_real),
      observacao, situacao: (['Planejada', 'Em andamento', 'Concluída', 'Cancelada'].includes(a.status) ? a.status : 'Planejada') as Movimentacao['situacao'],
      itens: relacoes.map(r => {
        const item = itens.find(i => i.id === r.id_item);
        return { idItem: r.id_item, nomeItem: item?.nome ?? `Item ${r.id_item}`, categoria: item?.categoria ?? '',
          estadoNaSaida: r.laudo_saida ?? 'Bom', estadoNoRetorno: r.laudo_retorno ?? '' };
      })
    };
  }

  sair(): void { sessaoRemove('usuarioLogado'); this.router.navigate(['/login']); }
  get totalMovimentacoes(): number { return this.movimentacoes.length; }
  get totalSaidas(): number { return this.movimentacoes.length; }
  get totalEmAndamento(): number { return this.movimentacoes.filter(m => m.situacao === 'Em andamento').length; }
  get totalConcluidas(): number { return this.movimentacoes.filter(m => m.situacao === 'Concluída').length; }
  get movimentacoesFiltradas(): Movimentacao[] {
    const termo = this.pesquisa.toLowerCase().trim();
    return this.movimentacoes.filter(m =>
      (m.codigo.toLowerCase().includes(termo) || m.destino.toLowerCase().includes(termo) || m.responsavel.toLowerCase().includes(termo) || m.itens.some(i => i.nomeItem.toLowerCase().includes(termo))) &&
      (this.filtroSituacao === 'Todas' || m.situacao === this.filtroSituacao) &&
      (this.filtroTipo === 'Todos' || m.tipo === this.filtroTipo));
  }
  private criarMovimentacaoVazia() {
    return { tipo: '', destinoId: 0, responsavel: '', dataSaida: this.dataHoje(), dataRetornoPrevista: '', observacao: '', itensSelecionados: [] as number[], estadosSaida: {} as Record<number, string> };
  }
  private dataHoje(): string {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  }
  abrirFormulario(): void { this.novaMovimentacao = this.criarMovimentacaoVazia(); this.mostrarFormulario = true; }
  cancelarCadastro(): void { this.mostrarFormulario = false; this.novaMovimentacao = this.criarMovimentacaoVazia(); }
  get itensDisponiveis(): ItemAcervo[] { return this.itensAcervo.filter(item => item.situacao === 'No museu'); }
  alternarItem(id: number, selecionado: boolean): void {
    if (selecionado && !this.novaMovimentacao.itensSelecionados.includes(id)) {
      this.novaMovimentacao.itensSelecionados.push(id);
      this.novaMovimentacao.estadosSaida[id] = this.itensAcervo.find(i => i.id === id)?.conservacao || 'Bom';
    } else {
      this.novaMovimentacao.itensSelecionados = this.novaMovimentacao.itensSelecionados.filter(itemId => itemId !== id);
      delete this.novaMovimentacao.estadosSaida[id];
    }
  }
  itemSelecionado(id: number): boolean { return this.novaMovimentacao.itensSelecionados.includes(id); }

  async adicionarMovimentacao(): Promise<void> {
    const dados = this.novaMovimentacao;
    if (!dados.tipo || !dados.destinoId || !dados.responsavel.trim() || !dados.dataSaida || !dados.itensSelecionados.length) return;
    if (dados.dataRetornoPrevista && dados.dataRetornoPrevista < dados.dataSaida) return;
    this.erroApi = '';
    try {
      const destino = this.destinos.find(d => d.id_destino === Number(dados.destinoId));
      if (!destino) throw new Error('Selecione um destino cadastrado na API.');
      const atividade = await this.api.criarAtividade({
        id_museu: 1, id_destino: destino.id_destino,
        titulo: `${dados.tipo} - ${destino.nome_local}`, tipo_atividade: dados.tipo,
        descricao: `[Responsável]: ${dados.responsavel.trim()}\n[Observações]: ${dados.observacao.trim()}`,
        data_inicio: dados.dataSaida, data_fim_prevista: dados.dataRetornoPrevista || null, status: 'Em andamento'
      });
      await Promise.all(dados.itensSelecionados.map(id => this.api.vincularItem({
        id_atividade: atividade.id_atividade, id_item: id,
        laudo_saida: dados.estadosSaida[id] || 'Bom'
      })));
      this.cancelarCadastro();
      await this.carregarDados();
    } catch (erro) { this.erroApi = this.mensagemErro(erro); await this.carregarDados(); }
  }
  abrirRetorno(movimentacao: Movimentacao): void { this.movimentacaoSelecionada = movimentacao; this.mostrarRetorno = true; }
  cancelarRetorno(): void { this.mostrarRetorno = false; this.movimentacaoSelecionada = null; }
  async registrarRetorno(): Promise<void> {
    const m = this.movimentacaoSelecionada;
    if (!m) return;
    this.erroApi = '';
    try {
      await Promise.all([
        this.api.atualizarAtividade(m.id, { status: 'Concluída', data_fim_real: this.dataHoje() }),
        ...m.itens.map(item => this.api.atualizarLaudo(m.id, item.idItem, {
          laudo_saida: item.estadoNaSaida, laudo_retorno: item.estadoNoRetorno || item.estadoNaSaida
        }))
      ]);
      this.cancelarRetorno();
      await this.carregarDados();
    } catch (erro) { this.erroApi = this.mensagemErro(erro); }
  }
}
