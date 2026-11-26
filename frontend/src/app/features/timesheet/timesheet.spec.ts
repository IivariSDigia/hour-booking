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

    expect(fixture.nativeElement.querySelector('.empty-state h2')?.textContent).toContain(
      'No hours booked yet',
    );
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('renders the week range and day labels in European format with English weekdays', () => {
    initialRequests().flush([
      {
        id: 1,
        projectId: 1,
        workDate: formatDateOnly(getWeekDates(getCurrentWeek())[0]),
        durationMinutes: 60,
      },
    ]);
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

  it('shows only projects with hours in their original order and aggregates multiple entries', () => {
    const request = initialRequests();
    const dates = getWeekDates(getCurrentWeek());
    const entries: HourEntry[] = [
      { id: 1, projectId: 2, workDate: formatDateOnly(dates[0]), durationMinutes: 60 },
      { id: 2, projectId: 1, workDate: formatDateOnly(dates[0]), durationMinutes: 75 },
      { id: 3, projectId: 1, workDate: formatDateOnly(dates[0]), durationMinutes: 45 },
    ];
    request.flush(entries);
    fixture.detectChanges();

    const rows = Array.from(
      fixture.nativeElement.querySelectorAll('tbody tr'),
    ) as HTMLTableRowElement[];
    expect(rows.map((row) => row.querySelector('th')?.textContent?.trim())).toEqual([
      'Project Alpha',
      'Project Beta',
    ]);
    expect(rows[0].querySelectorAll('td')[0].textContent.trim()).toBe('2:00');
    expect(rows[1].querySelectorAll('td')[0].textContent.trim()).toBe('1:00');
    expect(fixture.nativeElement.querySelectorAll('thead th').length).toBe(9);
    expect(fixture.nativeElement.querySelectorAll('tbody td').length).toBe(16);
    expect(fixture.nativeElement.textContent).toContain('3:00');
    expect(fixture.nativeElement.textContent).not.toContain('Unused Project');
  });

  it('opens the registered hours dialog for a populated cell with only matching entries', () => {
    const dates = getWeekDates(getCurrentWeek());
    const workDate = formatDateOnly(dates[0]);
    initialRequests().flush([
      { id: 41, projectId: 1, workDate, durationMinutes: 60 },
      { id: 42, projectId: 1, workDate, durationMinutes: 60 },
      { id: 43, projectId: 2, workDate, durationMinutes: 30 },
      { id: 44, projectId: 1, workDate: formatDateOnly(dates[1]), durationMinutes: 45 },
    ]);
    fixture.detectChanges();

    const populatedCell = fixture.nativeElement.querySelector(
      '.cell-entry-button[aria-label*="Project Alpha"]',
    ) as HTMLButtonElement;
    expect(populatedCell).not.toBeNull();
    const emptyCell = fixture.nativeElement.querySelector('.empty-value')?.parentElement as
      HTMLTableCellElement | undefined;
    expect(emptyCell?.querySelector('button')).toBeNull();
    emptyCell?.click();
    fixture.detectChanges();
    expect(document.body.querySelector('.registered-hours')).toBeNull();

    populatedCell.click();
    fixture.detectChanges();

    const dialog = document.body.querySelector('.registered-hours');
    expect(dialog?.textContent).toContain('Project Alpha');
    expect(dialog?.textContent).toContain(formatEuropeanDate(dates[0]));
    expect(dialog?.querySelectorAll('.entry-item').length).toBe(2);
    expect(dialog?.querySelectorAll('.entry-duration').length).toBe(2);
    expect(dialog?.textContent).toContain('2:00');
    expect(dialog?.textContent).not.toContain('Project Beta');
    expect(dialog?.textContent).not.toContain('45 minutes');
    expect(dialog?.querySelector('#registered-hours-title')?.textContent).toBe('Registered hours');
    document.body.querySelector<HTMLButtonElement>('#registered-hours-close')?.click();
  });

  it('confirms deletion, passes the selected entry ID, and refreshes recalculated timesheet totals', () => {
    const dates = getWeekDates(getCurrentWeek());
    const firstDate = formatDateOnly(dates[0]);
    const secondDate = formatDateOnly(dates[1]);
    const selectedWeekLabel = fixture.nativeElement.querySelector('.week-number').textContent;
    const initialRequest = initialRequests();
    initialRequest.flush([
      { id: 51, projectId: 1, workDate: firstDate, durationMinutes: 60 },
      { id: 52, projectId: 1, workDate: firstDate, durationMinutes: 60 },
      { id: 53, projectId: 2, workDate: secondDate, durationMinutes: 120 },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.cell-entry-button').click();
    fixture.detectChanges();
    const dialog = document.body.querySelector('.registered-hours') as HTMLElement;
    dialog.querySelector<HTMLButtonElement>('.remove-button')?.click();
    fixture.detectChanges();
    expect(dialog.textContent).toContain(
      `Remove 1 hour from Project Alpha on ${formatEuropeanDate(dates[0])}?`,
    );
    dialog.querySelector<HTMLButtonElement>('.confirmation .secondary-button')?.click();
    fixture.detectChanges();
    http.expectNone((request) => request.method === 'DELETE');

    dialog.querySelector<HTMLButtonElement>('.entry-item .remove-button')?.click();
    fixture.detectChanges();
    dialog.querySelector<HTMLButtonElement>('.confirm-button')?.click();
    fixture.detectChanges();

    const deletion = http.expectOne('/api/hour-entries/51');
    expect(deletion.request.method).toBe('DELETE');
    expect(dialog.querySelector('.progress-message')?.textContent).toContain('Removing');
    deletion.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    const refresh = http.expectOne((request) => request.url === '/api/hour-entries');
    expect(refresh.request.method).toBe('GET');
    expect(refresh.request.params.get('startDate')).toBe(formatDateOnly(dates[0]));
    expect(refresh.request.params.get('endDate')).toBe(formatDateOnly(dates[6]));
    refresh.flush([
      { id: 52, projectId: 1, workDate: firstDate, durationMinutes: 60 },
      { id: 53, projectId: 2, workDate: secondDate, durationMinutes: 120 },
    ]);
    fixture.detectChanges();

    const rows = Array.from(
      fixture.nativeElement.querySelectorAll('tbody tr'),
    ) as HTMLTableRowElement[];
    expect(rows.map((row) => row.querySelector('th')?.textContent?.trim())).toEqual([
      'Project Alpha',
      'Project Beta',
    ]);
    expect(rows[0].querySelectorAll('td')[0].textContent.trim()).toBe('1:00');
    expect(rows[0].querySelectorAll('td')[7].textContent.trim()).toBe('1:00');
    expect(rows[1].querySelectorAll('td')[1].textContent.trim()).toBe('2:00');
    expect(rows[1].querySelectorAll('td')[7].textContent.trim()).toBe('2:00');
    const dailyTotals = fixture.nativeElement.querySelectorAll('tfoot tr:first-child td');
    expect(dailyTotals[0].textContent.trim()).toBe('1:00');
    expect(dailyTotals[1].textContent.trim()).toBe('2:00');
    expect(dailyTotals[7].textContent.trim()).toBe('3:00');
    expect(fixture.nativeElement.querySelector('.weekly-total td').textContent.trim()).toBe('3:00');
    expect(dialog.querySelector('.combined-duration')?.textContent).toContain('1:00');
    expect(fixture.nativeElement.querySelector('.week-number').textContent).toBe(selectedWeekLabel);
    http.expectNone(
      (request) => request.url === '/api/hour-entries' && request.method === 'DELETE',
    );
  });

  it('hides a project after its final weekly entry is deleted and keeps every project available', () => {
    const dates = getWeekDates(getCurrentWeek());
    const startDate = formatDateOnly(dates[0]);
    const nextDate = formatDateOnly(dates[1]);
    initialRequests().flush([
      { id: 61, projectId: 1, workDate: startDate, durationMinutes: 60 },
      { id: 62, projectId: 2, workDate: nextDate, durationMinutes: 30 },
    ]);
    fixture.detectChanges();

    const alphaCell = fixture.nativeElement.querySelector(
      '.cell-entry-button[aria-label*="Project Alpha"]',
    ) as HTMLButtonElement;
    alphaCell.click();
    fixture.detectChanges();
    document.body.querySelector<HTMLButtonElement>('.registered-hours .remove-button')?.click();
    fixture.detectChanges();
    document.body.querySelector<HTMLButtonElement>('.registered-hours .confirm-button')?.click();
    http.expectOne('/api/hour-entries/61').flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    fixture.detectChanges();
    http
      .expectOne((request) => request.url === '/api/hour-entries')
      .flush([{ id: 62, projectId: 2, workDate: nextDate, durationMinutes: 30 }]);
    fixture.detectChanges();

    const rows = Array.from(
      fixture.nativeElement.querySelectorAll('tbody tr'),
    ) as HTMLTableRowElement[];
    expect(rows.map((row) => row.querySelector('th')?.textContent?.trim())).toEqual([
      'Project Beta',
    ]);
    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();
    const projectOptions = Array.from(
      document.body.querySelectorAll<HTMLSelectElement>('#projectId option'),
    ).map((option) => option.textContent?.trim());
    expect(projectOptions).toEqual([
      'Select a project',
      'Project Alpha',
      'Project Beta',
      'Unused Project',
    ]);
    document.body
      .querySelector<HTMLButtonElement>('.registration-dialog .secondary-button')
      ?.click();
  });

  it('keeps deletion success separate from refresh errors and does not repeat the delete on retry', () => {
    const dates = getWeekDates(getCurrentWeek());
    const selectedWeekLabel = fixture.nativeElement.querySelector('.week-number').textContent;
    initialRequests().flush([
      { id: 71, projectId: 1, workDate: formatDateOnly(dates[0]), durationMinutes: 75 },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.cell-entry-button').click();
    fixture.detectChanges();
    document.body.querySelector<HTMLButtonElement>('.registered-hours .remove-button')?.click();
    fixture.detectChanges();
    document.body.querySelector<HTMLButtonElement>('.registered-hours .confirm-button')?.click();
    http.expectOne('/api/hour-entries/71').flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    fixture.detectChanges();
    http
      .expectOne((request) => request.url === '/api/hour-entries')
      .flush('Unavailable', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Hour entry deleted successfully',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'entry was deleted',
    );
    http.expectNone(
      (request) => request.url === '/api/hour-entries' && request.method === 'DELETE',
    );

    fixture.nativeElement.querySelector('.error-message button').click();
    fixture.detectChanges();
    http.expectOne((request) => request.url === '/api/hour-entries').flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-weekly-total strong').textContent).toBe(
      '0:00',
    );
    expect(fixture.nativeElement.querySelector('.week-number').textContent).toBe(selectedWeekLabel);
    http.expectNone(
      (request) => request.url === '/api/hour-entries' && request.method === 'DELETE',
    );
    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();
    expect(document.body.querySelectorAll('#projectId option').length).toBe(4);
    document.body
      .querySelector<HTMLButtonElement>('.registration-dialog .secondary-button')
      ?.click();
  });

  it('shows loading, error, and allows retrying a failed hour request', () => {
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Loading',
    );
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();

    http.expectOne('/api/projects').flush(projects);
    http
      .expectOne((request) => request.url === '/api/hour-entries')
      .flush('Unavailable', { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not load working hours',
    );
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    fixture.nativeElement.querySelector('.error-message button')?.click();
    fixture.detectChanges();

    const retry = http.expectOne((request) => request.url === '/api/hour-entries');
    retry.flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state h2')?.textContent).toContain(
      'No hours booked yet',
    );
    expect(fixture.nativeElement.querySelector('.empty-weekly-total strong')?.textContent).toBe(
      '0:00',
    );
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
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
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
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
    expect(Array.from(projectSelect.options).map((option) => option.textContent?.trim())).toEqual([
      'Select a project',
      'Project Alpha',
      'Project Beta',
      'Unused Project',
    ]);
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
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('tbody tr') as HTMLTableRowElement[]).map(
        (row) => row.querySelector('th')?.textContent?.trim(),
      ),
    ).toEqual(['Project Alpha']);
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
    document.body.querySelector<HTMLButtonElement>('.dialog-actions .secondary-button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(document.body.querySelector('.registration-dialog')).toBeNull();

    fixture.nativeElement.querySelector('.primary-button').click();
    fixture.detectChanges();

    expect((document.body.querySelector('#hours') as HTMLInputElement).value).toBe('0');
    expect((document.body.querySelector('#minutes') as HTMLInputElement).value).toBe('0');
    expect((document.body.querySelector('#projectId') as HTMLSelectElement).selectedIndex).toBe(0);
    expect((document.body.querySelector('#workDate') as HTMLInputElement).value).toBe(
      formatEuropeanDate(new Date()),
    );

    document.body.querySelector<HTMLButtonElement>('.dialog-actions .secondary-button')?.click();
  });

  it('updates visible projects when navigating between populated and empty weeks', () => {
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

    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(0);
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();

    fixture.nativeElement.querySelector('[aria-label="Previous week"]').click();
    fixture.detectChanges();
    const previousRequest = http.expectOne((request) => request.url === '/api/hour-entries');
    previousRequest.flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(0);
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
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
