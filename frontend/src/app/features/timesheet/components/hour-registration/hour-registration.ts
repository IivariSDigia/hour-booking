import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { HourEntry, HourEntryRequest } from '../../../../core/models/hour-entry.model';
import { Project } from '../../../../core/models/project.model';
import { HourEntryService } from '../../../../core/services/hour-entry.service';
import { formatDateOnly, formatDuration, getCurrentWeek, getMonday } from '../../timesheet.utils';
import { EuropeanDateAdapter, EUROPEAN_DATE_FORMATS } from './european-date-adapter';

export interface HourRegistrationDialogData {
  projects: Project[];
  selectedMonday: Date;
}

function validWorkDate(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (value === null) {
    return null;
  }
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return { date: true };
  }

  return null;
}

function nonNegativeInteger(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return { integer: true };
  }
  return value < 0 ? { min: true } : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const durationValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const hours: unknown = control.get('hours')?.value;
  const minutes: unknown = control.get('minutes')?.value;
  if (
    typeof hours !== 'number' ||
    typeof minutes !== 'number' ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    minutes < 0
  ) {
    return null;
  }

  const totalMinutes = hours * 60 + minutes;
  if (totalMinutes <= 0) {
    return { durationZero: true };
  }
  return totalMinutes > 1440 ? { durationTooLong: true } : null;
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDatepickerModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  providers: [
    { provide: DateAdapter, useClass: EuropeanDateAdapter },
    { provide: MAT_DATE_LOCALE, useValue: 'en-US' },
    { provide: MAT_DATE_FORMATS, useValue: EUROPEAN_DATE_FORMATS },
  ],
  selector: 'app-hour-registration',
  styleUrl: './hour-registration.scss',
  templateUrl: './hour-registration.html',
})
export class HourRegistration implements OnInit {
  private readonly hourEntryService = inject(HourEntryService);
  private readonly dialogRef = inject<MatDialogRef<HourRegistration, HourEntry>>(MatDialogRef);
  private readonly dialogData = inject<HourRegistrationDialogData>(MAT_DIALOG_DATA);

  readonly projects = this.dialogData.projects;
  readonly selectedMonday = this.dialogData.selectedMonday;

  protected readonly saving = signal(false);
  protected readonly submissionError = signal<string | null>(null);
  protected readonly form = new FormGroup(
    {
      projectId: new FormControl<number | null>(null, Validators.required),
      workDate: new FormControl<Date | null>(null, [Validators.required, validWorkDate]),
      hours: new FormControl<number | null>(0, [Validators.required, nonNegativeInteger]),
      minutes: new FormControl<number | null>(0, [
        Validators.required,
        nonNegativeInteger,
        Validators.max(59),
      ]),
    },
    { validators: durationValidator },
  );

  ngOnInit(): void {
    this.form.controls.workDate.setValue(this.defaultWorkDate());
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { projectId, workDate, hours, minutes } = this.form.getRawValue();
    if (projectId === null || workDate === null || hours === null || minutes === null) {
      this.form.markAllAsTouched();
      return;
    }

    const request: HourEntryRequest = {
      projectId,
      workDate: formatDateOnly(workDate),
      durationMinutes: hours * 60 + minutes,
    };

    this.submissionError.set(null);
    this.saving.set(true);
    this.dialogRef.disableClose = true;
    this.hourEntryService.createHourEntry(request).subscribe({
      next: (entry) => {
        this.dialogRef.close(entry);
      },
      error: (error: unknown) => {
        this.submissionError.set(this.getSubmissionError(error));
        this.saving.set(false);
        this.dialogRef.disableClose = false;
      },
    });
  }

  protected cancel(): void {
    if (!this.saving()) {
      this.dialogRef.close();
    }
  }

  protected showFieldError(controlName: 'projectId' | 'workDate' | 'hours' | 'minutes'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  protected get totalDuration(): string | null {
    const hours = this.form.controls.hours.value;
    const minutes = this.form.controls.minutes.value;
    if (
      typeof hours !== 'number' ||
      typeof minutes !== 'number' ||
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes)
    ) {
      return null;
    }

    const totalMinutes = hours * 60 + minutes;
    return totalMinutes > 0 && totalMinutes <= 1440 ? formatDuration(totalMinutes) : null;
  }

  protected formatDurationLabel(duration: string): string {
    const [hours, minutes] = duration.split(':').map(Number);
    const hourLabel = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    const minuteLabel = `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
    return `Total: ${hourLabel} and ${minuteLabel}`;
  }

  private defaultWorkDate(): Date {
    const selectedMonday = formatDateOnly(getMonday(this.selectedMonday));
    if (selectedMonday !== formatDateOnly(getCurrentWeek())) {
      return getMonday(this.selectedMonday);
    }

    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), today.getDate());
  }

  private getSubmissionError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'The selected project is no longer available. Please choose another project.';
    }

    const fieldErrors = this.getProblemFieldErrors(error);
    if (fieldErrors.length > 0) {
      return `The server could not accept this entry: ${fieldErrors.join(' ')}`;
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'The server could not accept this entry. Please review the project, work date, and duration.';
    }

    return 'Could not save your hours. Please try again.';
  }

  private getProblemFieldErrors(error: unknown): string[] {
    if (!(error instanceof HttpErrorResponse)) {
      return [];
    }

    const body: unknown = error.error;
    if (!isRecord(body)) {
      return [];
    }

    const problemErrors = body['errors'];
    if (!isRecord(problemErrors)) {
      return [];
    }

    const messages: string[] = [];
    for (const field of ['projectId', 'workDate', 'durationMinutes']) {
      const message = problemErrors[field];
      if (typeof message === 'string') {
        messages.push(message);
      }
    }
    return messages;
  }
}
