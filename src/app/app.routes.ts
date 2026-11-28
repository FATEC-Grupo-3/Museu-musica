import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./login-component/login-component').then(m => m.LoginComponent) },
  { path: 'dashboard', loadComponent: () => import('./dashboard-component/dashboard-component').then(m => m.DashboardComponent) },
  { path: 'movimentacoes', loadComponent: () => import('./movimentacoes-component/movimentacoes-component').then(m => m.MovimentacoesComponent) },
  { path: 'acervo', loadComponent: () => import('./acervo-component/acervo-component').then(m => m.AcervoComponent) },
  { path: 'exposicoes', loadComponent: () => import('./exposicoes-component/exposicoes-component').then(m => m.ExposicoesComponent) },
  { path: 'responsaveis', loadComponent: () => import('./responsaveis-component/responsaveis-component').then(m => m.ResponsaveisComponent) },
  { path: 'cadastros', loadComponent: () => import('./cadastros-component/cadastros-component').then(m => m.CadastrosComponent) },
  { path: 'atividades', loadComponent: () => import('./atividades-component/atividades-component').then(m => m.AtividadesComponent) },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' }
];
