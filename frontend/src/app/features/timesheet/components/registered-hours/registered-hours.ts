import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HourEntry } from '../../../../core/models/hour-entry.model';
import { Project } from '../../../../core/models/project.model';
import { HourEntryService } from '../../../../core/services/hour-entry.service';
import { formatDuration } from '../../timesheet.utils';

export interface RegisteredHoursDialogData {
  project: Project;
  workDate: string;
  entries: HourEntry[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-registered-hours',
  styleUrl: './registered-hours.scss',
  templateUrl: './registered-hours.html',
})
export class RegisteredHours {
  private readonly hourEntryService = inject(HourEntryService);
  protected readonly dialogRef = inject<MatDialogRef<RegisteredHours, void>>(MatDialogRef);
  private readonly dialogData = inject<RegisteredHoursDialogData>(MAT_DIALOG_DATA);

  readonly project = this.dialogData.project;
  readonly workDate = this.dialogData.workDate;
  readonly entryDeleted = output<number>();
  readonly refreshRequested = output<void>();

  protected readonly entries = signal([...this.dialogData.entries]);
  protected readonly removing = signal(false);
  protected readonly confirmingEntryId = signal<number | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly awaitingRefresh = signal(false);
  protected readonly combinedMinutes = computed(() =>
    this.entries().reduce((total, entry) => total + entry.durationMinutes, 0),
  );
  protected readonly combinedDuration = computed(() => formatDuration(this.combinedMinutes()));

  protected get formattedWorkDate(): string {
    const [year, month, day] = this.workDate.split('-');
    return `${day}.${month}.${year}`;
  }

  protected durationLabel(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    const parts: string[] = [];

    if (hours > 0) {
      parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
    }
    if (remainingMinutes > 0 || parts.length === 0) {
      parts.push(`${remainingMinutes} ${remainingMinutes === 1 ? 'minute' : 'minutes'}`);
    }
    return parts.join(' and ');
  }

  protected requestRemoval(entry: HourEntry): void {
    if (!this.removing()) {
      this.errorMessage.set(null);
      this.successMessage.set(null);
      this.confirmingEntryId.set(entry.id);
    }
  }

  protected cancelRemoval(): void {
    if (!this.removing()) {
      this.confirmingEntryId.set(null);
    }
  }

  protected confirmRemoval(entry: HourEntry): void {
    if (this.removing() || this.confirmingEntryId() !== entry.id) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.confirmingEntryId.set(null);
    this.removing.set(true);
    this.dialogRef.disableClose = true;

    this.hourEntryService.deleteHourEntry(entry.id).subscribe({
      next: () => {
        this.entries.update((entries) => entries.filter((current) => current.id !== entry.id));
        this.removing.set(false);
        this.dialogRef.disableClose = false;
        this.successMessage.set('Hour entry removed successfully.');
        this.entryDeleted.emit(entry.id);
        if (this.entries().length === 0) {
          this.dialogRef.close();
        }
      },
      error: (error: unknown) => {
        this.removing.set(false);
        this.dialogRef.disableClose = false;
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.awaitingRefresh.set(true);
          this.errorMessage.set('This entry no longer exists. Refreshing this week...');
          this.refreshRequested.emit();
          return;
        }

        this.errorMessage.set('Could not delete this hour entry. Please try again.');
      },
    });
  }

  reconcileEntries(entries: HourEntry[]): void {
    const wasAwaitingRefresh = this.awaitingRefresh();
    this.entries.set(entries);
    this.awaitingRefresh.set(false);
    if (wasAwaitingRefresh) {
      this.errorMessage.set(null);
      this.successMessage.set('Timesheet refreshed. The entry had already been removed.');
    }
    if (entries.length === 0) {
      this.dialogRef.close();
    }
  }

  setRefreshError(): void {
    this.errorMessage.set(
      "Could not refresh this week's entries. Please retry from the timesheet.",
    );
  }
}
