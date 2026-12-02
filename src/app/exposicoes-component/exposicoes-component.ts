import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AcervoApiService,
  ApiAtividade,
  ApiAtividadeItem,
  ApiDestinoCompleto,
  ApiInstituicao,
  ApiItem,
  normalizarEstadoConservacao,
} from '../services/acervo-api.service';
import { AuthService, UsuarioSessao } from '../services/auth.service';
import { AppShellHeaderComponent } from '../shared/app-shell-header/app-shell-header';
import { AppShellFooterComponent } from '../shared/app-shell-footer/app-shell-footer';
import { PageHeaderComponent } from '../shared/page-header/page-header';
import { StatusBadgeComponent } from '../shared/status-badge/status-badge';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog';

interface ItemExposicaoView {
  id_item: number;
  titulo: string;
  laudo_saida: string;
  laudo_retorno: string;
}

interface ExposicaoView {
  id: number;
  titulo: string;
  id_destino: number;
  destino: string;
  instituicao: string;
  inicio: string;
  fimPrevisto: string;
  fimReal: string;
  status: string;
  atrasada: boolean;
  itens: ItemExposicaoView[];
  descricao: string;
}

@Component({
  selector: 'app-exposicoes-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DatePipe,
    RouterLink,
    AppShellHeaderComponent,
    AppShellFooterComponent,
    PageHeaderComponent,
    StatusBadgeComponent,
    FeedbackBannerComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: './exposicoes-component.html',
  styleUrl: './exposicoes-component.css',
})
export class ExposicoesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  usuario: UsuarioSessao = { usuario: '', nome: 'Usuário', cargo: '' };
  exposicoes: ExposicaoView[] = [];
  destinos: ApiDestinoCompleto[] = [];
  instituicoes: ApiInstituicao[] = [];
  itens: ApiItem[] = [];
  itensDisponiveis: ApiItem[] = [];
  itensSelecionados: number[] = [];
  laudosSaidaForm: Record<number, string> = {};

  busca = '';
  filtroStatus = 'Todos';
  filtroDestino = 0;

  carregando = false;
  salvando = false;
  erro = '';
  sucesso = '';

  mostrarFormulario = false;
  editandoId: number | null = null;
  exposicaoLaudos: ExposicaoView | null = null;
  exposicaoExcluir: ExposicaoView | null = null;
  excluindo = false;

  readonly statusOptions = ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'];

  formulario = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    id_destino: [0, Validators.min(1)],
    status: ['Planejada', Validators.required],
    data_inicio: ['', Validators.required],
    data_fim_prevista: [''],
    data_fim_real: [''],
    descricao: [''],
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

  get totalPlanejadas(): number {
    return this.exposicoes.filter((e) => e.status === 'Planejada').length;
  }

  get totalEmAndamento(): number {
    return this.exposicoes.filter((e) => e.status === 'Em andamento').length;
  }

  get totalConcluidas(): number {
    return this.exposicoes.filter((e) => e.status === 'Concluída').length;
  }

  get exposicoesFiltradas(): ExposicaoView[] {
    const q = this.busca.trim().toLowerCase();
    return this.exposicoes.filter((e) => {
      const textoMatch =
        !q ||
        [e.titulo, e.destino, e.instituicao, e.descricao, ...e.itens.map((i) => i.titulo)].some((v) =>
          v.toLowerCase().includes(q),
        );
      const statusMatch = this.filtroStatus === 'Todos' || e.status === this.filtroStatus;
      const destMatch = !this.filtroDestino || e.id_destino === +this.filtroDestino;
      return textoMatch && statusMatch && destMatch;
    });
  }

  private hoje(): string {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  }

  private data(valor: string | Date | null | undefined): string {
    if (!valor) return '';
    if (typeof valor === 'string') return valor.slice(0, 10);
    return new Date(valor).toISOString().slice(0, 10);
  }

  async carregar(): Promise<void> {
    this.carregando = true;
    this.erro = '';
    try {
      const [atividades, relacoes, itens, destinos, instituicoes] = await Promise.all([
        this.api.listarAtividades(),
        this.api.listarAtividadesItem(),
        this.api.listarItens(),
        this.api.listarDestinosCompletos(),
        this.api.listarInstituicoes(),
      ]);

      this.itens = itens;
      this.destinos = destinos;
      this.instituicoes = instituicoes;

      const ativas = new Set(atividades.filter((a) => a.status === 'Em andamento').map((a) => a.id_atividade));
      const itensOcupados = new Set(relacoes.filter((r) => ativas.has(r.id_atividade)).map((r) => r.id_item));
      this.itensDisponiveis = itens.filter((i) => !itensOcupados.has(i.id_item));

      this.exposicoes = atividades
        .filter((a) => {
          const t = (a.tipo_atividade ?? '').trim().toLowerCase();
          return t === 'exposição' || t === 'exposicao';
        })
        .map((a) => this.mapear(a, relacoes, itens, destinos, instituicoes))
        .sort((a, b) => b.inicio.localeCompare(a.inicio) || b.id - a.id);
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.carregando = false;
    }
  }

  private mapear(
    a: ApiAtividade,
    relacoes: ApiAtividadeItem[],
    itens: ApiItem[],
    destinos: ApiDestinoCompleto[],
    instituicoes: ApiInstituicao[],
  ): ExposicaoView {
    const dest = destinos.find((d) => d.id_destino === a.id_destino);
    const inst = dest ? instituicoes.find((i) => i.id_instituicao === dest.id_instituicao) : undefined;
    const inicio = this.data(a.data_inicio);
    const fimPrevisto = this.data(a.data_fim_prevista);
    const fimReal = this.data(a.data_fim_real);
    const atrasada =
      Boolean(fimPrevisto) &&
      fimPrevisto < this.hoje() &&
      !fimReal &&
      a.status !== 'Concluída' &&
      a.status !== 'Cancelada';

    const vinculados: ItemExposicaoView[] = relacoes
      .filter((r) => r.id_atividade === a.id_atividade)
      .map((r) => ({
        id_item: r.id_item,
        titulo: itens.find((i) => i.id_item === r.id_item)?.titulo ?? `Item #${r.id_item}`,
        laudo_saida: r.laudo_saida ?? '',
        laudo_retorno: r.laudo_retorno ?? '',
      }));

    return {
      id: a.id_atividade,
      titulo: a.titulo,
      id_destino: a.id_destino,
      destino: dest?.nome_local ?? 'Destino não encontrado',
      instituicao: inst?.nome ?? '',
      inicio,
      fimPrevisto,
      fimReal,
      status: a.status,
      atrasada,
      itens: vinculados,
      descricao: (a.descricao ?? '').replace(/^\[Responsável\]: .*\n?/, '').replace(/^\[Observações\]: /, ''),
    };
  }

  abrirFormulario(): void {
    this.editandoId = null;
    this.formulario.reset({
      titulo: '',
      id_destino: 0,
      status: 'Planejada',
      data_inicio: this.hoje(),
      data_fim_prevista: '',
      data_fim_real: '',
      descricao: '',
    });
    this.itensSelecionados = [];
    this.laudosSaidaForm = {};
    this.erro = '';
    this.mostrarFormulario = true;
  }

  editar(exposicao: ExposicaoView): void {
    this.editandoId = exposicao.id;
    this.formulario.patchValue({
      titulo: exposicao.titulo,
      id_destino: exposicao.id_destino,
      status: exposicao.status,
      data_inicio: exposicao.inicio,
      data_fim_prevista: exposicao.fimPrevisto,
      data_fim_real: exposicao.fimReal,
      descricao: exposicao.descricao,
    });
    this.itensSelecionados = exposicao.itens.map((i) => i.id_item);
    this.laudosSaidaForm = {};
    for (const item of exposicao.itens) {
      this.laudosSaidaForm[item.id_item] = item.laudo_saida;
    }
    this.erro = '';
    this.mostrarFormulario = true;
  }

  get itensParaSelecao(): ApiItem[] {
    return this.itens.filter(
      (i) =>
        this.itensSelecionados.includes(i.id_item) ||
        this.itensDisponiveis.some((d) => d.id_item === i.id_item),
    );
  }

  alternarItem(id: number, marcado: boolean): void {
    if (marcado) {
      this.itensSelecionados = [...new Set([...this.itensSelecionados, id])];
      if (!this.laudosSaidaForm[id]) {
        const item = this.itens.find((i) => i.id_item === id);
        this.laudosSaidaForm[id] = normalizarEstadoConservacao(item?.estado_conservacao);
      }
    } else {
      this.itensSelecionados = this.itensSelecionados.filter((itemId) => itemId !== id);
    }
  }

  async salvarExposicao(): Promise<void> {
    if (this.formulario.invalid || this.itensSelecionados.length === 0) {
      this.formulario.markAllAsTouched();
      return;
    }
    const f = this.formulario.getRawValue();
    if (f.data_fim_prevista && f.data_fim_prevista < f.data_inicio) {
      this.erro = 'A data prevista de término deve ser igual ou posterior à data de início.';
      return;
    }
    if (f.data_fim_real && f.data_fim_real < f.data_inicio) {
      this.erro = 'A data de término real deve ser igual ou posterior à data de início.';
      return;
    }

    this.salvando = true;
    this.erro = '';
    this.sucesso = '';

    try {
      const payload = {
        id_museu: this.api.museumId,
        id_destino: Number(f.id_destino),
        titulo: f.titulo.trim(),
        descricao: f.descricao.trim(),
        tipo_atividade: 'Exposição',
        data_inicio: f.data_inicio,
        data_fim_prevista: f.data_fim_prevista || null,
        data_fim_real: f.data_fim_real || null,
        status: f.status,
      };

      if (this.editandoId) {
        const atual = this.exposicoes.find((e) => e.id === this.editandoId);
        const idsAtuais = new Set((atual?.itens ?? []).map((i) => i.id_item));
        await this.api.atualizarAtividade(this.editandoId, payload);

        await Promise.all([
          ...this.itensSelecionados
            .filter((id) => !idsAtuais.has(id))
            .map((id) =>
              this.api.vincularItem({
                id_atividade: this.editandoId!,
                id_item: id,
                laudo_saida: this.laudosSaidaForm[id]?.trim() || null,
              }),
            ),
          ...[...idsAtuais]
            .filter((id) => !this.itensSelecionados.includes(id))
            .map((id) => this.api.removerVinculoItem(this.editandoId!, id)),
        ]);
        this.sucesso = `Exposição “${f.titulo.trim()}” atualizada.`;
      } else {
        const atividade = await this.api.criarAtividade(payload);
        await Promise.all(
          this.itensSelecionados.map((id) =>
            this.api.vincularItem({
              id_atividade: atividade.id_atividade,
              id_item: id,
              laudo_saida: this.laudosSaidaForm[id]?.trim() || null,
            }),
          ),
        );
        this.sucesso = `Exposição “${f.titulo.trim()}” cadastrada com ${this.itensSelecionados.length} ${this.itensSelecionados.length === 1 ? 'peça' : 'peças'}.`;
      }

      this.mostrarFormulario = false;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
      await this.carregar();
    } finally {
      this.salvando = false;
    }
  }

  async criarExposicao(): Promise<void> {
    await this.salvarExposicao();
  }

  async alterarStatus(exposicao: ExposicaoView, status: 'Em andamento' | 'Concluída' | 'Cancelada'): Promise<void> {
    this.erro = '';
    this.sucesso = '';
    try {
      const dados: Record<string, unknown> = { status };
      if (status === 'Concluída' && !exposicao.fimReal) {
        dados['data_fim_real'] = this.hoje();
      }
      await this.api.atualizarAtividade(exposicao.id, dados);
      this.sucesso =
        status === 'Concluída'
          ? 'Exposição concluída e retorno real registrado.'
          : status === 'Cancelada'
            ? 'Exposição cancelada.'
            : 'Exposição iniciada.';
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    }
  }

  abrirLaudos(exposicao: ExposicaoView): void {
    this.exposicaoLaudos = {
      ...exposicao,
      itens: exposicao.itens.map((i) => ({ ...i })),
    };
  }

  async salvarLaudos(): Promise<void> {
    if (!this.exposicaoLaudos) return;
    this.salvando = true;
    this.erro = '';
    this.sucesso = '';
    try {
      await Promise.all(
        this.exposicaoLaudos.itens.map((item) =>
          this.api.atualizarLaudo(this.exposicaoLaudos!.id, item.id_item, {
            laudo_saida: item.laudo_saida.trim() || null,
            laudo_retorno: item.laudo_retorno.trim() || null,
          }),
        ),
      );
      this.sucesso = `Laudos da exposição “${this.exposicaoLaudos.titulo}” atualizados.`;
      this.exposicaoLaudos = null;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.salvando = false;
    }
  }

  solicitarExclusao(exposicao: ExposicaoView): void {
    if (!this.isAdmin) {
      this.erro = 'A exclusão de exposições é restrita a usuários com perfil Administrador.';
      return;
    }
    this.exposicaoExcluir = exposicao;
  }

  async confirmarExclusao(): Promise<void> {
    if (!this.exposicaoExcluir) return;
    this.excluindo = true;
    this.erro = '';
    this.sucesso = '';
    try {
      await this.api.excluirAtividade(this.exposicaoExcluir.id);
      this.sucesso = `Exposição “${this.exposicaoExcluir.titulo}” removida.`;
      this.exposicaoExcluir = null;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.excluindo = false;
    }
  }

  sair(): void {
    this.auth.sair();
  }
}
