import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AcervoApiService, ApiResponsavel } from '../services/acervo-api.service';
import { AuthService, UsuarioSessao } from '../services/auth.service';
import { AppShellHeaderComponent } from '../shared/app-shell-header/app-shell-header';
import { AppShellFooterComponent } from '../shared/app-shell-footer/app-shell-footer';
import { PageHeaderComponent } from '../shared/page-header/page-header';
import { FeedbackBannerComponent } from '../shared/feedback-banner/feedback-banner';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-responsaveis-component',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    AppShellHeaderComponent,
    AppShellFooterComponent,
    PageHeaderComponent,
    FeedbackBannerComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: './responsaveis-component.html',
  styleUrl: './responsaveis-component.css',
})
export class ResponsaveisComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  usuario: UsuarioSessao = { usuario: '', nome: 'Usuário', cargo: '' };
  responsaveis: ApiResponsavel[] = [];
  formulario = this.fb.nonNullable.group({
    id_usuario: [0, [Validators.required, Validators.min(1)]],
    cargo: ['', [Validators.required, Validators.maxLength(50)]],
  });

  selecionado: number | null = null;
  responsavelExcluir: ApiResponsavel | null = null;
  filtro = '';
  carregando = false;
  salvando = false;
  excluindo = false;
  erro = '';
  sucesso = '';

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

  get filtrados(): ApiResponsavel[] {
    const termo = this.filtro.trim().toLowerCase();
    return this.responsaveis.filter(
      (r) => String(r.id_usuario).includes(termo) || r.cargo.toLowerCase().includes(termo),
    );
  }

  async carregar(): Promise<void> {
    this.carregando = true;
    this.erro = '';
    try {
      this.responsaveis = await this.api.listarResponsaveis();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.carregando = false;
    }
  }

  novo(): void {
    this.selecionado = null;
    this.formulario.reset({ id_usuario: 0, cargo: '' });
    this.erro = '';
    this.sucesso = '';
  }

  editar(r: ApiResponsavel): void {
    if (!this.isAdmin) {
      this.erro = 'A gestão de responsáveis é restrita a usuários com perfil Administrador.';
      return;
    }
    this.selecionado = r.id_responsavel;
    this.formulario.patchValue({ id_usuario: r.id_usuario, cargo: r.cargo });
    this.erro = '';
    this.sucesso = '';
  }

  async salvar(): Promise<void> {
    if (!this.isAdmin) {
      this.erro = 'Apenas Administradores podem cadastrar ou editar responsáveis.';
      return;
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.salvando = true;
    this.erro = '';
    this.sucesso = '';
    try {
      if (this.selecionado) await this.api.atualizarResponsavel(this.selecionado, this.formulario.getRawValue());
      else await this.api.criarResponsavel(this.formulario.getRawValue());
      this.sucesso = this.selecionado ? 'Responsável atualizado.' : 'Responsável cadastrado.';
      this.novo();
      await this.carregar();
    } catch (error) {
      this.erro = this.api.mensagemErro(error);
    } finally {
      this.salvando = false;
    }
  }

  solicitarExclusao(r: ApiResponsavel): void {
    if (!this.isAdmin) {
      this.erro = 'A exclusão de responsáveis é restrita a usuários com perfil Administrador.';
      return;
    }
    this.responsavelExcluir = r;
  }

  async confirmarExclusao(): Promise<void> {
    if (!this.responsavelExcluir) return;
    this.excluindo = true;
    this.erro = '';
    this.sucesso = '';
    try {
      await this.api.removerResponsavel(this.responsavelExcluir.id_responsavel);
      if (this.selecionado === this.responsavelExcluir.id_responsavel) this.novo();
      this.sucesso = 'Responsável removido com sucesso.';
      this.responsavelExcluir = null;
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
