import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  AcervoApiService,
  ApiCategoria,
  ApiContatoInstituicao,
  ApiDestinoCompleto,
  ApiInstituicao,
  ApiItem,
  ApiLocalizacao,
} from '../services/acervo-api.service';
import { AuthService, UsuarioSessao } from '../services/auth.service';
import { AppShellHeaderComponent } from '../shared/app-shell-header/app-shell-header';
import { AppShellFooterComponent } from '../shared/app-shell-footer/app-shell-footer';
import { PageHeaderComponent } from '../shared/page-header/page-header';
import { StatusBadgeComponent } from '../shared/status-badge/status-badge';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog';

type AbaCadastro = 'instituicoes' | 'contatos' | 'destinos' | 'categorias' | 'localizacoes';

@Component({
  selector: 'app-cadastros-component',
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
  ],
  templateUrl: './cadastros-component.html',
  styleUrl: './cadastros-component.css',
})
export class CadastrosComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  usuario: UsuarioSessao = { usuario: '', nome: 'Usuário', cargo: '' };
  aba: AbaCadastro = 'instituicoes';
  instituicoes: ApiInstituicao[] = [];
  contatos: ApiContatoInstituicao[] = [];
  destinos: ApiDestinoCompleto[] = [];
  categorias: ApiCategoria[] = [];
  localizacoes: ApiLocalizacao[] = [];
  itens: ApiItem[] = [];

  busca = '';
  filtroInstituicao = 0;
  filtroItem = 0;
  editando: number | null = null;
  carregando = false;
  salvando = false;
  excluindo = false;
  erro = '';
  sucesso = '';

  pendenteExclusao: { tipo: AbaCadastro; id: number; descricao: string } | null = null;

  instituicaoForm = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    cnpj: ['', [Validators.required, Validators.pattern(/^\d{14}$/)]],
    area_atuacao: ['', Validators.maxLength(100)],
    telefone: ['', Validators.pattern(/^(\d{10,11})?$/)],
    email: ['', Validators.email],
    status: ['Ativo', Validators.required],
  });

  contatoForm = this.fb.nonNullable.group({
    id_instituicao: [0, Validators.min(1)],
    nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    telefone: ['', [Validators.required, Validators.pattern(/^\d{10,11}$/)]],
    email: ['', [Validators.required, Validators.email]],
    cargo: ['', Validators.maxLength(100)],
  });

  destinoForm = this.fb.nonNullable.group({
    id_instituicao: [0, Validators.min(1)],
    nome_local: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    endereco: ['', Validators.maxLength(200)],
    cidade: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    uf: ['', Validators.maxLength(2)],
    cep: ['', Validators.pattern(/^(\d{5}-?\d{3})?$/)],
  });

  categoriaForm = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    descricao: ['', Validators.maxLength(255)],
  });

  localizacaoForm = this.fb.nonNullable.group({
    id_item: [0, Validators.min(1)],
    id_sala: [0, Validators.min(1)],
    data_inicio: ['', Validators.required],
    data_fim: [''],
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

  get abaLabel(): string {
    return (
      {
        instituicoes: 'instituição',
        contatos: 'contato',
        destinos: 'destino',
        categorias: 'categoria',
        localizacoes: 'localização',
      } as const
    )[this.aba];
  }

  instituicaoNome(id: number): string {
    return this.instituicoes.find((i) => i.id_instituicao === id)?.nome ?? 'Instituição indisponível';
  }

  async carregar(): Promise<void> {
    this.carregando = true;
    this.erro = '';
    try {
      const [instituicoes, contatos, destinos, categorias, localizacoes, itens] = await Promise.all([
        this.api.listarInstituicoes(),
        this.api.listarContatosInstituicao(),
        this.api.listarDestinosCompletos(),
        this.api.listarCategorias(),
        this.api.listarLocalizacoes(),
        this.api.listarItens(),
      ]);
      this.instituicoes = instituicoes;
      this.contatos = contatos;
      this.destinos = destinos;
      this.categorias = categorias;
      this.localizacoes = localizacoes;
      this.itens = itens;
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.carregando = false;
    }
  }

  get instituicoesFiltradas(): ApiInstituicao[] {
    const q = this.busca.toLowerCase().trim();
    return this.instituicoes.filter((i) => `${i.nome} ${i.cnpj} ${i.area_atuacao ?? ''}`.toLowerCase().includes(q));
  }

  get contatosFiltrados(): ApiContatoInstituicao[] {
    const q = this.busca.toLowerCase().trim();
    return this.contatos.filter(
      (c) =>
        (!this.filtroInstituicao || c.id_instituicao === +this.filtroInstituicao) &&
        `${c.nome} ${c.email ?? ''} ${c.cargo ?? ''}`.toLowerCase().includes(q),
    );
  }

  get destinosFiltrados(): ApiDestinoCompleto[] {
    const q = this.busca.toLowerCase().trim();
    return this.destinos.filter(
      (d) =>
        (!this.filtroInstituicao || d.id_instituicao === +this.filtroInstituicao) &&
        `${d.nome_local} ${d.cidade} ${d.uf ?? ''}`.toLowerCase().includes(q),
    );
  }

  get categoriasFiltradas(): ApiCategoria[] {
    const q = this.busca.toLowerCase().trim();
    return this.categorias.filter((c) => `${c.nome} ${c.descricao ?? ''}`.toLowerCase().includes(q));
  }

  get localizacoesFiltradas(): ApiLocalizacao[] {
    const q = this.busca.toLowerCase().trim();
    return this.localizacoes
      .filter((l) => {
        const itemMatch = !this.filtroItem || l.id_item === +this.filtroItem;
        const textMatch = !q || `${this.itemNome(l.id_item)} sala ${l.id_sala}`.toLowerCase().includes(q);
        return itemMatch && textMatch;
      })
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)));
  }

  contatosDa(instituicaoId: number): ApiContatoInstituicao[] {
    return this.contatos.filter((c) => c.id_instituicao === instituicaoId);
  }

  itemNome(itemId: number): string {
    return this.itens.find((i) => i.id_item === itemId)?.titulo ?? `Item #${itemId}`;
  }

  setAba(aba: AbaCadastro): void {
    this.aba = aba;
    this.limparEdicao();
    this.busca = '';
  }

  novoContato(instituicaoId: number): void {
    this.setAba('contatos');
    this.contatoForm.patchValue({ id_instituicao: instituicaoId });
  }

  limparEdicao(): void {
    this.editando = null;
    this.erro = '';
    this.instituicaoForm.reset({ nome: '', cnpj: '', area_atuacao: '', telefone: '', email: '', status: 'Ativo' });
    this.contatoForm.reset({ id_instituicao: 0, nome: '', telefone: '', email: '', cargo: '' });
    this.destinoForm.reset({ id_instituicao: 0, nome_local: '', endereco: '', cidade: '', uf: '', cep: '' });
    this.categoriaForm.reset({ nome: '', descricao: '' });
    this.localizacaoForm.reset({ id_item: 0, id_sala: 0, data_inicio: this.hoje(), data_fim: '' });
  }

  private hoje(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  editarInstituicao(i: ApiInstituicao): void {
    this.editando = i.id_instituicao;
    this.instituicaoForm.patchValue({
      nome: i.nome,
      cnpj: i.cnpj,
      area_atuacao: i.area_atuacao ?? '',
      telefone: i.telefone ?? '',
      email: i.email ?? '',
      status: i.status,
    });
  }

  editarContato(c: ApiContatoInstituicao): void {
    this.aba = 'contatos';
    this.editando = c.id_contato;
    this.contatoForm.patchValue({
      id_instituicao: c.id_instituicao,
      nome: c.nome,
      telefone: c.telefone ?? '',
      email: c.email ?? '',
      cargo: c.cargo ?? '',
    });
  }

  editarDestino(d: ApiDestinoCompleto): void {
    this.aba = 'destinos';
    this.editando = d.id_destino;
    this.destinoForm.patchValue({
      id_instituicao: d.id_instituicao,
      nome_local: d.nome_local,
      endereco: d.endereco ?? '',
      cidade: d.cidade,
      uf: d.uf ?? '',
      cep: d.cep ?? '',
    });
  }

  editarCategoria(c: ApiCategoria): void {
    this.editando = c.id_categoria;
    this.categoriaForm.patchValue({ nome: c.nome, descricao: c.descricao ?? '' });
  }

  editarLocalizacao(l: ApiLocalizacao): void {
    this.editando = l.id_localizacao;
    this.localizacaoForm.patchValue({
      id_item: l.id_item,
      id_sala: l.id_sala,
      data_inicio: String(l.data_inicio).slice(0, 10),
      data_fim: l.data_fim ? String(l.data_fim).slice(0, 10) : '',
    });
  }

  async salvar(): Promise<void> {
    this.salvando = true;
    this.erro = '';
    this.sucesso = '';
    try {
      switch (this.aba) {
        case 'instituicoes': {
          if (this.instituicaoForm.invalid) {
            this.instituicaoForm.markAllAsTouched();
            return;
          }
          const v = this.instituicaoForm.getRawValue();
          if (this.editando) await this.api.atualizarInstituicao(this.editando, v);
          else await this.api.criarInstituicao(v);
          break;
        }
        case 'contatos': {
          if (this.contatoForm.invalid) {
            this.contatoForm.markAllAsTouched();
            return;
          }
          const v = this.contatoForm.getRawValue();
          if (this.editando) await this.api.atualizarContatoInstituicao(this.editando, v);
          else await this.api.criarContatoInstituicao(v);
          break;
        }
        case 'destinos': {
          if (this.destinoForm.invalid) {
            this.destinoForm.markAllAsTouched();
            return;
          }
          const v = this.destinoForm.getRawValue();
          const body = { ...v, uf: v.uf.toUpperCase() };
          if (this.editando) await this.api.atualizarDestino(this.editando, body);
          else await this.api.criarDestino(body);
          break;
        }
        case 'categorias': {
          if (this.categoriaForm.invalid) {
            this.categoriaForm.markAllAsTouched();
            return;
          }
          const v = this.categoriaForm.getRawValue();
          if (this.editando) await this.api.atualizarCategoria(this.editando, v);
          else await this.api.criarCategoria(v);
          break;
        }
        case 'localizacoes': {
          if (this.localizacaoForm.invalid) {
            this.localizacaoForm.markAllAsTouched();
            return;
          }
          const v = this.localizacaoForm.getRawValue();
          if (v.data_fim && v.data_fim < v.data_inicio) {
            this.erro = 'A data de fim deve ser igual ou posterior à data de início.';
            return;
          }
          const body = { ...v, data_fim: v.data_fim || null };
          if (this.editando) await this.api.atualizarLocalizacao(this.editando, body);
          else await this.api.criarLocalizacao(body);
          break;
        }
      }
      this.sucesso = this.editando ? 'Registro atualizado com sucesso.' : 'Registro cadastrado com sucesso.';
      this.limparEdicao();
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.salvando = false;
    }
  }

  solicitarExclusao(tipo: AbaCadastro, id: number, descricao: string): void {
    if (!this.isAdmin) {
      this.erro = 'A exclusão de cadastros auxiliares é restrita a usuários com perfil Administrador.';
      return;
    }
    this.pendenteExclusao = { tipo, id, descricao };
  }

  async confirmarExclusao(): Promise<void> {
    if (!this.pendenteExclusao) return;
    const { tipo, id } = this.pendenteExclusao;
    this.excluindo = true;
    this.erro = '';
    this.sucesso = '';
    try {
      if (tipo === 'instituicoes') await this.api.removerInstituicao(id);
      if (tipo === 'contatos') await this.api.removerContatoInstituicao(id);
      if (tipo === 'destinos') await this.api.removerDestino(id);
      if (tipo === 'categorias') await this.api.removerCategoria(id);
      if (tipo === 'localizacoes') await this.api.removerLocalizacao(id);
      this.sucesso = 'Registro removido com sucesso.';
      this.pendenteExclusao = null;
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.excluindo = false;
    }
  }

  encerrarLocalizacao(l: ApiLocalizacao): void {
    this.aba = 'localizacoes';
    this.editarLocalizacao(l);
    this.localizacaoForm.patchValue({ data_fim: this.hoje() });
  }

  sair(): void {
    this.auth.sair();
  }
}
