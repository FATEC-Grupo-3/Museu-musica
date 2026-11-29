import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ApiItem {
  id_item: number;
  id_categoria: number;
  titulo: string;
  descricao: string | null;
  origem: string | null;
  data_aquisicao: string | null;
  estado_conservacao: string | null;
}

export interface ApiCategoria { id_categoria: number; nome: string; descricao?: string; }
export interface ApiDestino { id_destino: number; nome_local: string; }
export interface ApiAtividade {
  id_atividade: number; id_museu: number; id_destino: number; titulo: string;
  descricao: string | null; tipo_atividade: string; data_inicio: string;
  data_fim_prevista: string | null; data_fim_real: string | null; status: string;
  local_externo: string | null; email_contato?: string | null; telefone_contato?: string | null;
}
export interface ApiAtividadeItem {
  id_atividade: number; id_item: number; laudo_saida: string | null; laudo_retorno: string | null;
}
export interface ApiResponsavel { id_responsavel: number; id_usuario: number; cargo: string; }
export interface ApiInstituicao { id_instituicao: number; nome: string; cnpj: string; area_atuacao: string | null; telefone: string | null; email: string | null; status: string; }
export interface ApiContatoInstituicao { id_contato: number; id_instituicao: number; nome: string; telefone: string | null; email: string | null; cargo: string | null; }
export interface ApiDestinoCompleto { id_destino: number; id_instituicao: number; nome_local: string; endereco: string | null; cidade: string; uf: string | null; cep: string | null; }
export interface ApiLocalizacao { id_localizacao: number; id_item: number; id_sala: number; data_inicio: string; data_fim: string | null; }
type ApiList<T> = T[] | { dados?: T[]; total?: number };
type ApiItemResult<T> = T | { dados?: T };

@Injectable({ providedIn: 'root' })
export class AcervoApiService {
  private readonly baseUrl = environment.apiBaseUrl;
  readonly museumId = environment.museumId;
  constructor(private http: HttpClient) {}
  mensagemErro(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { erro?: unknown; mensagem?: unknown } | null;
      if (typeof body?.erro === 'string') return body.erro;
      if (typeof body?.mensagem === 'string') return body.mensagem;
      return error.message || 'Falha ao comunicar com a API.';
    }
    return error instanceof Error ? error.message : 'Falha ao comunicar com a API.';
  }

  async listarItens(): Promise<ApiItem[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiItem>>(`${this.baseUrl}/itens-acervo`)));
  }
  async buscarItem(id: number): Promise<ApiItem> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiItem>>(`${this.baseUrl}/itens-acervo/${id}`))); }
  async criarItem(item: Record<string, unknown>): Promise<ApiItem> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiItem>>(`${this.baseUrl}/itens-acervo`, item)));
  }
  async removerItem(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.baseUrl}/itens-acervo/${id}`));
  }
  async atualizarItem(id: number, item: Record<string, unknown>): Promise<ApiItem> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiItem>>(`${this.baseUrl}/itens-acervo/${id}`, item)));
  }
  async listarCategorias(): Promise<ApiCategoria[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiCategoria>>(`${this.baseUrl}/categorias`)));
  }
  async buscarCategoria(id: number): Promise<ApiCategoria> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiCategoria>>(`${this.baseUrl}/categorias/${id}`))); }
  async criarCategoria(categoria: Record<string, unknown>): Promise<ApiCategoria> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiCategoria>>(`${this.baseUrl}/categorias`, categoria)));
  }
  async atualizarCategoria(id: number, categoria: Record<string, unknown>): Promise<ApiCategoria> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiCategoria>>(`${this.baseUrl}/categorias/${id}`, categoria)));
  }
  async removerCategoria(id: number): Promise<void> { await firstValueFrom(this.http.delete(`${this.baseUrl}/categorias/${id}`)); }
  async listarDestinos(): Promise<ApiDestino[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiDestino>>(`${this.baseUrl}/destinos`)));
  }
  async buscarDestino(id: number): Promise<ApiDestinoCompleto> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiDestinoCompleto>>(`${this.baseUrl}/destinos/${id}`))); }
  async listarAtividades(): Promise<ApiAtividade[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiAtividade>>(`${this.baseUrl}/atividades`)));
  }
  async buscarAtividade(id: number): Promise<ApiAtividade> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiAtividade>>(`${this.baseUrl}/atividades/${id}`))); }
  async criarAtividade(atividade: Record<string, unknown>): Promise<ApiAtividade> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiAtividade>>(`${this.baseUrl}/atividades`, atividade)));
  }
  async atualizarAtividade(id: number, atividade: Record<string, unknown>): Promise<ApiAtividade> {
    const existente = await this.buscarAtividade(id);
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiAtividade>>(`${this.baseUrl}/atividades/${id}`, { ...existente, ...atividade })));
  }
  async excluirAtividade(id: number): Promise<void> { await firstValueFrom(this.http.delete(`${this.baseUrl}/atividades/${id}`)); }
  async listarAtividadesItem(): Promise<ApiAtividadeItem[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiAtividadeItem>>(`${this.baseUrl}/atividades-item`)));
  }
  async buscarVinculoItem(atividadeId: number, itemId: number): Promise<ApiAtividadeItem> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiAtividadeItem>>(`${this.baseUrl}/atividades-item/${atividadeId}/${itemId}`))); }
  async vincularItem(relacao: Record<string, unknown>): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/atividades-item`, relacao));
  }
  async removerVinculoItem(atividadeId: number, itemId: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.baseUrl}/atividades-item/${atividadeId}/${itemId}`));
  }
  async atualizarLaudo(atividadeId: number, itemId: number, relacao: Record<string, unknown>): Promise<void> {
    await firstValueFrom(this.http.put(`${this.baseUrl}/atividades-item/${atividadeId}/${itemId}`, relacao));
  }
  async listarResponsaveis(): Promise<ApiResponsavel[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiResponsavel>>(`${this.baseUrl}/responsaveis`)));
  }
  async buscarResponsavel(id: number): Promise<ApiResponsavel> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiResponsavel>>(`${this.baseUrl}/responsaveis/${id}`))); }
  async criarResponsavel(responsavel: Record<string, unknown>): Promise<ApiResponsavel> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiResponsavel>>(`${this.baseUrl}/responsaveis`, responsavel)));
  }
  async atualizarResponsavel(id: number, responsavel: Record<string, unknown>): Promise<ApiResponsavel> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiResponsavel>>(`${this.baseUrl}/responsaveis/${id}`, responsavel)));
  }
  async removerResponsavel(id: number): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.baseUrl}/responsaveis/${id}`));
  }
  async listarInstituicoes(): Promise<ApiInstituicao[]> {
    const response = await firstValueFrom(this.http.get<ApiList<ApiInstituicao>>(`${this.baseUrl}/instituicoes`));
    return this.lista(response);
  }
  async buscarInstituicao(id: number): Promise<ApiInstituicao> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiInstituicao>>(`${this.baseUrl}/instituicoes/${id}`))); }
  async criarInstituicao(dados: Record<string, unknown>): Promise<ApiInstituicao> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiInstituicao>>(`${this.baseUrl}/instituicoes`, dados)));
  }
  async atualizarInstituicao(id: number, dados: Record<string, unknown>): Promise<ApiInstituicao> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiInstituicao>>(`${this.baseUrl}/instituicoes/${id}`, dados)));
  }
  async removerInstituicao(id: number): Promise<void> { await firstValueFrom(this.http.delete(`${this.baseUrl}/instituicoes/${id}`)); }
  async listarContatosInstituicao(): Promise<ApiContatoInstituicao[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiContatoInstituicao>>(`${this.baseUrl}/contatos-instituicao`)));
  }
  async buscarContatoInstituicao(id: number): Promise<ApiContatoInstituicao> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiContatoInstituicao>>(`${this.baseUrl}/contatos-instituicao/${id}`))); }
  async criarContatoInstituicao(dados: Record<string, unknown>): Promise<ApiContatoInstituicao> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiContatoInstituicao>>(`${this.baseUrl}/contatos-instituicao`, dados)));
  }
  async atualizarContatoInstituicao(id: number, dados: Record<string, unknown>): Promise<ApiContatoInstituicao> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiContatoInstituicao>>(`${this.baseUrl}/contatos-instituicao/${id}`, dados)));
  }
  async removerContatoInstituicao(id: number): Promise<void> { await firstValueFrom(this.http.delete(`${this.baseUrl}/contatos-instituicao/${id}`)); }
  async listarDestinosCompletos(): Promise<ApiDestinoCompleto[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiDestinoCompleto>>(`${this.baseUrl}/destinos`)));
  }
  async criarDestino(dados: Record<string, unknown>): Promise<ApiDestinoCompleto> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiDestinoCompleto>>(`${this.baseUrl}/destinos`, dados)));
  }
  async atualizarDestino(id: number, dados: Record<string, unknown>): Promise<ApiDestinoCompleto> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiDestinoCompleto>>(`${this.baseUrl}/destinos/${id}`, dados)));
  }
  async removerDestino(id: number): Promise<void> { await firstValueFrom(this.http.delete(`${this.baseUrl}/destinos/${id}`)); }
  async listarLocalizacoes(): Promise<ApiLocalizacao[]> {
    return this.lista(await firstValueFrom(this.http.get<ApiList<ApiLocalizacao>>(`${this.baseUrl}/itens-localizacao`)));
  }
  async buscarLocalizacao(id: number): Promise<ApiLocalizacao> { return this.registro(await firstValueFrom(this.http.get<ApiItemResult<ApiLocalizacao>>(`${this.baseUrl}/itens-localizacao/${id}`))); }
  async criarLocalizacao(dados: Record<string, unknown>): Promise<ApiLocalizacao> {
    return this.registro(await firstValueFrom(this.http.post<ApiItemResult<ApiLocalizacao>>(`${this.baseUrl}/itens-localizacao`, dados)));
  }
  async atualizarLocalizacao(id: number, dados: Record<string, unknown>): Promise<ApiLocalizacao> {
    return this.registro(await firstValueFrom(this.http.put<ApiItemResult<ApiLocalizacao>>(`${this.baseUrl}/itens-localizacao/${id}`, dados)));
  }
  async removerLocalizacao(id: number): Promise<void> { await firstValueFrom(this.http.delete(`${this.baseUrl}/itens-localizacao/${id}`)); }
  private lista<T>(response: ApiList<T>): T[] { return Array.isArray(response) ? response : response.dados ?? []; }
  private registro<T>(response: ApiItemResult<T>): T { return response && typeof response === 'object' && 'dados' in response ? response.dados as T : response as T; }
}
