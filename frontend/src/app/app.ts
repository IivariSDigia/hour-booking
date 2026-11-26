import { Component } from '@angular/core';
import { Timesheet } from './features/timesheet/timesheet';

@Component({
  imports: [Timesheet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
