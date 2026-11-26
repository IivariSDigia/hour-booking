import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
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

  protected readonly projects = signal<Project[]>([]);
  protected readonly hourEntries = signal<HourEntry[]>([]);
  protected readonly selectedMonday = signal(getCurrentWeek());
  protected readonly projectsLoading = signal(false);
  protected readonly entriesLoading = signal(false);
  protected readonly projectsError = signal(false);
  protected readonly entriesError = signal(false);
  protected readonly registrationOpen = signal(false);
  protected readonly registrationMessage = signal<string | null>(null);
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
          return;
        }

        this.hourEntries.set(result.entries);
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
