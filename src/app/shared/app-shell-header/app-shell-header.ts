import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService, UsuarioSessao } from '../../services/auth.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-shell-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './app-shell-header.html',
  styleUrl: './app-shell-header.css',
})
export class AppShellHeaderComponent {
  menuAberto = false;
  gestaoAberta = false;

  readonly navPrincipal: NavItem[] = [
    { label: 'Visão geral', route: '/dashboard', icon: 'bi-grid-1x2' },
    { label: 'Acervo', route: '/acervo', icon: 'bi-music-note-list' },
    { label: 'Movimentações', route: '/movimentacoes', icon: 'bi-arrow-left-right' },
    { label: 'Exposições', route: '/exposicoes', icon: 'bi-easel2' },
    { label: 'Relatórios', route: '/relatorios', icon: 'bi-file-earmark-bar-graph' },
  ];

  readonly navGestao: NavItem[] = [
    { label: 'Atividades', route: '/atividades', icon: 'bi-calendar2-event' },
    { label: 'Cadastros auxiliares', route: '/cadastros', icon: 'bi-building' },
    { label: 'Responsáveis', route: '/responsaveis', icon: 'bi-people' },
  ];

  constructor(private readonly auth: AuthService) {}

  get sessao(): UsuarioSessao {
    return this.auth.obterSessao() ?? { usuario: '', nome: 'Usuário', cargo: 'Funcionário' };
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin(this.sessao);
  }

  get inicial(): string {
    return (this.sessao.nome || 'U').charAt(0).toUpperCase();
  }

  alternarMenu(): void {
    this.menuAberto = !this.menuAberto;
  }

  alternarGestao(event: Event): void {
    event.stopPropagation();
    this.gestaoAberta = !this.gestaoAberta;
  }

  fecharMenus(): void {
    this.menuAberto = false;
    this.gestaoAberta = false;
  }

  @HostListener('document:click')
  aoClicarFora(): void {
    this.gestaoAberta = false;
  }

  sair(): void {
    this.auth.sair();
  }
}
