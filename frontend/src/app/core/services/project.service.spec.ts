import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProjectService } from './project.service';

describe('ProjectService', () => {
  let service: ProjectService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ProjectService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(ProjectService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('gets and returns projects from the API', () => {
    const projects = [
      { id: 1, name: 'Project Alpha' },
      { id: 2, name: 'Project Beta' },
    ];
    let result: typeof projects | undefined;

    service.getProjects().subscribe((response) => (result = response));

    const request = httpTestingController.expectOne('/api/projects');
    expect(request.request.method).toBe('GET');
    request.flush(projects);

    expect(result).toEqual(projects);
  });

  it('returns an empty array when the API has no projects', () => {
    let result: unknown;

    service.getProjects().subscribe((response) => (result = response));

    httpTestingController.expectOne('/api/projects').flush([]);

    expect(result).toEqual([]);
  });

  it('propagates HTTP errors', () => {
    let receivedError: unknown;

    service.getProjects().subscribe({ error: (error: unknown) => (receivedError = error) });

    httpTestingController.expectOne('/api/projects').flush('Request failed', {
      status: 500,
      statusText: 'Server Error',
    });

    expect(receivedError).toMatchObject({ status: 500 });
  });
});
