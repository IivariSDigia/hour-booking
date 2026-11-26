import { HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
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
import { HourEntry, HourEntryRequest } from '../../../../core/models/hour-entry.model';
import { Project } from '../../../../core/models/project.model';
import { HourEntryService } from '../../../../core/services/hour-entry.service';
import { formatDateOnly, formatDuration, getCurrentWeek, getMonday } from '../../timesheet.utils';

function validDateOnly(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { date: true };
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return formatDateOnly(date) === value ? null : { date: true };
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
  imports: [ReactiveFormsModule],
  selector: 'app-hour-registration',
  styleUrl: './hour-registration.scss',
  templateUrl: './hour-registration.html',
})
export class HourRegistration implements AfterViewInit, OnInit {
  private readonly hourEntryService = inject(HourEntryService);
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly projectSelect =
    viewChild.required<ElementRef<HTMLSelectElement>>('projectSelect');
  private readonly destroyRef = inject(DestroyRef);
  private opener: HTMLElement | null = null;

  readonly projects = input.required<Project[]>();
  readonly selectedMonday = input.required<Date>();
  readonly saved = output<HourEntry>();
  readonly cancelled = output<void>();

  protected readonly saving = signal(false);
  protected readonly submissionError = signal<string | null>(null);
  protected readonly form = new FormGroup(
    {
      projectId: new FormControl<number | null>(null, Validators.required),
      workDate: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, validDateOnly],
      }),
      hours: new FormControl<number | null>(0, [Validators.required, nonNegativeInteger]),
      minutes: new FormControl<number | null>(0, [
        Validators.required,
        nonNegativeInteger,
        Validators.max(59),
      ]),
    },
    { validators: durationValidator },
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      const dialog = this.dialog().nativeElement;
      if (dialog.open) {
        dialog.close();
      }
      this.opener?.focus();
    });
  }

  ngOnInit(): void {
    this.form.controls.workDate.setValue(this.defaultWorkDate());
  }

  ngAfterViewInit(): void {
    const activeElement = this.document.activeElement;
    this.opener = activeElement instanceof HTMLElement ? activeElement : null;
    this.dialog().nativeElement.showModal();
    this.projectSelect().nativeElement.focus();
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
    if (projectId === null || hours === null || minutes === null) {
      this.form.markAllAsTouched();
      return;
    }

    const request: HourEntryRequest = {
      projectId,
      workDate,
      durationMinutes: hours * 60 + minutes,
    };

    this.submissionError.set(null);
    this.saving.set(true);
    this.hourEntryService.createHourEntry(request).subscribe({
      next: (entry) => {
        this.dialog().nativeElement.close();
        this.saved.emit(entry);
      },
      error: (error: unknown) => {
        this.submissionError.set(this.getSubmissionError(error));
        this.saving.set(false);
      },
    });
  }

  protected cancel(event?: Event): void {
    event?.preventDefault();
    if (!this.saving()) {
      this.cancelled.emit();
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

  private defaultWorkDate(): string {
    const selectedMonday = formatDateOnly(getMonday(this.selectedMonday()));
    return selectedMonday === formatDateOnly(getCurrentWeek())
      ? formatDateOnly(new Date())
      : selectedMonday;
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
