import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-feedback-banner',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './feedback-banner.html',
  styleUrl: './feedback-banner.css',
})
export class FeedbackBannerComponent {
  @Input() erro = '';
  @Input() sucesso = '';
  @Input() aviso = '';
  @Input() carregando = false;
  @Input() textoCarregamento = 'Carregando informações da API...';
  @Output() limparErro = new EventEmitter<void>();
  @Output() limparSucesso = new EventEmitter<void>();
}
