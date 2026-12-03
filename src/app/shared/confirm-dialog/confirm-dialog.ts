import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css',
})
export class ConfirmDialogComponent {
  @Input() aberto = false;
  @Input() titulo = 'Confirmar ação';
  @Input() mensagem = 'Tem certeza que deseja continuar?';
  @Input() textoConfirmar = 'Confirmar exclusão';
  @Input() carregando = false;
  @Output() confirmar = new EventEmitter<void>();
  @Output() cancelar = new EventEmitter<void>();
}
