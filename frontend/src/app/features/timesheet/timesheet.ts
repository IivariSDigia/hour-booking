import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { catchError, finalize, map, of, Subject, switchMap } from 'rxjs';
import { HourEntry } from '../../core/models/hour-entry.model';
import { Project } from '../../core/models/project.model';
import { HourEntryService } from '../../core/services/hour-entry.service';
import { ProjectService } from '../../core/services/project.service';
import {
  HourRegistration,
  HourRegistrationDialogData,
} from './components/hour-registration/hour-registration';
import {
  RegisteredHours,
  RegisteredHoursDialogData,
} from './components/registered-hours/registered-hours';
import {
  addWeeks,
  aggregateTimesheet,
  formatDateOnly,
  formatDuration,
  formatWeekDateRange,
  formatWeekdayDate,
  getCurrentWeek,
  getIsoWeek,
  getWeekDates,
} from './timesheet.utils';

type WeekRequestResult = { key: string; entries: HourEntry[] } | { key: string; error: unknown };

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule],
  selector: 'app-timesheet',
  styleUrl: './timesheet.scss',
  templateUrl: './timesheet.html',
})
export class Timesheet {
  private readonly dialog = inject(MatDialog);
  private readonly hourEntryService = inject(HourEntryService);
  private readonly projectService = inject(ProjectService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly weekRequests = new Subject<{ monday: Date; key: string }>();
  private registeredHoursDialog: MatDialogRef<RegisteredHours, void> | null = null;

  protected readonly projects = signal<Project[]>([]);
  protected readonly hourEntries = signal<HourEntry[]>([]);
  protected readonly selectedMonday = signal(getCurrentWeek());
  protected readonly projectsLoading = signal(false);
  protected readonly entriesLoading = signal(false);
  protected readonly projectsError = signal(false);
  protected readonly entriesError = signal(false);
  protected readonly entriesErrorMessage = signal(
    'Could not load working hours for this week. Please try again.',
  );
  protected readonly registrationOpen = signal(false);
  protected readonly registrationMessage = signal<string | null>(null);
  private readonly refreshingAfterDeletion = signal(false);
  protected readonly weekDates = computed(() => getWeekDates(this.selectedMonday()));
  protected readonly isoWeek = computed(() => getIsoWeek(this.selectedMonday()));
  protected readonly canRegisterHours = computed(
    () => !this.projectsLoading() && !this.projectsError() && this.projects().length > 0,
  );
  protected readonly weekRange = computed(() => {
    const dates = this.weekDates();
    return formatWeekDateRange(dates[0], dates[6]);
  });
  protected readonly totals = computed(() =>
    aggregateTimesheet(this.projects(), this.hourEntries(), this.weekDates()),
  );
  protected readonly visibleProjects = computed(() =>
    this.projects().filter((project) => this.totals().projectTotals[project.id] > 0),
  );
  protected readonly showGrid = computed(
    () =>
      !this.projectsLoading() &&
      !this.entriesLoading() &&
      !this.projectsError() &&
      !this.entriesError(),
  );

  constructor() {
    this.weekRequests
      .pipe(
        switchMap(({ monday, key }) => {
          const dates = getWeekDates(monday);
          this.entriesLoading.set(true);
          this.entriesError.set(false);
          this.hourEntries.set([]);

          return this.hourEntryService
            .getHourEntries(formatDateOnly(dates[0]), formatDateOnly(dates[6]))
            .pipe(
              map((entries): WeekRequestResult => ({ key, entries })),
              catchError((error: unknown) => of<WeekRequestResult>({ key, error })),
              finalize(() => {
                if (this.selectedWeekKey() === key) {
                  this.entriesLoading.set(false);
                }
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (result.key !== this.selectedWeekKey()) {
          return;
        }

        if ('error' in result) {
          this.entriesError.set(true);
          if (this.refreshingAfterDeletion()) {
            this.entriesErrorMessage.set(
              'The entry was deleted, but this week could not be refreshed. Please retry.',
            );
          }
          this.registeredHoursDialog?.componentInstance.setRefreshError();
          return;
        }

        this.hourEntries.set(result.entries);
        this.entriesErrorMessage.set(
          'Could not load working hours for this week. Please try again.',
        );
        this.refreshingAfterDeletion.set(false);
        this.reconcileRegisteredHoursDialog(result.entries);
      });
  }

  ngOnInit(): void {
    this.loadProjects();
    this.loadSelectedWeek();
  }

  protected goToPreviousWeek(): void {
    this.selectWeek(addWeeks(this.selectedMonday(), -1));
  }

  protected goToNextWeek(): void {
    this.selectWeek(addWeeks(this.selectedMonday(), 1));
  }

  protected goToCurrentWeek(): void {
    this.selectWeek(getCurrentWeek());
  }

  protected openRegistration(): void {
    if (!this.canRegisterHours() || this.registrationOpen()) {
      return;
    }

    this.registrationMessage.set(null);
    this.registrationOpen.set(true);
    this.dialog
      .open<HourRegistration, HourRegistrationDialogData, HourEntry>(HourRegistration, {
        data: {
          projects: this.projects(),
          selectedMonday: this.selectedMonday(),
        },
        panelClass: 'hour-registration-dialog-panel',
        width: '34rem',
        maxWidth: 'calc(100vw - 2rem)',
        maxHeight: '90vh',
        autoFocus: '#projectId',
        restoreFocus: true,
        ariaLabelledBy: 'registration-title',
        ariaDescribedBy: 'registration-description',
        enterAnimationDuration: 0,
        exitAnimationDuration: 0,
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((entry) => {
        this.registrationOpen.set(false);
        if (entry) {
          this.handleRegistrationSaved(entry);
        }
      });
  }

  protected openRegisteredHours(project: Project, date: Date): void {
    if (this.registeredHoursDialog) {
      return;
    }

    const workDate = formatDateOnly(date);
    const entries = this.hourEntries().filter(
      (entry) => entry.projectId === project.id && entry.workDate === workDate,
    );
    if (entries.length === 0) {
      return;
    }

    const dialogRef = this.dialog.open<RegisteredHours, RegisteredHoursDialogData, void>(
      RegisteredHours,
      {
        data: { project, workDate, entries },
        panelClass: 'registered-hours-dialog-panel',
        width: '34rem',
        maxWidth: 'calc(100vw - 2rem)',
        maxHeight: '90vh',
        autoFocus: '#registered-hours-close',
        restoreFocus: true,
        ariaLabelledBy: 'registered-hours-title',
        ariaDescribedBy: 'registered-hours-description',
        enterAnimationDuration: 0,
        exitAnimationDuration: 0,
      },
    );
    this.registeredHoursDialog = dialogRef;
    dialogRef.componentInstance.entryDeleted.subscribe(() => {
      this.registrationMessage.set('Hour entry deleted successfully.');
      this.refreshingAfterDeletion.set(true);
      this.loadSelectedWeek();
    });
    dialogRef.componentInstance.refreshRequested.subscribe(() => this.loadSelectedWeek());
    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.registeredHoursDialog === dialogRef) {
          this.registeredHoursDialog = null;
        }
      });
  }

  protected handleRegistrationSaved(entry: HourEntry): void {
    const dates = this.weekDates();
    const startDate = formatDateOnly(dates[0]);
    const endDate = formatDateOnly(dates[6]);
    this.registrationMessage.set(
      entry.workDate < startDate || entry.workDate > endDate
        ? 'Hours saved successfully. The entry is for another week and is not shown in this timesheet.'
        : 'Hours saved successfully.',
    );
    this.loadSelectedWeek();
  }

  protected retryFailedRequests(): void {
    if (this.projectsError()) {
      this.loadProjects();
    }
    if (this.entriesError()) {
      this.loadSelectedWeek();
    }
  }

  protected formatTime(minutes: number): string {
    return formatDuration(minutes);
  }

  protected formatDayLabel(date: Date): string {
    return formatWeekdayDate(date);
  }

  protected registeredHoursButtonLabel(project: Project, date: Date, minutes: number): string {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear().toString().padStart(4, '0');
    return `View registered hours for ${project.name} on ${day}.${month}.${year}; total ${formatDuration(minutes)}.`;
  }

  private selectedWeekKey(): string {
    return formatDateOnly(this.selectedMonday());
  }

  private selectWeek(monday: Date): void {
    if (formatDateOnly(monday) === this.selectedWeekKey()) {
      return;
    }

    this.selectedMonday.set(monday);
    this.loadSelectedWeek();
  }

  private loadSelectedWeek(): void {
    this.entriesError.set(false);
    this.hourEntries.set([]);
    this.weekRequests.next({ monday: this.selectedMonday(), key: this.selectedWeekKey() });
  }

  private reconcileRegisteredHoursDialog(entries: HourEntry[]): void {
    const component = this.registeredHoursDialog?.componentInstance;
    if (!component) {
      return;
    }

    const matchingEntries = entries.filter(
      (entry) => entry.projectId === component.project.id && entry.workDate === component.workDate,
    );
    component.reconcileEntries(matchingEntries);
  }

  private loadProjects(): void {
    this.projectsLoading.set(true);
    this.projectsError.set(false);

    this.projectService
      .getProjects()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.projectsLoading.set(false)),
      )
      .subscribe({
        next: (projects) => this.projects.set(projects),
        error: () => this.projectsError.set(true),
      });
  }
}
