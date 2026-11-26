import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HourEntry } from '../../../../core/models/hour-entry.model';
import { Project } from '../../../../core/models/project.model';
import { RegisteredHours, RegisteredHoursDialogData } from './registered-hours';

describe('RegisteredHours', () => {
  let fixture: ComponentFixture<RegisteredHours>;
  let http: HttpTestingController;
  let dialogData: RegisteredHoursDialogData;
  let close: ReturnType<typeof vi.fn>;
  let dialogRef: { close: typeof close; disableClose: boolean };

  const project: Project = { id: 1, name: 'Project Alpha' };
  const firstEntry: HourEntry = {
    id: 17,
    projectId: 1,
    workDate: '2026-11-23',
    durationMinutes: 60,
  };
  const secondEntry: HourEntry = {
    id: 18,
    projectId: 1,
    workDate: '2026-11-23',
    durationMinutes: 60,
  };

  beforeEach(async () => {
    dialogData = {
      project,
      workDate: '2026-11-23',
      entries: [firstEntry, secondEntry],
    };
    close = vi.fn();
    dialogRef = { close, disableClose: false };

    await TestBed.configureTestingModule({
      imports: [RegisteredHours],
      providers: [
        { provide: MAT_DIALOG_DATA, useFactory: () => dialogData },
        { provide: MatDialogRef, useValue: dialogRef },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RegisteredHours);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    fixture.destroy();
  });

  it('displays the project, European date, distinct entries, and combined duration', () => {
    expect(fixture.nativeElement.textContent).toContain('Project Alpha');
    expect(fixture.nativeElement.textContent).toContain('23.11.2026');
    expect(fixture.nativeElement.querySelectorAll('.entry-item').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.entry-duration')[0].textContent).toContain(
      '1 hour',
    );
    expect(fixture.nativeElement.querySelector('.combined-duration').textContent).toContain(
      '2 hours',
    );
    expect(fixture.nativeElement.querySelector('.combined-duration').textContent).toContain('2:00');
  });

  it('requires confirmation and sends no request when confirmation is cancelled', () => {
    fixture.nativeElement.querySelector('.remove-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.confirmation').textContent).toContain(
      'Remove 1 hour from Project Alpha on 23.11.2026?',
    );
    fixture.nativeElement.querySelector('.confirmation .secondary-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.confirmation')).toBeNull();
    http.expectNone((request) => request.method === 'DELETE');
  });

  it('deletes only the selected identifier, prevents duplicate submission, and recalculates duration', () => {
    const deletedIds: number[] = [];
    fixture.componentInstance.entryDeleted.subscribe((id) => deletedIds.push(id));

    fixture.nativeElement.querySelectorAll('.remove-button')[1].click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirm-button').click();
    fixture.detectChanges();

    const request = http.expectOne('/api/hour-entries/18');
    expect(request.request.method).toBe('DELETE');
    expect(dialogRef.disableClose).toBe(true);
    expect(fixture.nativeElement.querySelector('.progress-message')?.textContent).toContain(
      'Removing hour entry',
    );
    expect(
      Array.from(fixture.nativeElement.querySelectorAll('button:disabled')).length,
    ).toBeGreaterThan(0);

    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(deletedIds).toEqual([18]);
    expect(fixture.nativeElement.querySelectorAll('.entry-item').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.combined-duration').textContent).toContain('1:00');
    expect(dialogRef.disableClose).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'removed successfully',
    );
    expect(close).not.toHaveBeenCalled();
  });

  it('preserves entries after deletion errors and allows retrying', () => {
    fixture.nativeElement.querySelector('.remove-button').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirm-button').click();
    http
      .expectOne('/api/hour-entries/17')
      .flush({ detail: 'Unavailable' }, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.entry-item').length).toBe(2);
    expect(fixture.nativeElement.querySelector('.combined-duration').textContent).toContain('2:00');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Could not delete',
    );

    fixture.nativeElement.querySelector('.remove-button').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirm-button').click();
    http.expectOne('/api/hour-entries/17').flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.entry-item').length).toBe(1);
  });

  it('refreshes stale entries after a 404 and closes when none remain', () => {
    const refreshRequests: number[] = [];
    fixture.componentInstance.refreshRequested.subscribe(() => refreshRequests.push(1));

    fixture.nativeElement.querySelector('.remove-button').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.confirm-button').click();
    http
      .expectOne('/api/hour-entries/17')
      .flush({ detail: 'Not found' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(refreshRequests).toEqual([1]);
    expect(fixture.nativeElement.querySelectorAll('.entry-item').length).toBe(2);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'no longer exists',
    );

    fixture.componentInstance.reconcileEntries([]);
    fixture.detectChanges();
    expect(close).toHaveBeenCalled();
  });
});
