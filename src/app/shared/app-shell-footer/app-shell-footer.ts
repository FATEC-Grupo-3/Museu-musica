import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-shell-footer',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './app-shell-footer.html',
  styleUrl: './app-shell-footer.css',
})
export class AppShellFooterComponent {
  readonly agora = new Date();
}
