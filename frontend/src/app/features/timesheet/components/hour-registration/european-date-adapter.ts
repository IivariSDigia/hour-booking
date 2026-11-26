import { Injectable } from '@angular/core';
import { NativeDateAdapter, type MatDateFormats } from '@angular/material/core';
import { formatEuropeanDate } from '../../timesheet.utils';

const EUROPEAN_DATE_INPUT_FORMAT = {};

export const EUROPEAN_DATE_FORMATS: MatDateFormats = {
  parse: {
    dateInput: EUROPEAN_DATE_INPUT_FORMAT,
  },
  display: {
    dateInput: EUROPEAN_DATE_INPUT_FORMAT,
    monthYearLabel: { month: 'long', year: 'numeric' },
    dateA11yLabel: { day: 'numeric', month: 'long', year: 'numeric' },
    monthYearA11yLabel: { month: 'long', year: 'numeric' },
  },
};

@Injectable()
export class EuropeanDateAdapter extends NativeDateAdapter {
  override getFirstDayOfWeek(): number {
    return 1;
  }

  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    if (parseFormat !== EUROPEAN_DATE_INPUT_FORMAT || typeof value !== 'string') {
      return this.invalid();
    }

    const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
    if (!match) {
      return this.invalid();
    }

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    const date = new Date(0);
    date.setFullYear(year, month - 1, day);
    date.setHours(0, 0, 0, 0);

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
      ? date
      : this.invalid();
  }

  override format(date: Date, displayFormat: object): string {
    if (displayFormat === EUROPEAN_DATE_INPUT_FORMAT) {
      if (!this.isValid(date)) {
        throw new Error('EuropeanDateAdapter: Cannot format invalid date.');
      }

      return formatEuropeanDate(date);
    }

    return super.format(date, displayFormat);
  }
}
