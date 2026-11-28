import { sessaoGet, sessaoSet, sessaoRemove } from '../ssr-safe';
import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AcervoApiService, ApiAtividade, ApiAtividadeItem, ApiDestinoCompleto, ApiInstituicao, ApiItem } from '../services/acervo-api.service';

@Component({ selector: 'app-atividades-component', standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink], templateUrl: './atividades-component.html', styleUrl: './atividades-component.css' })
export class AtividadesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  usuario = { nome: 'Usuário', cargo: '' };
  atividades: ApiAtividade[] = [];
  destinos: ApiDestinoCompleto[] = [];
  instituicoesNomes = new Map<number, string>();
  itens: ApiItem[] = [];
  relacoes: ApiAtividadeItem[] = [];
  carregando = false;
  salvando = false;
  erro = '';
  sucesso = '';
  busca = '';
  filtroStatus = 'Todos';
  filtroDestino = 0;
  filtroInstituicao = 0;
  get instituicoes() { return [...new Map(this.destinos.map(d => [d.id_instituicao, { id: d.id_instituicao, nome: this.instituicoesNomes.get(d.id_instituicao) ?? `Instituição ${d.id_instituicao}` }] as const)).values()]; }
  periodoInicio = '';
  periodoFim = '';
  mostrarFormulario = false;
  selecionada: ApiAtividade | null = null;
  selecionados: number[] = [];
  editandoId: number | null = null;
  readonly statusOptions = ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'];
  form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    id_destino: [0, Validators.min(1)], tipo_atividade: ['', [Validators.required, Validators.maxLength(50)]],
    descricao: [''], data_inicio: ['', Validators.required], data_fim_prevista: [''], data_fim_real: [''],
    status: ['Planejada', Validators.required], local_externo: ['', Validators.maxLength(100)],
    email_contato: ['', Validators.email], telefone_contato: ['', Validators.maxLength(20)]
  });
  laudos: Record<number, { laudo_saida: string; laudo_retorno: string }> = {};

  constructor(private api: AcervoApiService, private router: Router,
    @Inject(PLATFORM_ID) private platformId: object) {}
  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const sessao = sessaoGet('usuarioLogado'); if (!sessao) { this.router.navigate(['/login']); return; }
    try { const u = JSON.parse(sessao); this.usuario = { nome: u.nome ?? 'Usuário', cargo: u.cargo ?? '' }; }
    catch { this.router.navigate(['/login']); return; }
    void this.carregar();
  }
  private erroTexto(error: unknown): string { return this.api.mensagemErro(error); }
  async carregar(): Promise<void> {
    this.carregando = true; this.erro = '';
    try {
      const [atividades, destinos, itens, relacoes, instituicoes] = await Promise.all([this.api.listarAtividades(), this.api.listarDestinosCompletos(), this.api.listarItens(), this.api.listarAtividadesItem(), this.api.listarInstituicoes()]);
      this.atividades = atividades; this.destinos = destinos; this.itens = itens; this.relacoes = relacoes;
      this.instituicoesNomes = new Map(instituicoes.map((i: ApiInstituicao) => [i.id_instituicao, i.nome] as const));
    } catch (error) { this.erro = this.erroTexto(error); }
    finally { this.carregando = false; }
  }
  get filtradas(): ApiAtividade[] {
    const q = this.busca.toLowerCase().trim();
    return this.atividades.filter(a => {
      const dest = this.destinos.find(d => d.id_destino === a.id_destino);
      const texto = `${a.titulo} ${a.tipo_atividade} ${dest?.nome_local ?? ''} ${dest?.cidade ?? ''}`.toLowerCase();
      const data = String(a.data_inicio).slice(0, 10);
      return (!q || texto.includes(q)) && (this.filtroStatus === 'Todos' || a.status === this.filtroStatus) &&
        (!this.filtroDestino || a.id_destino === +this.filtroDestino) && (!this.filtroInstituicao || dest?.id_instituicao === +this.filtroInstituicao) && (!this.periodoInicio || data >= this.periodoInicio) && (!this.periodoFim || data <= this.periodoFim);
    });
  }
  destinoNome(id: number): string { return this.destinos.find(d => d.id_destino === id)?.nome_local ?? 'Destino indisponível'; }
  quantidadeItens(id: number): number { return this.relacoes.filter(r => r.id_atividade === id).length; }
  itensDa(atividadeId: number): ApiAtividadeItem[] { return this.relacoes.filter(r => r.id_atividade === atividadeId); }
  itemNome(id: number): string { return this.itens.find(i => i.id_item === id)?.titulo ?? `Item ${id}`; }
  abrirNovo(): void { this.editandoId = null; this.selecionados = []; this.form.reset({ titulo: '', id_destino: 0, tipo_atividade: '', descricao: '', data_inicio: this.hoje(), data_fim_prevista: '', data_fim_real: '', status: 'Planejada', local_externo: '', email_contato: '', telefone_contato: '' }); this.erro = ''; this.mostrarFormulario = true; }
  editar(a: ApiAtividade): void { this.editandoId = a.id_atividade; this.selecionados = this.itensDa(a.id_atividade).map(r => r.id_item); this.form.patchValue({ titulo: a.titulo, id_destino: a.id_destino, tipo_atividade: a.tipo_atividade, descricao: a.descricao ?? '', data_inicio: String(a.data_inicio).slice(0, 10), data_fim_prevista: a.data_fim_prevista ? String(a.data_fim_prevista).slice(0, 10) : '', data_fim_real: a.data_fim_real ? String(a.data_fim_real).slice(0, 10) : '', status: a.status, local_externo: a.local_externo ?? '', email_contato: a.email_contato ?? '', telefone_contato: a.telefone_contato ?? '' }); this.erro = ''; this.mostrarFormulario = true; }
  alternarItem(id: number, checked: boolean): void { this.selecionados = checked ? [...new Set([...this.selecionados, id])] : this.selecionados.filter(v => v !== id); }
  get disponiveis(): ApiItem[] { return this.itens.filter(i => this.selecionados.includes(i.id_item) || !this.relacoes.some(r => r.id_item === i.id_item && this.atividades.some(a => a.id_atividade === r.id_atividade && a.status === 'Em andamento'))); }
  async salvar(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.salvando = true; this.erro = ''; this.sucesso = '';
    try {
      const v = this.form.getRawValue();
      const body = { ...v, id_museu: this.api.museumId, id_destino: Number(v.id_destino), data_fim_prevista: v.data_fim_prevista || null, data_fim_real: v.data_fim_real || null, email_contato: v.email_contato || null, telefone_contato: v.telefone_contato || null, local_externo: v.local_externo || null };
      let atividade: ApiAtividade;
      if (this.editandoId) atividade = await this.api.atualizarAtividade(this.editandoId, body);
      else atividade = await this.api.criarAtividade(body);
      const vinculados = this.itensDa(atividade.id_atividade);
      await Promise.all([
        ...this.selecionados.filter(id => !vinculados.some(r => r.id_item === id)).map(id => this.api.vincularItem({ id_atividade: atividade.id_atividade, id_item: id })),
        ...vinculados.filter(r => !this.selecionados.includes(r.id_item)).map(r => this.api.removerVinculoItem(atividade.id_atividade, r.id_item))
      ]);
      this.mostrarFormulario = false; this.sucesso = this.editandoId ? 'Atividade atualizada.' : 'Atividade cadastrada.'; await this.carregar();
    } catch (error) { this.erro = this.erroTexto(error); await this.carregar(); }
    finally { this.salvando = false; }
  }
  abrirDetalhes(a: ApiAtividade): void { this.selecionada = a; this.laudos = {}; for (const r of this.itensDa(a.id_atividade)) this.laudos[r.id_item] = { laudo_saida: r.laudo_saida ?? '', laudo_retorno: r.laudo_retorno ?? '' }; }
  async salvarLaudos(): Promise<void> {
    if (!this.selecionada) return;
    this.erro = '';
    try { await Promise.all(this.itensDa(this.selecionada.id_atividade).map(r => this.api.atualizarLaudo(this.selecionada!.id_atividade, r.id_item, this.laudos[r.id_item]))); this.sucesso = 'Laudos atualizados.'; await this.carregar(); }
    catch (error) { this.erro = this.erroTexto(error); }
  }
  async excluir(a: ApiAtividade): Promise<void> { if (!globalThis.confirm(`Remover a atividade “${a.titulo}”?`)) return; this.erro = ''; try { await this.api.excluirAtividade(a.id_atividade); this.sucesso = 'Atividade removida.'; await this.carregar(); } catch (error) { this.erro = this.erroTexto(error); } }
  async alterarStatus(a: ApiAtividade, status: 'Em andamento' | 'Concluída' | 'Cancelada'): Promise<void> {
    this.erro = '';
    try {
      await this.api.atualizarAtividade(a.id_atividade, {
        id_museu: a.id_museu ?? this.api.museumId, id_destino: a.id_destino, titulo: a.titulo,
        descricao: a.descricao ?? '', tipo_atividade: a.tipo_atividade,
        data_inicio: String(a.data_inicio).slice(0, 10),
        data_fim_prevista: a.data_fim_prevista ? String(a.data_fim_prevista).slice(0, 10) : null,
        data_fim_real: status === 'Concluída' ? this.hoje() : a.data_fim_real,
        status, local_externo: a.local_externo, email_contato: a.email_contato,
        telefone_contato: a.telefone_contato
      });
      this.sucesso = `Status alterado para ${status.toLowerCase()}.`; await this.carregar();
    } catch (error) { this.erro = this.erroTexto(error); }
  }
  private hoje(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  sair(): void { sessaoRemove('usuarioLogado'); this.router.navigate(['/login']); }
}
