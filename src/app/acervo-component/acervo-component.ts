import { sessaoGet, sessaoSet, sessaoRemove } from '../ssr-safe';
import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AcervoApiService, ApiAtividadeItem, ApiCategoria, ApiItem, ApiLocalizacao } from '../services/acervo-api.service';

interface ItemView extends ApiItem { categoria_nome: string; situacao: 'No museu' | 'Fora do museu'; localizacao: string; }

@Component({
  selector: 'app-acervo-component', standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './acervo-component.html', styleUrl: './acervo-component.css'
})
export class AcervoComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  usuario = { nome: 'Usuário', cargo: '' };
  itens: ItemView[] = [];
  categorias: ApiCategoria[] = [];
  localizacoes: ApiLocalizacao[] = [];
  filtro = '';
  mostrandoFormulario = false;
  editandoId: number | null = null;
  carregando = false;
  salvando = false;
  erro = '';
  sucesso = '';
  mostrarCategoria = false;
  novaCategoria = '';
  salvandoCategoria = false;
  historicoItemId: number | null = null;
  formulario = this.fb.nonNullable.group({ titulo: ['', [Validators.required, Validators.maxLength(150)]], id_categoria: [0, Validators.min(1)], origem: [''], descricao: [''], estado_conservacao: ['Bom'], data_aquisicao: [''] });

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
  private erroTexto(error: unknown): string { return this.api.mensagemErro(error); }
  get filtrados(): ItemView[] {
    const termo = this.filtro.trim().toLowerCase();
    return this.itens.filter(i => [i.titulo, i.categoria_nome, i.localizacao, i.situacao, i.estado_conservacao ?? ''].some(v => v.toLowerCase().includes(termo)));
  }
  async carregar(): Promise<void> {
    this.carregando = true; this.erro = '';
    try {
      const [itens, categorias, atividades, relacoes, localizacoes] = await Promise.all([
        this.api.listarItens(), this.api.listarCategorias(), this.api.listarAtividades(), this.api.listarAtividadesItem(), this.api.listarLocalizacoes()
      ]);
      this.categorias = categorias; this.localizacoes = localizacoes;
      const ativas = new Set(atividades.filter(a => a.status === 'Em andamento').map(a => a.id_atividade));
      const fora = new Set(relacoes.filter((r: ApiAtividadeItem) => ativas.has(r.id_atividade)).map(r => r.id_item));
      this.itens = itens.map(i => ({ ...i,
        categoria_nome: categorias.find(c => c.id_categoria === i.id_categoria)?.nome ?? 'Sem categoria',
        localizacao: this.localizacaoAtual(i.id_item)?.id_sala ? `Sala ${this.localizacaoAtual(i.id_item)!.id_sala}` : i.descricao?.match(/\[Localização\]: ([^\n]*)/)?.[1] ?? 'Não informada',
        situacao: fora.has(i.id_item) ? 'Fora do museu' : 'No museu'
      }));
    } catch (error) { this.erro = this.erroTexto(error); }
    finally { this.carregando = false; }
  }
  localizacaoAtual(itemId: number): ApiLocalizacao | undefined {
    return this.localizacoes.filter(l => l.id_item === itemId && !l.data_fim)
      .sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)))[0];
  }
  historicoDoItem(itemId: number): ApiLocalizacao[] {
    return this.localizacoes.filter(l => l.id_item === itemId).sort((a, b) => String(b.data_inicio).localeCompare(String(a.data_inicio)));
  }
  get historicoItemNome(): string { return this.itens.find(i => i.id_item === this.historicoItemId)?.titulo ?? ''; }
  abrirNovo(): void { this.editandoId = null; this.formulario.reset({ titulo: '', id_categoria: 0, origem: '', descricao: '', estado_conservacao: 'Bom', data_aquisicao: '' }); this.erro = ''; this.mostrandoFormulario = true; }
  editar(item: ItemView): void {
    this.editandoId = item.id_item;
    this.formulario.patchValue({ titulo: item.titulo, id_categoria: item.id_categoria, origem: item.origem ?? '',
      descricao: item.descricao?.replace(/^\[Localização\]: [^\n]*\n?/, '') ?? '',
      estado_conservacao: item.estado_conservacao ?? 'Bom', data_aquisicao: item.data_aquisicao ? String(item.data_aquisicao).slice(0, 10) : '' });
    this.erro = ''; this.mostrandoFormulario = true;
  }
  async salvar(): Promise<void> {
    if (this.formulario.invalid) { this.formulario.markAllAsTouched(); return; }
    const f = this.formulario.getRawValue();
    this.salvando = true; this.erro = ''; this.sucesso = '';
    const payload = {
      id_categoria: Number(f.id_categoria), titulo: f.titulo.trim(), origem: f.origem.trim() || null,
      descricao: f.descricao.trim(),
      estado_conservacao: f.estado_conservacao, data_aquisicao: f.data_aquisicao || null,
      // Campos exigidos pelo validador atual da API e não persistidos pelo repositório.
      ano_publicacao: f.data_aquisicao ? Number(f.data_aquisicao.slice(0, 4)) : new Date().getFullYear(), quantidade: 1
    };
    try {
      if (this.editandoId) await this.api.atualizarItem(this.editandoId, payload);
      else await this.api.criarItem(payload);
      this.sucesso = this.editandoId ? 'Item atualizado.' : 'Item cadastrado.';
      this.mostrandoFormulario = false; await this.carregar();
    } catch (error) { this.erro = this.erroTexto(error); }
    finally { this.salvando = false; }
  }
  async remover(item: ItemView): Promise<void> {
    if (!globalThis.confirm(`Remover a peça “${item.titulo}” do acervo?`)) return;
    this.erro = ''; this.sucesso = '';
    try { await this.api.removerItem(item.id_item); this.sucesso = 'Item removido.'; await this.carregar(); }
    catch (error) { this.erro = this.erroTexto(error); }
  }
  async cadastrarCategoria(): Promise<void> {
    const nome = this.novaCategoria.trim();
    if (!nome) return;
    this.salvandoCategoria = true; this.erro = '';
    try {
      const categoria = await this.api.criarCategoria({ nome });
      this.categorias = [...this.categorias, categoria];
      this.formulario.controls.id_categoria.setValue(categoria.id_categoria);
      this.novaCategoria = ''; this.mostrarCategoria = false;
    } catch (error) { this.erro = this.erroTexto(error); }
    finally { this.salvandoCategoria = false; }
  }
  sair(): void { sessaoRemove('usuarioLogado'); this.router.navigate(['/login']); }
}
