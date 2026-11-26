package com.hourbooking.backend.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hourbooking.backend.dto.HourEntryRequest;
import com.hourbooking.backend.dto.HourEntryResponse;
import com.hourbooking.backend.entity.HourEntry;
import com.hourbooking.backend.entity.Project;
import com.hourbooking.backend.exception.HourEntryNotFoundException;
import com.hourbooking.backend.exception.InvalidDateRangeException;
import com.hourbooking.backend.exception.ProjectNotFoundException;
import com.hourbooking.backend.repository.HourEntryRepository;
import com.hourbooking.backend.repository.ProjectRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HourEntryServiceTests {

	@Mock
	private HourEntryRepository hourEntryRepository;

	@Mock
	private ProjectRepository projectRepository;

	@InjectMocks
	private HourEntryService hourEntryService;

	@Test
	void registersHourEntryAndMapsPersistedEntityToResponse() {
		Long projectId = 12L;
		LocalDate workDate = LocalDate.of(2026, 1, 5);
		Project project = project(projectId);
		HourEntry persistedEntry = entry(41L, project, workDate, 90);
		when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
		when(hourEntryRepository.save(any(HourEntry.class))).thenReturn(persistedEntry);

		HourEntryResponse response = hourEntryService.registerHourEntry(
				new HourEntryRequest(projectId, workDate, 90));

		ArgumentCaptor<HourEntry> entryCaptor = ArgumentCaptor.forClass(HourEntry.class);
		verify(hourEntryRepository).save(entryCaptor.capture());
		assertThat(entryCaptor.getValue().getProject()).isSameAs(project);
		assertThat(entryCaptor.getValue().getWorkDate()).isEqualTo(workDate);
		assertThat(entryCaptor.getValue().getDurationMinutes()).isEqualTo(90);
		assertThat(response).isEqualTo(new HourEntryResponse(41L, projectId, workDate, 90));
	}

	@Test
	void rejectsRegistrationForUnknownProject() {
		when(projectRepository.findById(99L)).thenReturn(Optional.empty());

		assertThrows(ProjectNotFoundException.class, () -> hourEntryService.registerHourEntry(
				new HourEntryRequest(99L, LocalDate.of(2026, 1, 5), 60)));

		verify(hourEntryRepository, never()).save(any(HourEntry.class));
	}

	@Test
	void retrievesEntriesWithinInclusiveRangeInRepositoryOrder() {
		LocalDate startDate = LocalDate.of(2026, 1, 5);
		LocalDate endDate = LocalDate.of(2026, 1, 7);
		Project project = project(3L);
		List<HourEntry> entries = List.of(
				entry(5L, project, startDate, 30),
				entry(7L, project, endDate, 60));
		when(hourEntryRepository.findByWorkDateBetweenOrderByWorkDateAscIdAsc(startDate, endDate))
				.thenReturn(entries);

		assertThat(hourEntryService.getHourEntries(startDate, endDate)).containsExactly(
				new HourEntryResponse(5L, 3L, startDate, 30),
				new HourEntryResponse(7L, 3L, endDate, 60));
		verify(hourEntryRepository).findByWorkDateBetweenOrderByWorkDateAscIdAsc(startDate, endDate);
	}

	@Test
	void rejectsReversedDateRangeBeforeQueryingRepository() {
		LocalDate startDate = LocalDate.of(2026, 1, 7);
		LocalDate endDate = LocalDate.of(2026, 1, 5);

		assertThrows(InvalidDateRangeException.class,
				() -> hourEntryService.getHourEntries(startDate, endDate));

		verify(hourEntryRepository, never())
				.findByWorkDateBetweenOrderByWorkDateAscIdAsc(any(), any());
	}

	@Test
	void returnsEmptyListWhenNoEntriesExist() {
		LocalDate date = LocalDate.of(2026, 1, 5);
		when(hourEntryRepository.findByWorkDateBetweenOrderByWorkDateAscIdAsc(date, date))
				.thenReturn(List.of());

		assertThat(hourEntryService.getHourEntries(date, date)).isEmpty();
	}

	@Test
	void deletesOnlyTheRequestedHourEntry() {
		HourEntry entry = org.mockito.Mockito.mock(HourEntry.class);
		when(hourEntryRepository.findById(41L)).thenReturn(Optional.of(entry));

		hourEntryService.deleteHourEntry(41L);

		verify(hourEntryRepository).delete(entry);
		verify(projectRepository, never()).delete(any());
	}

	@Test
	void rejectsDeletionWhenHourEntryDoesNotExist() {
		when(hourEntryRepository.findById(41L)).thenReturn(Optional.empty());

		assertThrows(HourEntryNotFoundException.class, () -> hourEntryService.deleteHourEntry(41L));

		verify(hourEntryRepository, never()).delete(any(HourEntry.class));
		verifyNoInteractions(projectRepository);
	}

	private Project project(Long id) {
		Project project = org.mockito.Mockito.mock(Project.class);
		when(project.getId()).thenReturn(id);
		return project;
	}

	private HourEntry entry(Long id, Project project, LocalDate workDate, Integer durationMinutes) {
		HourEntry entry = org.mockito.Mockito.mock(HourEntry.class);
		when(entry.getId()).thenReturn(id);
		when(entry.getProject()).thenReturn(project);
		when(entry.getWorkDate()).thenReturn(workDate);
		when(entry.getDurationMinutes()).thenReturn(durationMinutes);
		return entry;
	}
}
