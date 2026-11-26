import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { HourEntry } from '../../core/models/hour-entry.model';
import { Project } from '../../core/models/project.model';
import {
  addWeeks,
  formatDateOnly,
  formatEuropeanDate,
  formatWeekDateRange,
  formatWeekdayDate,
  getCurrentWeek,
  getWeekDates,
} from './timesheet.utils';
import { Timesheet } from './timesheet';

describe('Timesheet', () => {
  let fixture: ComponentFixture<Timesheet>;
  let http: HttpTestingController;

  const projects: Project[] = [
    { id: 1, name: 'Project Alpha' },
    { id: 2, name: 'Project Beta' },
    { id: 3, name: 'Unused Project' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Timesheet],
      providers: [
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Timesheet);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    TestBed.inject(MatDialog).closeAll();
    fixture.destroy();
  });

  function initialRequests(): TestRequest {
    http.expectOne('/api/projects').flush(projects);
    return http.expectOne((request) => request.url === '/api/hour-entries');
  }

  it('loads projects once and requests the selected week inclusively', () => {
    const request = initialRequests();
    const weekDates = getWeekDates(getCurrentWeek());

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('startDate')).toBe(formatDateOnly(weekDates[0]));
    expect(request.request.params.get('endDate')).toBe(formatDateOnly(weekDates[6]));
    request.flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Project Alpha');
    expect(fixture.nativeElement.textContent).toContain('Project Beta');
    expect(fixture.nativeElement.textContent).toContain('Unused Project');
    expect(fixture.nativeElement.querySelectorAll('thead th').length).toBe(9);
  });

  it('renders the week range and day labels in European format with English weekdays', () => {
    initialRequests().flush([]);
    fixture.detectChanges();

    const weekDates = getWeekDates(getCurrentWeek());
    expect(fixture.nativeElement.querySelector('.week-range').textContent.trim()).toBe(
      formatWeekDateRange(weekDates[0], weekDates[6]),
    );

    const dayHeaders = Array.from(
      fixture.nativeElement.querySelectorAll('thead th'),
    ) as HTMLTableCellElement[];
    expect(dayHeaders.slice(1, 8).map((header) => header.textContent.trim())).toEqual(
      weekDates.map(formatWeekdayDate),
    );
  });

  it('renders registered hours aggregated into the grid and totals', () => {
    const request = initialRequests();
    const monday = formatDateOnly(getWeekDates(getCurrentWeek())[0]);
    const entries: HourEntry[] = [
      { id: 1, projectId: 1, workDate: monday, durationMinutes: 75 },
      { id: 2, projectId: 1, workDate: monday, durationMinutes: 45 },
      { id: 3, projectId: 2, workDate: monday, durationMinutes: 60 },
    ];
    request.flush(entries);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('2:00');
    expect(fixture.nativeElement.textContent).toContain('1:00');
    expect(fixture.nativeElement.textContent).toContain('3:00');
  });

  it('shows loading, error, and allows retrying a failed hour request', () => {
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Loading',
    );

    http.expectOne('/api/projects').flush(projects);
    http
      .expectOne((request) => request.url === '/api/hour-entries')
      .flush('Unavailable', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load working hours',
    );
    fixture.nativeElement.querySelector('.error-message button')?.click();
    fixture.detectChanges();

    const retry = http.expectOne((request) => request.url === '/api/hour-entries');
    retry.flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    http.expectNone('/api/projects');
  });

  it('allows retrying a failed project request without reloading successful hours', () => {
    http
      .expectOne('/api/projects')
      .flush('Unavailable', { status: 500, statusText: 'Server Error' });
    http.expectOne((request) => request.url === '/api/hour-entries').flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load projects',
    );
    expect(fixture.nativeElement.querySelector('.primary-button').disabled).toBe(true);
    fixture.nativeElement.querySelector('.error-message button')?.click();
    fixture.detectChanges();

    http.expectOne('/api/projects').flush(projects);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(projects.length);
    http.expectNone((request) => request.url === '/api/hour-entries');
  });

  it('creates an entry and refreshes the selected week without requesting projects again', async () => {
    initialRequests().flush([]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();
    const dialog = document.body.querySelector('.registration-dialog');
    expect(dialog).not.toBeNull();

    const projectSelect = document.body.querySelector('#projectId') as HTMLSelectElement;
    projectSelect.value = projectSelect.options[1].value;
    projectSelect.dispatchEvent(new Event('change', { bubbles: true }));
    const hoursInput = document.body.querySelector('#hours') as HTMLInputElement;
    hoursInput.value = '1';
    hoursInput.dispatchEvent(new Event('input', { bubbles: true }));
    const minutesInput = document.body.querySelector('#minutes') as HTMLInputElement;
    minutesInput.value = '30';
    minutesInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    document.body.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    const post = http.expectOne('/api/hour-entries');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({
      projectId: 1,
      workDate: formatDateOnly(new Date()),
      durationMinutes: 90,
    });
    post.flush({
      id: 21,
      projectId: 1,
      workDate: formatDateOnly(new Date()),
      durationMinutes: 90,
    });
    fixture.detectChanges();

    await fixture.whenStable();
    fixture.detectChanges();
    expect(document.body.querySelector('.registration-dialog')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Hours saved successfully.',
    );
    const refresh = http.expectOne((request) => request.url === '/api/hour-entries');
    const selectedDates = getWeekDates(getCurrentWeek());
    expect(refresh.request.params.get('startDate')).toBe(formatDateOnly(selectedDates[0]));
    expect(refresh.request.params.get('endDate')).toBe(formatDateOnly(selectedDates[6]));
    refresh.flush([
      { id: 21, projectId: 1, workDate: formatDateOnly(new Date()), durationMinutes: 90 },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('1:30');
    expect(document.body.querySelector('.registration-dialog')).toBeNull();
    http.expectNone('/api/projects');
    http.expectNone((request) => request.url === '/api/hour-entries' && request.method === 'POST');
  });

  it('preserves the selected week when saving an out-of-week entry and does not retry POST on refresh failure', async () => {
    initialRequests().flush([]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();
    const projectSelect = document.body.querySelector('#projectId') as HTMLSelectElement;
    projectSelect.value = projectSelect.options[1].value;
    projectSelect.dispatchEvent(new Event('change', { bubbles: true }));
    const dateInput = document.body.querySelector('#workDate') as HTMLInputElement;
    dateInput.value = '31.12.2099';
    dateInput.dispatchEvent(new Event('input', { bubbles: true }));
    const hoursInput = document.body.querySelector('#hours') as HTMLInputElement;
    hoursInput.value = '1';
    hoursInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    document.body.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    http.expectOne('/api/hour-entries').flush({
      id: 22,
      projectId: 1,
      workDate: '2099-12-31',
      durationMinutes: 60,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.week-number')?.textContent).toContain(
      getCurrentWeek().getFullYear().toString(),
    );
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'entry is for another week',
    );

    const refresh = http.expectOne((request) => request.url === '/api/hour-entries');
    expect(refresh.request.method).toBe('GET');
    refresh.flush('Unavailable', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load working hours',
    );
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'entry is for another week',
    );
    http.expectNone((request) => request.url === '/api/hour-entries' && request.method === 'POST');
    http.expectNone('/api/projects');
  });

  it('creates a fresh form when reopening after cancellation', async () => {
    initialRequests().flush([]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();

    const hoursInput = document.body.querySelector('#hours') as HTMLInputElement;
    hoursInput.value = '5';
    hoursInput.dispatchEvent(new Event('input', { bubbles: true }));
    document.body
      .querySelector<HTMLButtonElement>('.dialog-actions .secondary-button')
      ?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(document.body.querySelector('.registration-dialog')).toBeNull();

    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();

    expect((document.body.querySelector('#hours') as HTMLInputElement).value).toBe('0');
    expect((document.body.querySelector('#minutes') as HTMLInputElement).value).toBe('0');
    expect(
      (document.body.querySelector('#projectId') as HTMLSelectElement).selectedIndex,
    ).toBe(0);
    expect((document.body.querySelector('#workDate') as HTMLInputElement).value).toBe(
      formatEuropeanDate(new Date()),
    );

    document.body
      .querySelector<HTMLButtonElement>('.dialog-actions .secondary-button')
      ?.click();
  });

  it('navigates weeks and does not display the previous week entries', () => {
    const initialRequest = initialRequests();
    const monday = getWeekDates(getCurrentWeek())[0];
    initialRequest.flush([
      { id: 1, projectId: 1, workDate: formatDateOnly(monday), durationMinutes: 60 },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[aria-label="Next week"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('1:00');

    const nextWeekDates = getWeekDates(
      new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7),
    );
    const nextRequest = http.expectOne((request) => request.url === '/api/hour-entries');
    expect(nextRequest.request.params.get('startDate')).toBe(formatDateOnly(nextWeekDates[0]));
    expect(nextRequest.request.params.get('endDate')).toBe(formatDateOnly(nextWeekDates[6]));
    nextRequest.flush([]);
    fixture.detectChanges();

    http.expectNone('/api/projects');
  });

  it('navigates to the previous week and returns to the current week', () => {
    initialRequests().flush([]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[aria-label="Previous week"]').click();
    fixture.detectChanges();
    const previousDates = getWeekDates(addWeeks(getCurrentWeek(), -1));
    const previousRequest = http.expectOne((request) => request.url === '/api/hour-entries');
    expect(previousRequest.request.params.get('startDate')).toBe(formatDateOnly(previousDates[0]));
    previousRequest.flush([]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button:nth-of-type(2)').click();
    fixture.detectChanges();
    const currentDates = getWeekDates(getCurrentWeek());
    const currentRequest = http.expectOne((request) => request.url === '/api/hour-entries');
    expect(currentRequest.request.params.get('startDate')).toBe(formatDateOnly(currentDates[0]));
    expect(currentRequest.request.params.get('endDate')).toBe(formatDateOnly(currentDates[6]));
    currentRequest.flush([]);
    http.expectNone('/api/projects');
  });

  it('cancels outdated week requests and only renders the latest response', () => {
    http.expectOne('/api/projects').flush(projects);
    const outdatedRequest = http.expectOne((request) => request.url === '/api/hour-entries');

    fixture.nativeElement.querySelector('[aria-label="Next week"]').click();
    fixture.detectChanges();

    expect(outdatedRequest.cancelled).toBe(true);
    http
      .expectOne((request) => request.url === '/api/hour-entries')
      .flush([{ id: 2, projectId: 1, workDate: '2099-01-05', durationMinutes: 150 }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('2:30');
    http.expectNone('/api/projects');
  });
});
