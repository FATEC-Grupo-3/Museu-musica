import { sessaoGet, sessaoSet, sessaoRemove } from '../ssr-safe';

import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AcervoApiService, ApiCategoria, ApiItem } from '../services/acervo-api.service';

interface UsuarioLogado {
  usuario: string;
  nome: string;
  cargo: string;
}

interface ItemAcervo {
  id: number;
  nome: string;
  categoria: string;
  localizacao: string;
  situacao: 'No museu' | 'Fora do museu';
  conservacao: string;
  descricao: string;
}

@Component({
  selector: 'app-dashboard-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
    RouterLink
  ],
  templateUrl: './dashboard-component.html',
  styleUrl: './dashboard-component.css'
})
export class DashboardComponent implements OnInit {

  usuario = {
    usuario: '',
    nome: 'Usuário',
    cargo: ''
  };

  dataAtual = new Date();

  itens: ItemAcervo[] = [];
  categorias: ApiCategoria[] = [];
  exposicoesAtivas = 0;
  erroApi = '';
  carregando = false;

  mostrarFormulario = false;

  novoItem: ItemAcervo = this.criarItemVazio();

  constructor(
    private router: Router,
    private api: AcervoApiService,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const dados = sessaoGet('usuarioLogado');

    if (!dados) {
      this.router.navigate(['/login']);
      return;
    }

    try {
      const usuarioLogado: UsuarioLogado = JSON.parse(dados);

      this.usuario = {
        usuario: usuarioLogado.usuario ?? '',
        nome: usuarioLogado.nome ?? 'Usuário',
        cargo: usuarioLogado.cargo ?? ''
      };
    } catch {
      sessaoRemove('usuarioLogado');
      this.router.navigate(['/login']);
      return;
    }

    void this.carregarAcervo();
  }

  private async carregarAcervo(): Promise<void> {
    this.carregando = true;
    this.erroApi = '';
    try {
      const [itens, categorias, atividades, relacoes] = await Promise.all([
        this.api.listarItens(), this.api.listarCategorias(),
        this.api.listarAtividades(), this.api.listarAtividadesItem()
      ]);
      this.categorias = categorias;
      const atividadesAtivas = new Set(atividades.filter(a => a.status === 'Em andamento').map(a => a.id_atividade));
      this.exposicoesAtivas = atividades.filter(a =>
        a.tipo_atividade?.toLowerCase() === 'exposição' && a.status === 'Em andamento'
      ).length;
      const itensFora = new Set(relacoes.filter(r => atividadesAtivas.has(r.id_atividade)).map(r => r.id_item));
      this.itens = itens.map((item: ApiItem) => ({
        id: item.id_item,
        nome: item.titulo,
        categoria: categorias.find(c => c.id_categoria === item.id_categoria)?.nome ?? 'Sem categoria',
        localizacao: item.descricao?.match(/\[Localização\]: ([^\n]*)/)?.[1] ?? 'Não informada',
        situacao: itensFora.has(item.id_item) ? 'Fora do museu' : 'No museu',
        conservacao: item.estado_conservacao ?? 'Bom',
        descricao: item.descricao?.replace(/^\[Localização\]: [^\n]*\n?/, '') ?? ''
      }));
    } catch (erro) {
      this.erroApi = this.mensagemErro(erro);
    } finally {
      this.carregando = false;
    }
  }

  private mensagemErro(erro: unknown): string {
    const httpErro = erro as { error?: { erro?: string; mensagem?: string }; message?: string };
    return httpErro.error?.erro ?? httpErro.error?.mensagem ?? httpErro.message ?? 'Não foi possível conectar à API.';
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
      descricao: ''
    };
  }

  get totalAcervo(): number {
    return this.itens.length;
  }

  get totalNoMuseu(): number {
    return this.itens.filter(
      item => item.situacao === 'No museu'
    ).length;
  }

  get totalForaMuseu(): number {
    return this.itens.filter(
      item => item.situacao === 'Fora do museu'
    ).length;
  }

  get percentualNoMuseu(): string {
    if (this.totalAcervo === 0) return '0,0';

    return (
      (this.totalNoMuseu / this.totalAcervo) * 100
    ).toFixed(1).replace('.', ',');
  }

  get percentualForaMuseu(): string {
    if (this.totalAcervo === 0) return '0,0';

    return (
      (this.totalForaMuseu / this.totalAcervo) * 100
    ).toFixed(1).replace('.', ',');
  }

  get totalExposicoes(): number {
    return this.exposicoesAtivas;
  }

  // Abre o popup de cadastro
  abrirFormulario(): void {
    this.novoItem = this.criarItemVazio();
    this.mostrarFormulario = true;
  }

  // Fecha o popup e limpa os campos
  cancelarCadastro(): void {
    this.novoItem = this.criarItemVazio();
    this.mostrarFormulario = false;
  }

  // Salva o novo item
  async adicionarItem(): Promise<void> {
    const nome = this.novoItem.nome.trim();
    const categoria = this.novoItem.categoria.trim();
    const localizacao = this.novoItem.localizacao.trim();

    if (!nome || !categoria || !localizacao) {
      return;
    }

    const categoriaApi = this.categorias.find(c => c.nome === categoria);
    if (!categoriaApi) {
      this.erroApi = 'A categoria selecionada não existe na API. Cadastre-a primeiro.';
      return;
    }
    this.erroApi = '';
    try {
      await this.api.criarItem({
        id_categoria: categoriaApi.id_categoria,
        titulo: nome,
        descricao: `[Localização]: ${localizacao}\n${this.novoItem.descricao.trim()}`,
        estado_conservacao: this.novoItem.conservacao,
        // A validação atual da API exige estes campos, embora o banco não os persista.
        ano_publicacao: new Date().getFullYear(),
        quantidade: 1
      });
      await this.carregarAcervo();
      this.cancelarCadastro();
    } catch (erro) {
      this.erroApi = this.mensagemErro(erro);
    }
  }

  // Remove um item
  async removerItem(id: number): Promise<void> {
    this.erroApi = '';
    try {
      await this.api.removerItem(id);
      this.itens = this.itens.filter(item => item.id !== id);
    } catch (erro) {
      this.erroApi = this.mensagemErro(erro);
    }
  }

  // Altera a situação do item
  alterarSituacao(
    id: number,
    situacao: 'No museu' | 'Fora do museu'
  ): void {
    // A API não possui endpoint/campo para alterar a localização física do item.
  }

  // Encerra a sessão
  sair(): void {
    if (isPlatformBrowser(this.platformId)) {
      sessaoRemove('usuarioLogado');
    }

    this.router.navigate(['/login']);
  }
}
