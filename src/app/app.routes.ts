import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login-component/login-component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./dashboard-component/dashboard-component').then((m) => m.DashboardComponent),
  },
  {
    path: 'acervo',
    canActivate: [authGuard],
    loadComponent: () => import('./acervo-component/acervo-component').then((m) => m.AcervoComponent),
  },
  {
    path: 'movimentacoes',
    canActivate: [authGuard],
    loadComponent: () => import('./movimentacoes-component/movimentacoes-component').then((m) => m.MovimentacoesComponent),
  },
  {
    path: 'exposicoes',
    canActivate: [authGuard],
    loadComponent: () => import('./exposicoes-component/exposicoes-component').then((m) => m.ExposicoesComponent),
  },
  {
    path: 'relatorios',
    canActivate: [authGuard],
    loadComponent: () => import('./relatorios-component/relatorios-component').then((m) => m.RelatoriosComponent),
  },
  {
    path: 'atividades',
    canActivate: [authGuard],
    loadComponent: () => import('./atividades-component/atividades-component').then((m) => m.AtividadesComponent),
  },
  {
    path: 'cadastros',
    canActivate: [authGuard],
    loadComponent: () => import('./cadastros-component/cadastros-component').then((m) => m.CadastrosComponent),
  },
  {
    path: 'responsaveis',
    canActivate: [authGuard],
    loadComponent: () => import('./responsaveis-component/responsaveis-component').then((m) => m.ResponsaveisComponent),
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
