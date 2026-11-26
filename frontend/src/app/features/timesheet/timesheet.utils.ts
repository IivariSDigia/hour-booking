import { HourEntry } from '../../core/models/hour-entry.model';
import { Project } from '../../core/models/project.model';

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export interface IsoWeek {
  weekNumber: number;
  weekYear: number;
}

export interface TimesheetTotals {
  minutesByProject: Record<number, number[]>;
  projectTotals: Record<number, number>;
  dailyTotals: number[];
  weeklyTotal: number;
}

export function getMonday(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - daysSinceMonday);
  return monday;
}

export function getCurrentWeek(referenceDate: Date = new Date()): Date {
  return getMonday(referenceDate);
}

export function addWeeks(monday: Date, amount: number): Date {
  const result = getMonday(monday);
  result.setDate(result.getDate() + amount * 7);
  return result;
}

export function getWeekDates(monday: Date): Date[] {
  const start = getMonday(monday);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    date.setDate(date.getDate() + index);
    return date;
  });
}

export function getIsoWeek(date: Date): IsoWeek {
  const localDateAsUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const weekdayFromMonday = (new Date(localDateAsUtc).getUTCDay() + 6) % 7;
  const thursday = new Date(localDateAsUtc);
  thursday.setUTCDate(thursday.getUTCDate() + 3 - weekdayFromMonday);

  const weekYear = thursday.getUTCFullYear();
  const januaryFourth = new Date(Date.UTC(weekYear, 0, 4));
  const januaryFourthWeekday = (januaryFourth.getUTCDay() + 6) % 7;
  januaryFourth.setUTCDate(januaryFourth.getUTCDate() - januaryFourthWeekday + 3);

  return {
    weekNumber:
      Math.round((thursday.getTime() - januaryFourth.getTime()) / (7 * DAY_IN_MILLISECONDS)) + 1,
    weekYear,
  };
}

export function formatDateOnly(date: Date): string {
  const year = date.getFullYear().toString().padStart(4, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatEuropeanDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear().toString().padStart(4, '0');
  return `${day}.${month}.${year}`;
}

export function formatEuropeanShortDate(date: Date): string {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${day}.${month}.`;
}

export function formatWeekdayDate(date: Date): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  return `${weekday} ${formatEuropeanShortDate(date)}`;
}

export function formatWeekDateRange(startDate: Date, endDate: Date): string {
  return `${formatEuropeanDate(startDate)} – ${formatEuropeanDate(endDate)}`;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}:${remainingMinutes.toString().padStart(2, '0')}`;
}

export function aggregateTimesheet(
  projects: Project[],
  entries: HourEntry[],
  dates: Date[],
): TimesheetTotals {
  const minutesByProject: Record<number, number[]> = Object.fromEntries(
    projects.map((project) => [project.id, Array<number>(dates.length).fill(0)]),
  );
  const dailyTotals = Array<number>(dates.length).fill(0);
  const dayIndexByDate = new Map(dates.map((date, index) => [formatDateOnly(date), index]));

  for (const entry of entries) {
    const dayIndex = dayIndexByDate.get(entry.workDate);
    if (dayIndex === undefined) {
      continue;
    }

    minutesByProject[entry.projectId] ??= Array<number>(dates.length).fill(0);
    minutesByProject[entry.projectId][dayIndex] += entry.durationMinutes;
    dailyTotals[dayIndex] += entry.durationMinutes;
  }

  const projectTotals: Record<number, number> = {};
  for (const project of projects) {
    projectTotals[project.id] = minutesByProject[project.id].reduce(
      (total, minutes) => total + minutes,
      0,
    );
  }

  return {
    minutesByProject,
    projectTotals,
    dailyTotals,
    weeklyTotal: dailyTotals.reduce((total, minutes) => total + minutes, 0),
  };
}
