import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HourEntry, HourEntryRequest } from '../models/hour-entry.model';

@Injectable({
  providedIn: 'root',
})
export class HourEntryService {
  private readonly http = inject(HttpClient);

  getHourEntries(startDate: string, endDate: string): Observable<HourEntry[]> {
    const params = new HttpParams().set('startDate', startDate).set('endDate', endDate);

    return this.http.get<HourEntry[]>('/api/hour-entries', { params });
  }

  createHourEntry(request: HourEntryRequest): Observable<HourEntry> {
    return this.http.post<HourEntry>('/api/hour-entries', request);
  }

  deleteHourEntry(id: number): Observable<void> {
    return this.http.delete<void>(`/api/hour-entries/${id}`);
  }
}
