import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type StatusTone = 'neutral' | 'blue' | 'gold' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.css',
})
export class StatusBadgeComponent {
  @Input() label = '';
  @Input() tone: StatusTone = 'neutral';
  @Input() icon = '';

  get resolvedTone(): StatusTone {
    if (this.tone !== 'neutral') return this.tone;
    const v = this.label.trim().toLowerCase();
    if (v === 'no museu' || v === 'concluída' || v === 'concluida' || v === 'ativo' || v === 'excelente' || v === 'bom') {
      return 'success';
    }
    if (v === 'fora do museu' || v === 'em andamento' || v === 'regular') {
      return 'warning';
    }
    if (v === 'planejada' || v === 'atual') {
      return 'blue';
    }
    if (v === 'cancelada' || v === 'ruim' || v === 'precisa de restauração' || v === 'restauração necessária' || v === 'inativo' || v === 'atrasada') {
      return 'danger';
    }
    return 'neutral';
  }

  get resolvedIcon(): string {
    if (this.icon) return this.icon;
    switch (this.resolvedTone) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'warning':
        return 'bi-clock-fill';
      case 'blue':
        return 'bi-calendar2-check';
      case 'danger':
        return 'bi-exclamation-triangle-fill';
      case 'gold':
        return 'bi-star-fill';
      default:
        return 'bi-dot';
    }
  }
}
