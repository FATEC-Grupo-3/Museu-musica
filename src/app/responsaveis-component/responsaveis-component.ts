import { sessaoGet, sessaoSet, sessaoRemove } from '../ssr-safe';
import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AcervoApiService, ApiResponsavel } from '../services/acervo-api.service';

@Component({
  selector: 'app-responsaveis-component', standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './responsaveis-component.html', styleUrl: './responsaveis-component.css'
})
export class ResponsaveisComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  usuario = { nome: 'Usuário', cargo: '' };
  responsaveis: ApiResponsavel[] = [];
  formulario = this.fb.nonNullable.group({ id_usuario: [0, [Validators.required, Validators.min(1)]], cargo: ['', [Validators.required, Validators.maxLength(50)]] });
  selecionado: number | null = null;
  filtro = '';
  carregando = false;
  salvando = false;
  erro = '';
  sucesso = '';

  constructor(private api: AcervoApiService, private router: Router,
    @Inject(PLATFORM_ID) private platformId: object) {}

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const sessao = sessaoGet('usuarioLogado');
    if (!sessao) { this.router.navigate(['/login']); return; }
    try { const u = JSON.parse(sessao); this.usuario = { nome: u.nome ?? 'Usuário', cargo: u.cargo ?? '' }; }
    catch { this.router.navigate(['/login']); return; }
    void this.carregar();
  }
  get filtrados(): ApiResponsavel[] {
    const termo = this.filtro.trim().toLowerCase();
    return this.responsaveis.filter(r => String(r.id_usuario).includes(termo) || r.cargo.toLowerCase().includes(termo));
  }
  private erroTexto(error: unknown): string { return this.api.mensagemErro(error); }
  async carregar(): Promise<void> {
    this.carregando = true; this.erro = '';
    try { this.responsaveis = await this.api.listarResponsaveis(); }
    catch (error) { this.erro = this.erroTexto(error); }
    finally { this.carregando = false; }
  }
  novo(): void { this.selecionado = null; this.formulario.reset({ id_usuario: 0, cargo: '' }); this.erro = ''; this.sucesso = ''; }
  editar(r: ApiResponsavel): void { this.selecionado = r.id_responsavel; this.formulario.patchValue({ id_usuario: r.id_usuario, cargo: r.cargo }); this.erro = ''; this.sucesso = ''; }
  async salvar(): Promise<void> {
    if (this.formulario.invalid) { this.formulario.markAllAsTouched(); return; }
    this.salvando = true; this.erro = ''; this.sucesso = '';
    try {
      if (this.selecionado) await this.api.atualizarResponsavel(this.selecionado, this.formulario.getRawValue());
      else await this.api.criarResponsavel(this.formulario.getRawValue());
      this.sucesso = this.selecionado ? 'Responsável atualizado.' : 'Responsável cadastrado.';
      this.novo(); await this.carregar();
    } catch (error) { this.erro = this.erroTexto(error); }
    finally { this.salvando = false; }
  }
  async remover(r: ApiResponsavel): Promise<void> {
    if (!globalThis.confirm(`Remover o responsável do usuário ${r.id_usuario}?`)) return;
    this.erro = ''; this.sucesso = '';
    try { await this.api.removerResponsavel(r.id_responsavel); this.sucesso = 'Responsável removido.'; await this.carregar(); if (this.selecionado === r.id_responsavel) this.novo(); }
    catch (error) { this.erro = this.erroTexto(error); }
  }
  sair(): void { sessaoRemove('usuarioLogado'); this.router.navigate(['/login']); }
}
