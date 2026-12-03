import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AcervoApiService,
  ApiAtividade,
  ApiAtividadeItem,
  ApiDestinoCompleto,
  ApiInstituicao,
  ApiItem,
} from '../services/acervo-api.service';
import { AuthService, UsuarioSessao } from '../services/auth.service';
import { AppShellHeaderComponent } from '../shared/app-shell-header/app-shell-header';
import { AppShellFooterComponent } from '../shared/app-shell-footer/app-shell-footer';
import { PageHeaderComponent } from '../shared/page-header/page-header';
import { StatusBadgeComponent } from '../shared/status-badge/status-badge';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog';
import { PaginationComponent } from '../shared/pagination/pagination';

@Component({
  selector: 'app-atividades-component',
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
  templateUrl: './atividades-component.html',
  styleUrl: './atividades-component.css',
})
export class AtividadesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  usuario: UsuarioSessao = { usuario: '', nome: 'Usuário', cargo: '' };
  atividades: ApiAtividade[] = [];
  destinos: ApiDestinoCompleto[] = [];
  instituicoesNomes = new Map<number, string>();
  itens: ApiItem[] = [];
  relacoes: ApiAtividadeItem[] = [];

  carregando = false;
  salvando = false;
  excluindo = false;
  erro = '';
  sucesso = '';

  busca = '';
  filtroStatus = 'Todos';
  filtroDestino = 0;
  filtroInstituicao = 0;
  periodoInicio = '';
  periodoFim = '';

  paginaAtual = 1;
  readonly itensPorPagina = 10;

  mostrarFormulario = false;
  selecionada: ApiAtividade | null = null;
  atividadeExcluir: ApiAtividade | null = null;
  selecionados: number[] = [];
  editandoId: number | null = null;

  readonly statusOptions = ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'];

  form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    id_destino: [0, Validators.min(1)],
    tipo_atividade: ['', [Validators.required, Validators.maxLength(50)]],
    descricao: [''],
    data_inicio: ['', Validators.required],
    data_fim_prevista: [''],
    data_fim_real: [''],
    status: ['Planejada', Validators.required],
    local_externo: ['', Validators.maxLength(100)],
    email_contato: ['', Validators.email],
    telefone_contato: ['', Validators.maxLength(20)],
  });

  laudos: Record<number, { laudo_saida: string; laudo_retorno: string }> = {};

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

  get instituicoes() {
    return [
      ...new Map(
        this.destinos.map(
          (d) =>
            [
              d.id_instituicao,
              { id: d.id_instituicao, nome: this.instituicoesNomes.get(d.id_instituicao) ?? `Instituição ${d.id_instituicao}` },
            ] as const,
        ),
      ).values(),
    ];
  }

  async carregar(): Promise<void> {
    this.carregando = true;
    this.erro = '';
    try {
      const [atividades, destinos, itens, relacoes, instituicoes] = await Promise.all([
        this.api.listarAtividades(),
        this.api.listarDestinosCompletos(),
        this.api.listarItens(),
        this.api.listarAtividadesItem(),
        this.api.listarInstituicoes(),
      ]);
      this.atividades = atividades;
      this.destinos = destinos;
      this.itens = itens;
      this.relacoes = relacoes;
      this.instituicoesNomes = new Map(instituicoes.map((i: ApiInstituicao) => [i.id_instituicao, i.nome] as const));
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.carregando = false;
    }
  }

  get filtradas(): ApiAtividade[] {
    const q = this.busca.toLowerCase().trim();
    return this.atividades
      .filter((a) => {
        const dest = this.destinos.find((d) => d.id_destino === a.id_destino);
        const texto = `${a.titulo} ${a.tipo_atividade} ${dest?.nome_local ?? ''} ${dest?.cidade ?? ''}`.toLowerCase();
        const data = String(a.data_inicio).slice(0, 10);
        return (
          (!q || texto.includes(q)) &&
          (this.filtroStatus === 'Todos' || a.status === this.filtroStatus) &&
          (!this.filtroDestino || a.id_destino === +this.filtroDestino) &&
          (!this.filtroInstituicao || dest?.id_instituicao === +this.filtroInstituicao) &&
          (!this.periodoInicio || data >= this.periodoInicio) &&
          (!this.periodoFim || data <= this.periodoFim)
        );
      })
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)) || b.id_atividade - a.id_atividade);
  }

  get paginadas(): ApiAtividade[] {
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    return this.filtradas.slice(inicio, inicio + this.itensPorPagina);
  }

  aoAlterarFiltro(): void {
    this.paginaAtual = 1;
  }

  limparFiltros(): void {
    this.busca = '';
    this.filtroStatus = 'Todos';
    this.filtroDestino = 0;
    this.filtroInstituicao = 0;
    this.periodoInicio = '';
    this.periodoFim = '';
    this.paginaAtual = 1;
  }

  destinoNome(id: number): string {
    return this.destinos.find((d) => d.id_destino === id)?.nome_local ?? 'Destino indisponível';
  }

  quantidadeItens(id: number): number {
    return this.relacoes.filter((r) => r.id_atividade === id).length;
  }

  itensDa(atividadeId: number): ApiAtividadeItem[] {
    return this.relacoes.filter((r) => r.id_atividade === atividadeId);
  }

  itemNome(id: number): string {
    return this.itens.find((i) => i.id_item === id)?.titulo ?? `Item ${id}`;
  }

  abrirNovo(): void {
    this.editandoId = null;
    this.selecionados = [];
    this.form.reset({
      titulo: '',
      id_destino: 0,
      tipo_atividade: '',
      descricao: '',
      data_inicio: this.hoje(),
      data_fim_prevista: '',
      data_fim_real: '',
      status: 'Planejada',
      local_externo: '',
      email_contato: '',
      telefone_contato: '',
    });
    this.erro = '';
    this.mostrarFormulario = true;
  }

  editar(a: ApiAtividade): void {
    this.editandoId = a.id_atividade;
    this.selecionados = this.itensDa(a.id_atividade).map((r) => r.id_item);
    this.form.patchValue({
      titulo: a.titulo,
      id_destino: a.id_destino,
      tipo_atividade: a.tipo_atividade,
      descricao: a.descricao ?? '',
      data_inicio: String(a.data_inicio).slice(0, 10),
      data_fim_prevista: a.data_fim_prevista ? String(a.data_fim_prevista).slice(0, 10) : '',
      data_fim_real: a.data_fim_real ? String(a.data_fim_real).slice(0, 10) : '',
      status: a.status,
      local_externo: a.local_externo ?? '',
      email_contato: a.email_contato ?? '',
      telefone_contato: a.telefone_contato ?? '',
    });
    this.erro = '';
    this.mostrarFormulario = true;
  }

  alternarItem(id: number, checked: boolean): void {
    this.selecionados = checked
      ? [...new Set([...this.selecionados, id])]
      : this.selecionados.filter((v) => v !== id);
  }

  get disponiveis(): ApiItem[] {
    return this.itens.filter(
      (i) =>
        this.selecionados.includes(i.id_item) ||
        !this.relacoes.some(
          (r) =>
            r.id_item === i.id_item &&
            this.atividades.some((a) => a.id_atividade === r.id_atividade && a.status === 'Em andamento'),
        ),
    );
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.data_fim_prevista && v.data_fim_prevista < v.data_inicio) {
      this.erro = 'A data final prevista deve ser igual ou posterior à data de início.';
      return;
    }
    if (v.data_fim_real && v.data_fim_real < v.data_inicio) {
      this.erro = 'A data final real deve ser igual ou posterior à data de início.';
      return;
    }

    this.salvando = true;
    this.erro = '';
    this.sucesso = '';
    try {
      const body = {
        ...v,
        id_museu: this.api.museumId,
        id_destino: Number(v.id_destino),
        data_fim_prevista: v.data_fim_prevista || null,
        data_fim_real: v.data_fim_real || null,
        email_contato: v.email_contato || null,
        telefone_contato: v.telefone_contato || null,
        local_externo: v.local_externo || null,
      };
      let atividade: ApiAtividade;
      if (this.editandoId) atividade = await this.api.atualizarAtividade(this.editandoId, body);
      else atividade = await this.api.criarAtividade(body);

      const vinculados = this.itensDa(atividade.id_atividade);
      await Promise.all([
        ...this.selecionados
          .filter((id) => !vinculados.some((r) => r.id_item === id))
          .map((id) => this.api.vincularItem({ id_atividade: atividade.id_atividade, id_item: id })),
        ...vinculados
          .filter((r) => !this.selecionados.includes(r.id_item))
          .map((r) => this.api.removerVinculoItem(atividade.id_atividade, r.id_item)),
      ]);
      this.mostrarFormulario = false;
      this.sucesso = this.editandoId ? 'Atividade atualizada com sucesso.' : 'Atividade cadastrada com sucesso.';
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
      await this.carregar();
    } finally {
      this.salvando = false;
    }
  }

  abrirDetalhes(a: ApiAtividade): void {
    this.selecionada = a;
    this.laudos = {};
    for (const r of this.itensDa(a.id_atividade)) {
      this.laudos[r.id_item] = { laudo_saida: r.laudo_saida ?? '', laudo_retorno: r.laudo_retorno ?? '' };
    }
  }

  async salvarLaudos(): Promise<void> {
    if (!this.selecionada) return;
    this.salvando = true;
    this.erro = '';
    try {
      await Promise.all(
        this.itensDa(this.selecionada.id_atividade).map((r) =>
          this.api.atualizarLaudo(this.selecionada!.id_atividade, r.id_item, this.laudos[r.id_item]),
        ),
      );
      this.sucesso = 'Laudos atualizados com sucesso.';
      this.selecionada = null;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.salvando = false;
    }
  }

  solicitarExclusao(a: ApiAtividade): void {
    if (!this.isAdmin) {
      this.erro = 'A exclusão de atividades é restrita a usuários com perfil Administrador.';
      return;
    }
    this.atividadeExcluir = a;
  }

  async confirmarExclusao(): Promise<void> {
    if (!this.atividadeExcluir) return;
    this.excluindo = true;
    this.erro = '';
    try {
      await this.api.excluirAtividade(this.atividadeExcluir.id_atividade);
      this.sucesso = `Atividade “${this.atividadeExcluir.titulo}” removida.`;
      this.atividadeExcluir = null;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.excluindo = false;
    }
  }

  async alterarStatus(a: ApiAtividade, status: 'Em andamento' | 'Concluída' | 'Cancelada'): Promise<void> {
    this.erro = '';
    this.sucesso = '';
    try {
      await this.api.atualizarAtividade(a.id_atividade, {
        data_fim_real: status === 'Concluída' && !a.data_fim_real ? this.hoje() : a.data_fim_real,
        status,
      });
      this.sucesso = `Status alterado para ${status}.`;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    }
  }

  private hoje(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  sair(): void {
    this.auth.sair();
  }
}
