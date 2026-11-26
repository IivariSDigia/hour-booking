import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HourEntry, HourEntryRequest } from '../models/hour-entry.model';
import { HourEntryService } from './hour-entry.service';

describe('HourEntryService', () => {
  let service: HourEntryService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [HourEntryService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(HourEntryService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('gets hour entries with the requested date range', () => {
    const entries: HourEntry[] = [
      { id: 7, projectId: 3, workDate: '2026-11-23', durationMinutes: 90 },
    ];
    let result: HourEntry[] | undefined;

    service.getHourEntries('2026-11-23', '2026-11-29').subscribe((response) => (result = response));

    const request = httpTestingController.expectOne(
      (request) => request.url === '/api/hour-entries',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('startDate')).toBe('2026-11-23');
    expect(request.request.params.get('endDate')).toBe('2026-11-29');
    request.flush(entries);

    expect(result).toEqual(entries);
  });

  it('posts the hour entry request and returns the created entry', () => {
    const requestBody: HourEntryRequest = {
      projectId: 3,
      workDate: '2026-11-23',
      durationMinutes: 90,
    };
    const createdEntry: HourEntry = { id: 7, ...requestBody };
    let result: HourEntry | undefined;

    service.createHourEntry(requestBody).subscribe((response) => (result = response));

    const request = httpTestingController.expectOne('/api/hour-entries');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(requestBody);
    request.flush(createdEntry);

    expect(result).toEqual(createdEntry);
  });

  it('propagates HTTP errors', () => {
    let receivedError: unknown;

    service
      .getHourEntries('2026-11-23', '2026-11-29')
      .subscribe({ error: (error: unknown) => (receivedError = error) });

    httpTestingController
      .expectOne((request) => request.url === '/api/hour-entries')
      .flush('Request failed', {
        status: 500,
        statusText: 'Server Error',
      });

    expect(receivedError).toMatchObject({ status: 500 });
  });
});
