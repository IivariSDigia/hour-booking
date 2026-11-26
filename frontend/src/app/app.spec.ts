import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { HourEntryService } from './core/services/hour-entry.service';
import { ProjectService } from './core/services/project.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: HourEntryService, useValue: { getHourEntries: () => of([]) } },
        { provide: ProjectService, useValue: { getProjects: () => of([]) } },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should display the weekly timesheet', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Weekly timesheet');
  });
});
