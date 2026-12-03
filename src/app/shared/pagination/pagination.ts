import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pagination.html',
  styleUrl: './pagination.css',
})
export class PaginationComponent {
  @Input() totalItens = 0;
  @Input() paginaAtual = 1;
  @Input() itensPorPagina = 10;
  @Output() paginaChange = new EventEmitter<number>();

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.totalItens / this.itensPorPagina));
  }

  get inicioRegistro(): number {
    if (this.totalItens === 0) return 0;
    return (this.paginaAtual - 1) * this.itensPorPagina + 1;
  }

  get fimRegistro(): number {
    return Math.min(this.totalItens, this.paginaAtual * this.itensPorPagina);
  }

  get paginasVisiveis(): number[] {
    const total = this.totalPaginas;
    const atual = this.paginaAtual;
    const inicio = Math.max(1, atual - 2);
    const fim = Math.min(total, inicio + 4);
    const lista: number[] = [];
    for (let i = Math.max(1, fim - 4); i <= fim; i++) {
      lista.push(i);
    }
    return lista;
  }

  irPara(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas || pagina === this.paginaAtual) return;
    this.paginaChange.emit(pagina);
  }
}
