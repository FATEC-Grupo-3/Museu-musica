import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login-component',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login-component.html',
  styleUrl: './login-component.css',
})
export class LoginComponent implements OnInit {
  usuario = '';
  senha = '';
  mostrarSenha = false;
  tentouEnviar = false;
  erro = '';

  constructor(
    private readonly router: Router,
    private readonly auth: AuthService,
    @Inject(PLATFORM_ID) private readonly platformId: object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId) && this.auth.estaAutenticado()) {
      void this.router.navigate(['/dashboard']);
    }
  }

  entrar(): void {
    this.tentouEnviar = true;
    this.erro = '';

    const resultado = this.auth.entrar(this.usuario, this.senha);
    if (!resultado.ok) {
      this.erro = resultado.erro;
      return;
    }

    void this.router.navigate(['/dashboard']);
  }
}
