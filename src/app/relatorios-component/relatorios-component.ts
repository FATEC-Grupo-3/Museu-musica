import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AcervoApiService,
  ApiAtividade,
  ApiAtividadeItem,
  ApiCategoria,
  ApiDestinoCompleto,
  ApiInstituicao,
  ApiItem,
  normalizarEstadoConservacao,
} from '../services/acervo-api.service';
import { AuthService } from '../services/auth.service';
import { AppShellHeaderComponent } from '../shared/app-shell-header/app-shell-header';
import { AppShellFooterComponent } from '../shared/app-shell-footer/app-shell-footer';
import { PageHeaderComponent } from '../shared/page-header/page-header';
import { StatusBadgeComponent } from '../shared/status-badge/status-badge';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';

interface GrupoContagem {
  nome: string;
  quantidade: number;
  percentual: number;
}

interface ItemExternoRelatorio {
  id_item: number;
  titulo: string;
  categoria: string;
  atividade: string;
  destino: string;
  instituicao: string;
  data_inicio: string;
  data_fim_prevista: string;
}

interface AtividadeAtrasadaRelatorio {
  id_atividade: number;
  titulo: string;
  tipo: string;
  destino: string;
  data_fim_prevista: string;
  dias_atraso: number;
  status: string;
}

interface DestinoUsoRelatorio {
  id_destino: number;
  nome_local: string;
  cidade: string;
  instituicao: string;
  total_atividades: number;
  em_andamento: number;
}

interface HistoricoItemRelatorio {
  id_atividade: number;
  atividade: string;
  tipo: string;
  destino: string;
  data_saida: string;
  data_retorno: string;
  status: string;
  laudo_saida: string;
  laudo_retorno: string;
  divergencia_laudo: boolean;
}

@Component({
  selector: 'app-relatorios-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
    AppShellHeaderComponent,
    AppShellFooterComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    FeedbackBannerComponent,
  ],
  templateUrl: './relatorios-component.html',
  styleUrl: './relatorios-component.css',
})
export class RelatoriosComponent implements OnInit {
  itens: ApiItem[] = [];
  categorias: ApiCategoria[] = [];
  atividades: ApiAtividade[] = [];
  relacoes: ApiAtividadeItem[] = [];
  destinos: ApiDestinoCompleto[] = [];
  instituicoes: ApiInstituicao[] = [];

  itemSelecionadoId = 0;
  carregando = false;
  erro = '';

  readonly dataGeracao = new Date();

  constructor(
    private readonly api: AcervoApiService,
    private readonly auth: AuthService,
    private readonly router: Router,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (!this.auth.obterSessao()) {
      void this.router.navigate(['/login']);
      return;
    }
    void this.carregar();
  }

  async carregar(): Promise<void> {
    this.carregando = true;
    this.erro = '';
    try {
      const [itens, categorias, atividades, relacoes, destinos, instituicoes] = await Promise.all([
        this.api.listarItens(),
        this.api.listarCategorias(),
        this.api.listarAtividades(),
        this.api.listarAtividadesItem(),
        this.api.listarDestinosCompletos(),
        this.api.listarInstituicoes(),
      ]);
      this.itens = itens;
      this.categorias = categorias;
      this.atividades = atividades;
      this.relacoes = relacoes;
      this.destinos = destinos;
      this.instituicoes = instituicoes;
      if (this.itens.length > 0 && !this.itemSelecionadoId) {
        this.itemSelecionadoId = this.itens[0].id_item;
      }
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.carregando = false;
    }
  }

  private hojeIso(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  get itensPorCategoria(): GrupoContagem[] {
    const catMap = new Map(this.categorias.map((c) => [c.id_categoria, c.nome]));
    const contagens = new Map<string, number>();
    for (const item of this.itens) {
      const nome = catMap.get(item.id_categoria) ?? 'Sem categoria';
      contagens.set(nome, (contagens.get(nome) ?? 0) + 1);
    }
    const total = this.itens.length;
    return [...contagens.entries()]
      .map(([nome, quantidade]) => ({
        nome,
        quantidade,
        percentual: total > 0 ? Math.round((quantidade / total) * 100) : 0,
      }))
      .sort((a, b) => b.quantidade - a.quantidade);
  }

  get itensPorConservacao(): GrupoContagem[] {
    const contagens = new Map<string, number>();
    for (const item of this.itens) {
      const estado = normalizarEstadoConservacao(item.estado_conservacao);
      contagens.set(estado, (contagens.get(estado) ?? 0) + 1);
    }
    const total = this.itens.length;
    return [...contagens.entries()]
      .map(([nome, quantidade]) => ({
        nome,
        quantidade,
        percentual: total > 0 ? Math.round((quantidade / total) * 100) : 0,
      }))
      .sort((a, b) => b.quantidade - a.quantidade);
  }

  get totalForaMuseu(): number {
    const ativas = new Set(this.atividades.filter((a) => a.status === 'Em andamento').map((a) => a.id_atividade));
    return new Set(this.relacoes.filter((r) => ativas.has(r.id_atividade)).map((r) => r.id_item)).size;
  }

  get totalNoMuseu(): number {
    return Math.max(0, this.itens.length - this.totalForaMuseu);
  }

  get atividadesPorStatus(): GrupoContagem[] {
    const statuses = ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'];
    const total = this.atividades.length;
    return statuses.map((nome) => {
      const quantidade = this.atividades.filter((a) => a.status === nome).length;
      return {
        nome,
        quantidade,
        percentual: total > 0 ? Math.round((quantidade / total) * 100) : 0,
      };
    });
  }

  get itensExternos(): ItemExternoRelatorio[] {
    const catMap = new Map(this.categorias.map((c) => [c.id_categoria, c.nome]));
    const destMap = new Map(this.destinos.map((d) => [d.id_destino, d]));
    const instMap = new Map(this.instituicoes.map((i) => [i.id_instituicao, i.nome]));
    const ativasMap = new Map(
      this.atividades.filter((a) => a.status === 'Em andamento').map((a) => [a.id_atividade, a]),
    );

    const lista: ItemExternoRelatorio[] = [];
    for (const rel of this.relacoes) {
      const atv = ativasMap.get(rel.id_atividade);
      if (!atv) continue;
      const item = this.itens.find((i) => i.id_item === rel.id_item);
      if (!item) continue;
      const dest = destMap.get(atv.id_destino);
      lista.push({
        id_item: item.id_item,
        titulo: item.titulo,
        categoria: catMap.get(item.id_categoria) ?? 'Sem categoria',
        atividade: atv.titulo,
        destino: dest?.nome_local ?? 'Destino não encontrado',
        instituicao: dest ? (instMap.get(dest.id_instituicao) ?? '') : '',
        data_inicio: String(atv.data_inicio).slice(0, 10),
        data_fim_prevista: atv.data_fim_prevista ? String(atv.data_fim_prevista).slice(0, 10) : '',
      });
    }
    return lista;
  }

  get atividadesAtrasadas(): AtividadeAtrasadaRelatorio[] {
    const hoje = this.hojeIso();
    const hojeMs = Date.parse(hoje);
    const destMap = new Map(this.destinos.map((d) => [d.id_destino, d.nome_local]));

    return this.atividades
      .filter((a) => {
        const prev = a.data_fim_prevista ? String(a.data_fim_prevista).slice(0, 10) : '';
        const real = a.data_fim_real ? String(a.data_fim_real).slice(0, 10) : '';
        return Boolean(prev) && prev < hoje && !real && a.status !== 'Concluída' && a.status !== 'Cancelada';
      })
      .map((a) => {
        const prev = String(a.data_fim_prevista).slice(0, 10);
        const dias = Math.max(1, Math.round((hojeMs - Date.parse(prev)) / 86_400_000));
        return {
          id_atividade: a.id_atividade,
          titulo: a.titulo,
          tipo: a.tipo_atividade || 'Atividade',
          destino: destMap.get(a.id_destino) ?? 'Destino não encontrado',
          data_fim_prevista: prev,
          dias_atraso: dias,
          status: a.status,
        };
      })
      .sort((a, b) => b.dias_atraso - a.dias_atraso);
  }

  get destinosUtilizados(): DestinoUsoRelatorio[] {
    const instMap = new Map(this.instituicoes.map((i) => [i.id_instituicao, i.nome]));
    return this.destinos
      .map((d) => {
        const doDestino = this.atividades.filter((a) => a.id_destino === d.id_destino);
        return {
          id_destino: d.id_destino,
          nome_local: d.nome_local,
          cidade: d.uf ? `${d.cidade}/${d.uf}` : d.cidade,
          instituicao: instMap.get(d.id_instituicao) ?? 'Instituição não encontrada',
          total_atividades: doDestino.length,
          em_andamento: doDestino.filter((a) => a.status === 'Em andamento').length,
        };
      })
      .sort((a, b) => b.total_atividades - a.total_atividades);
  }

  get historicoExposicoes(): Array<ApiAtividade & { destino_nome: string; total_itens: number }> {
    const destMap = new Map(this.destinos.map((d) => [d.id_destino, d.nome_local]));
    return this.atividades
      .filter((a) => {
        const t = (a.tipo_atividade ?? '').trim().toLowerCase();
        return t === 'exposição' || t === 'exposicao';
      })
      .map((a) => ({
        ...a,
        destino_nome: destMap.get(a.id_destino) ?? 'Destino não encontrado',
        total_itens: this.relacoes.filter((r) => r.id_atividade === a.id_atividade).length,
      }))
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)));
  }

  get historicoDoItemSelecionado(): HistoricoItemRelatorio[] {
    if (!this.itemSelecionadoId) return [];
    const destMap = new Map(this.destinos.map((d) => [d.id_destino, d.nome_local]));
    return this.relacoes
      .filter((r) => r.id_item === +this.itemSelecionadoId)
      .map((r) => {
        const atv = this.atividades.find((a) => a.id_atividade === r.id_atividade);
        const saida = r.laudo_saida ?? '';
        const retorno = r.laudo_retorno ?? '';
        const divergencia = Boolean(saida && retorno && saida.trim().toLowerCase() !== retorno.trim().toLowerCase());
        return {
          id_atividade: r.id_atividade,
          atividade: atv?.titulo ?? `Atividade #${r.id_atividade}`,
          tipo: atv?.tipo_atividade ?? 'Atividade',
          destino: atv ? (destMap.get(atv.id_destino) ?? 'Destino não encontrado') : '—',
          data_saida: atv?.data_inicio ? String(atv.data_inicio).slice(0, 10) : '',
          data_retorno: atv?.data_fim_real ? String(atv.data_fim_real).slice(0, 10) : '',
          status: atv?.status ?? '—',
          laudo_saida: saida || 'Não registrado',
          laudo_retorno: retorno || 'Não registrado',
          divergencia_laudo: divergencia,
        };
      })
      .sort((a, b) => b.data_saida.localeCompare(a.data_saida));
  }

  imprimir(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}
