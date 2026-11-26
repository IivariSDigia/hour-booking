import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { DateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatDatepickerInputHarness } from '@angular/material/datepicker/testing';
import { HourEntry } from '../../../../core/models/hour-entry.model';
import { HourRegistration } from './hour-registration';
import { Project } from '../../../../core/models/project.model';
import { addWeeks, formatEuropeanDate, getCurrentWeek } from '../../timesheet.utils';

describe('HourRegistration', () => {
  let fixture: ComponentFixture<HourRegistration>;
  let http: HttpTestingController;
  let dialogData: { projects: Project[]; selectedMonday: Date };
  let closeResults: Array<HourEntry | undefined>;
  let dialogRef: { close: (result?: HourEntry) => void; disableClose: boolean };

  const projects: Project[] = [
    { id: 1, name: 'Project Alpha' },
    { id: 2, name: 'Project Beta' },
  ];

  beforeEach(async () => {
    dialogData = { projects, selectedMonday: getCurrentWeek() };
    closeResults = [];
    dialogRef = {
      close: (result?: HourEntry) => closeResults.push(result),
      disableClose: false,
    };

    await TestBed.configureTestingModule({
      imports: [HourRegistration],
      providers: [
        { provide: MAT_DIALOG_DATA, useFactory: () => dialogData },
        { provide: MatDialogRef, useValue: dialogRef },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    createForm();
  });

  afterEach(() => {
    http.verify();
    fixture.destroy();
  });

  function createForm(selectedMonday: Date = getCurrentWeek()): void {
    dialogData.projects = projects;
    dialogData.selectedMonday = selectedMonday;
    fixture = TestBed.createComponent(HourRegistration);
    fixture.detectChanges();
  }

  function setField(selector: string, value: string): void {
    const field = fixture.nativeElement.querySelector(selector) as
      HTMLInputElement | HTMLSelectElement;
    field.value =
      field instanceof HTMLSelectElement && selector === '#projectId'
        ? field.options[Number(value)].value
        : value;
    field.dispatchEvent(
      new Event(field instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    );
    fixture.detectChanges();
  }

  function fillValidForm(): void {
    setField('#projectId', '1');
    setField('#workDate', '25.11.2026');
    setField('#hours', '2');
    setField('#minutes', '15');
  }

  function submitForm(): void {
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();
  }

  it('displays the available projects and initializes the form with today and zero duration', () => {
    const options = Array.from(
      fixture.nativeElement.querySelectorAll('#projectId option'),
    ) as HTMLOptionElement[];

    expect(options.map((option) => option.textContent?.trim())).toEqual([
      'Select a project',
      'Project Alpha',
      'Project Beta',
    ]);
    expect((fixture.nativeElement.querySelector('#workDate') as HTMLInputElement).value).toBe(
      formatEuropeanDate(new Date()),
    );
    expect((fixture.nativeElement.querySelector('#hours') as HTMLInputElement).value).toBe('0');
    expect((fixture.nativeElement.querySelector('#minutes') as HTMLInputElement).value).toBe('0');
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it('defaults the date to Monday for a week other than the current week', () => {
    const previousMonday = addWeeks(getCurrentWeek(), -1);
    fixture.destroy();
    createForm(previousMonday);

    expect((fixture.nativeElement.querySelector('#workDate') as HTMLInputElement).value).toBe(
      formatEuropeanDate(previousMonday),
    );
  });

  it('uses English calendar labels and starts the week on Monday', () => {
    const dateAdapter = fixture.debugElement.injector.get<DateAdapter<Date>>(DateAdapter);

    expect(dateAdapter.getFirstDayOfWeek()).toBe(1);
    expect(dateAdapter.getDayOfWeekNames('long')).toEqual([
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ]);
    expect(dateAdapter.getMonthNames('long')[1]).toBe('February');
  });

  it('allows selecting a date from the calendar', async () => {
    fixture.destroy();
    createForm(new Date(2026, 1, 23));

    const loader = TestbedHarnessEnvironment.loader(fixture);
    const dateInput = await loader.getHarness(MatDatepickerInputHarness);
    expect(await dateInput.getValue()).toBe('23.02.2026');

    await dateInput.openCalendar();
    const calendar = await dateInput.getCalendar();
    expect((await calendar.getCurrentViewLabel()).toLowerCase()).toContain('february 2026');
    const februaryFifteenth = (await calendar.getCells({ text: '15' }))[0];
    expect(await februaryFifteenth.getAriaLabel()).toContain('February 15, 2026');
    await februaryFifteenth.select();
    fixture.detectChanges();

    expect(await dateInput.getValue()).toBe('15.02.2026');
  });

  it('displays valid duration as hours and minutes', () => {
    setField('#hours', '2');
    setField('#minutes', '1');

    expect(fixture.nativeElement.querySelector('.duration-total')?.textContent).toContain(
      'Total: 2 hours and 1 minute',
    );
  });

  it('rejects a missing project and zero duration', () => {
    setField('#workDate', '25.11.2026');
    submitForm();

    expect(fixture.nativeElement.textContent).toContain('Select a project.');
    expect(fixture.nativeElement.textContent).toContain('greater than zero');
    http.expectNone('/api/hour-entries');
  });

  it('rejects a missing and invalid work date', () => {
    fillValidForm();
    setField('#workDate', '');
    submitForm();
    expect(fixture.nativeElement.textContent).toContain('Enter a valid work date.');
    http.expectNone('/api/hour-entries');

    setField('#workDate', '31.02.2026');
    submitForm();
    expect(fixture.nativeElement.textContent).toContain('Enter a valid work date.');
    http.expectNone('/api/hour-entries');
  });

  it('requires both duration fields', () => {
    fillValidForm();
    setField('#hours', '');
    setField('#minutes', '');
    submitForm();

    expect(fixture.nativeElement.textContent).toContain('Enter the number of hours.');
    expect(fixture.nativeElement.textContent).toContain('Enter the number of minutes.');
    http.expectNone('/api/hour-entries');
  });

  it('rejects negative hours and minutes', () => {
    fillValidForm();
    setField('#hours', '-1');
    setField('#minutes', '-1');
    submitForm();

    expect(fixture.nativeElement.textContent).toContain('Hours cannot be negative.');
    expect(fixture.nativeElement.textContent).toContain('Minutes cannot be negative.');
    http.expectNone('/api/hour-entries');
  });

  it('rejects minutes greater than 59 and fractional hours or minutes', () => {
    fillValidForm();
    setField('#minutes', '60');
    submitForm();
    expect(fixture.nativeElement.textContent).toContain('Minutes must be between 0 and 59.');
    http.expectNone('/api/hour-entries');

    setField('#hours', '1.5');
    setField('#minutes', '30');
    submitForm();
    expect(fixture.nativeElement.textContent).toContain('Hours must be a whole number.');
    http.expectNone('/api/hour-entries');

    setField('#hours', '1');
    setField('#minutes', '30.5');
    submitForm();
    expect(fixture.nativeElement.textContent).toContain('Minutes must be a whole number.');
    http.expectNone('/api/hour-entries');
  });

  it('rejects a duration that exceeds 24 hours', () => {
    fillValidForm();
    setField('#hours', '24');
    setField('#minutes', '1');
    submitForm();

    expect(fixture.nativeElement.textContent).toContain('cannot exceed 24 hours');
    http.expectNone('/api/hour-entries');
  });

  it('posts integer minutes and reports validation errors while preserving values for retry', () => {
    fillValidForm();
    expect(fixture.nativeElement.querySelector('.duration-total')?.textContent).toContain(
      'Total: 2 hours and 15 minutes',
    );
    submitForm();

    const failedRequest = http.expectOne('/api/hour-entries');
    expect(failedRequest.request.method).toBe('POST');
    expect(failedRequest.request.body).toEqual({
      projectId: 1,
      workDate: '2026-11-25',
      durationMinutes: 135,
    });
    failedRequest.flush(
      {
        detail: 'Request validation failed.',
        errors: { durationMinutes: 'must be less than or equal to 1440' },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'must be less than or equal to 1440',
    );
    expect((fixture.nativeElement.querySelector('#hours') as HTMLInputElement).value).toBe('2');
    expect((fixture.nativeElement.querySelector('#minutes') as HTMLInputElement).value).toBe('15');
    expect(closeResults).toEqual([]);
    expect(fixture.nativeElement.querySelector('.registration-dialog')).not.toBeNull();

    setField('#minutes', '30');
    submitForm();
    http.expectOne('/api/hour-entries').flush({
      id: 7,
      projectId: 1,
      workDate: '2026-11-25',
      durationMinutes: 150,
    });
  });

  it('prevents dismissal and repeated submissions while a save is pending', () => {
    fillValidForm();
    submitForm();

    const request = http.expectOne('/api/hour-entries');
    expect(dialogRef.disableClose).toBe(true);
    fixture.nativeElement.querySelector('.dialog-actions .secondary-button').click();
    fixture.detectChanges();

    expect(closeResults).toEqual([]);
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(true);
    http.expectNone('/api/hour-entries');

    request.flush({ id: 8, projectId: 1, workDate: '2026-11-25', durationMinutes: 135 });
    expect(closeResults).toEqual([
      { id: 8, projectId: 1, workDate: '2026-11-25', durationMinutes: 135 },
    ]);
  });

  it('shows a safe message when the selected project is no longer available', () => {
    fillValidForm();
    submitForm();
    http
      .expectOne('/api/hour-entries')
      .flush({ detail: 'Project does not exist.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'selected project is no longer available',
    );
    expect(fixture.nativeElement.textContent).not.toContain('Project does not exist.');
  });
});
