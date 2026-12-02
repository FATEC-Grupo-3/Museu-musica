import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { sessaoGet, sessaoRemove, sessaoSet } from '../ssr-safe';

export type PerfilAcesso = 'Administrador' | 'Funcionário';

export interface UsuarioSessao {
  usuario: string;
  nome: string;
  cargo: string;
}

interface CredencialLocal extends UsuarioSessao {
  senha: string;
}

export const CHAVE_SESSAO_USUARIO = 'usuarioLogado';

@Injectable({ providedIn: 'root' })
export class AuthService {
  // Autenticação local mantida porque a API REST atual não possui rotas /api/auth ou /api/usuarios.
  private readonly usuariosPermitidos: CredencialLocal[] = [
    {
      usuario: 'admin',
      senha: '1234',
      nome: 'Administrador',
      cargo: 'Administrador',
    },
    {
      usuario: 'funcionario',
      senha: '1234',
      nome: 'Funcionário do Museu',
      cargo: 'Funcionário',
    },
  ];

  constructor(private readonly router: Router) {}

  entrar(usuario: string, senha: string): { ok: true; sessao: UsuarioSessao } | { ok: false; erro: string } {
    const loginLimpo = usuario.trim();
    if (!loginLimpo || !senha) {
      return { ok: false, erro: 'Informe o usuário e a senha para entrar.' };
    }

    const encontrado = this.usuariosPermitidos.find(
      (u) => u.usuario === loginLimpo && u.senha === senha,
    );

    if (!encontrado) {
      return { ok: false, erro: 'Usuário ou senha incorretos.' };
    }

    const sessao: UsuarioSessao = {
      usuario: encontrado.usuario,
      nome: encontrado.nome,
      cargo: encontrado.cargo,
    };

    sessaoSet(CHAVE_SESSAO_USUARIO, JSON.stringify(sessao));
    return { ok: true, sessao };
  }

  obterSessao(): UsuarioSessao | null {
    const bruto = sessaoGet(CHAVE_SESSAO_USUARIO);
    if (!bruto) return null;

    try {
      const parsed = JSON.parse(bruto) as Partial<UsuarioSessao>;
      if (!parsed || typeof parsed !== 'object' || !parsed.nome) {
        this.limparSessao();
        return null;
      }
      return {
        usuario: parsed.usuario ?? '',
        nome: parsed.nome ?? 'Usuário',
        cargo: parsed.cargo ?? 'Funcionário',
      };
    } catch {
      this.limparSessao();
      return null;
    }
  }

  estaAutenticado(): boolean {
    return this.obterSessao() !== null;
  }

  isAdmin(sessao: UsuarioSessao | null = this.obterSessao()): boolean {
    const cargo = (sessao?.cargo ?? '').toLowerCase();
    return cargo.includes('admin');
  }

  perfilLabel(sessao: UsuarioSessao | null = this.obterSessao()): string {
    return this.isAdmin(sessao) ? 'Administrador' : (sessao?.cargo || 'Funcionário');
  }

  limparSessao(): void {
    sessaoRemove(CHAVE_SESSAO_USUARIO);
  }

  sair(): void {
    this.limparSessao();
    void this.router.navigate(['/login']);
  }
}
