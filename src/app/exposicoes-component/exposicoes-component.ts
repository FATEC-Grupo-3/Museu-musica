import { sessaoGet, sessaoSet, sessaoRemove } from '../ssr-safe';
import { Component, Inject, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AcervoApiService, ApiAtividade, ApiAtividadeItem, ApiDestino, ApiItem } from '../services/acervo-api.service';

interface Exposicao { id: number; titulo: string; destino: string; inicio: string; fim: string; status: string; itens: string[]; descricao: string; }

@Component({
  selector: 'app-exposicoes-component', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './exposicoes-component.html', styleUrl: './exposicoes-component.css'
})
export class ExposicoesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  usuario = { nome: 'Usuário', cargo: '' };
  exposicoes: Exposicao[] = [];
  destinos: ApiDestino[] = [];
  itens: ApiItem[] = [];
  itensDisponiveis: ApiItem[] = [];
  itensSelecionados: number[] = [];
  carregando = false;
  salvando = false;
  erro = '';
  sucesso = '';
  mostrarFormulario = false;
  formulario = this.fb.nonNullable.group({ titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]], id_destino: [0, Validators.min(1)], data_inicio: ['', Validators.required], data_fim_prevista: [''], descricao: [''] });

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

  private formularioVazio() {
    const hoje = new Date();
    const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    return { titulo: '', id_destino: 0, data_inicio: dataHoje, data_fim_prevista: '', descricao: '' };
  }
  private erroTexto(error: unknown): string { return this.api.mensagemErro(error); }
  private data(valor: string | Date | null): string { return valor ? String(valor).slice(0, 10) : ''; }

  async carregar(): Promise<void> {
    this.carregando = true; this.erro = '';
    try {
      const [atividades, relacoes, itens, destinos] = await Promise.all([
        this.api.listarAtividades(), this.api.listarAtividadesItem(), this.api.listarItens(), this.api.listarDestinos()
      ]);
      this.itens = itens; this.destinos = destinos;
      const ativas = new Set(atividades.filter(a => a.status === 'Em andamento').map(a => a.id_atividade));
      const itensOcupados = new Set(relacoes.filter(r => ativas.has(r.id_atividade)).map(r => r.id_item));
      this.itensDisponiveis = itens.filter(i => !itensOcupados.has(i.id_item));
      this.exposicoes = atividades.filter(a => a.tipo_atividade?.toLowerCase() === 'exposição' || a.tipo_atividade?.toLowerCase() === 'exposicao')
        .map(a => this.mapear(a, relacoes, itens, destinos));
    } catch (error) { this.erro = this.erroTexto(error); }
    finally { this.carregando = false; }
  }

  private mapear(a: ApiAtividade, relacoes: ApiAtividadeItem[], itens: ApiItem[], destinos: ApiDestino[]): Exposicao {
    const descricao = a.descricao ?? '';
    const vinculados = relacoes.filter(r => r.id_atividade === a.id_atividade)
      .map(r => itens.find(i => i.id_item === r.id_item)?.titulo ?? `Item ${r.id_item}`);
    return { id: a.id_atividade, titulo: a.titulo,
      destino: destinos.find(d => d.id_destino === a.id_destino)?.nome_local ?? 'Destino indisponível',
      inicio: this.data(a.data_inicio), fim: this.data(a.data_fim_prevista), status: a.status,
      itens: vinculados, descricao: descricao.replace(/^\[Responsável\]: .*\n?/, '').replace(/^\[Observações\]: /, '') };
  }

  abrirFormulario(): void { this.formulario.reset(this.formularioVazio()); this.itensSelecionados = []; this.erro = ''; this.mostrarFormulario = true; }
  alternarItem(id: number, marcado: boolean): void {
    this.itensSelecionados = marcado ? [...new Set([...this.itensSelecionados, id])] : this.itensSelecionados.filter(itemId => itemId !== id);
  }

  async criarExposicao(): Promise<void> {
    if (this.formulario.invalid || this.itensSelecionados.length === 0) { this.formulario.markAllAsTouched(); return; }
    const f = this.formulario.getRawValue();
    if (f.data_fim_prevista && f.data_fim_prevista < f.data_inicio) { this.erro = 'A data final deve ser igual ou posterior à data de início.'; return; }
    this.salvando = true; this.erro = ''; this.sucesso = '';
    try {
      const atividade = await this.api.criarAtividade({
        id_museu: this.api.museumId, id_destino: Number(f.id_destino), titulo: f.titulo.trim(),
        descricao: f.descricao.trim(), tipo_atividade: 'Exposição', data_inicio: f.data_inicio,
        data_fim_prevista: f.data_fim_prevista || null, status: 'Planejada'
      });
      await Promise.all(this.itensSelecionados.map(id => this.api.vincularItem({ id_atividade: atividade.id_atividade, id_item: id })));
      this.mostrarFormulario = false; this.sucesso = 'Exposição cadastrada.'; await this.carregar();
    } catch (error) { this.erro = this.erroTexto(error); await this.carregar(); }
    finally { this.salvando = false; }
  }

  async alterarStatus(exposicao: Exposicao, status: 'Em andamento' | 'Concluída'): Promise<void> {
    this.erro = ''; this.sucesso = '';
    try {
      const dados: Record<string, unknown> = { status };
      if (status === 'Concluída') {
        const hoje = new Date();
        dados['data_fim_real'] = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
      }
      await this.api.atualizarAtividade(exposicao.id, dados);
      this.sucesso = status === 'Concluída' ? 'Exposição encerrada.' : 'Exposição iniciada.';
      await this.carregar();
    } catch (error) { this.erro = this.erroTexto(error); }
  }

  sair(): void { sessaoRemove('usuarioLogado'); this.router.navigate(['/login']); }
}
