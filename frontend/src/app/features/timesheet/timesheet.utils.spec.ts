import { HourEntry } from '../../core/models/hour-entry.model';
import { Project } from '../../core/models/project.model';
import {
  addWeeks,
  aggregateTimesheet,
  formatDateOnly,
  formatDuration,
  formatEuropeanDate,
  formatEuropeanShortDate,
  formatWeekDateRange,
  formatWeekdayDate,
  getCurrentWeek,
  getIsoWeek,
  getMonday,
  getWeekDates,
} from './timesheet.utils';

describe('timesheet date calculations', () => {
  it('calculates the current week from the local calendar date', () => {
    expect(formatDateOnly(getCurrentWeek(new Date(2026, 10, 26)))).toBe('2026-11-23');
  });

  it('returns Monday through Sunday for a week', () => {
    expect(getWeekDates(new Date(2026, 10, 26)).map(formatDateOnly)).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
  });

  it('navigates across month and year boundaries', () => {
    expect(formatDateOnly(addWeeks(new Date(2026, 2, 2), -1))).toBe('2026-02-23');
    expect(formatDateOnly(addWeeks(new Date(2026, 11, 28), 1))).toBe('2027-01-04');
  });

  it('normalizes any date to its Monday', () => {
    expect(formatDateOnly(getMonday(new Date(2026, 10, 29)))).toBe('2026-11-23');
  });

  it('calculates ISO week numbers and numbering years, including week 53', () => {
    expect(getIsoWeek(new Date(2026, 10, 23))).toEqual({ weekNumber: 48, weekYear: 2026 });
    expect(getIsoWeek(new Date(2021, 0, 1))).toEqual({ weekNumber: 53, weekYear: 2020 });
    expect(getIsoWeek(new Date(2021, 0, 4))).toEqual({ weekNumber: 1, weekYear: 2021 });
  });

  it('formats a local date without converting it through UTC', () => {
    expect(formatDateOnly(new Date(2026, 0, 1))).toBe('2026-01-01');
  });

  it('formats full and short European dates with leading zeroes', () => {
    const date = new Date(2026, 1, 1);

    expect(formatEuropeanDate(date)).toBe('01.02.2026');
    expect(formatEuropeanShortDate(date)).toBe('01.02.');
  });

  it('formats timesheet day labels with English weekday names', () => {
    expect(formatWeekdayDate(new Date(2026, 10, 26))).toBe('Thu 26.11.');
  });

  it('formats week ranges across month and year boundaries', () => {
    expect(formatWeekDateRange(new Date(2026, 1, 23), new Date(2026, 2, 1))).toBe(
      '23.02.2026 – 01.03.2026',
    );
    expect(formatWeekDateRange(new Date(2026, 11, 28), new Date(2027, 0, 3))).toBe(
      '28.12.2026 – 03.01.2027',
    );
  });

  it('keeps display and API dates on the same local calendar day', () => {
    const localDate = new Date(2026, 1, 1, 0, 0, 0);

    expect(formatEuropeanDate(localDate)).toBe('01.02.2026');
    expect(formatDateOnly(localDate)).toBe('2026-02-01');
  });
});

describe('timesheet working time calculations', () => {
  const projects: Project[] = [
    { id: 1, name: 'Project Alpha' },
    { id: 2, name: 'Project Beta' },
    { id: 3, name: 'Unused Project' },
  ];
  const dates = getWeekDates(new Date(2026, 10, 23));

  it('returns zero totals for empty entries and retains every project', () => {
    const totals = aggregateTimesheet(projects, [], dates);

    expect(totals.minutesByProject[3]).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(totals.projectTotals[3]).toBe(0);
    expect(totals.dailyTotals).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(totals.weeklyTotal).toBe(0);
  });

  it('aggregates multiple entries by project and date and calculates all totals', () => {
    const entries: HourEntry[] = [
      { id: 1, projectId: 1, workDate: '2026-11-23', durationMinutes: 45 },
      { id: 2, projectId: 1, workDate: '2026-11-23', durationMinutes: 90 },
      { id: 3, projectId: 1, workDate: '2026-11-24', durationMinutes: 120 },
      { id: 4, projectId: 2, workDate: '2026-11-23', durationMinutes: 60 },
    ];
    const totals = aggregateTimesheet(projects, entries, dates);

    expect(totals.minutesByProject[1]).toEqual([135, 120, 0, 0, 0, 0, 0]);
    expect(totals.projectTotals[1]).toBe(255);
    expect(totals.projectTotals[2]).toBe(60);
    expect(totals.projectTotals[3]).toBe(0);
    expect(totals.dailyTotals).toEqual([195, 120, 0, 0, 0, 0, 0]);
    expect(totals.weeklyTotal).toBe(315);
  });

  it('formats durations in H:mm without wrapping after 24 hours', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(1500)).toBe('25:00');
  });

  it('preserves weekly totals exceeding 24 hours', () => {
    const totals = aggregateTimesheet(
      projects,
      [
        { id: 1, projectId: 1, workDate: '2026-11-23', durationMinutes: 1440 },
        { id: 2, projectId: 1, workDate: '2026-11-24', durationMinutes: 60 },
      ],
      dates,
    );

    expect(totals.weeklyTotal).toBe(1500);
    expect(formatDuration(totals.weeklyTotal)).toBe('25:00');
  });
});
