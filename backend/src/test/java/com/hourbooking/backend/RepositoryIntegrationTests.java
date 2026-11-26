package com.hourbooking.backend;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import com.hourbooking.backend.entity.HourEntry;
import com.hourbooking.backend.entity.Project;
import com.hourbooking.backend.repository.HourEntryRepository;
import com.hourbooking.backend.repository.ProjectRepository;

import static org.assertj.core.api.Assertions.assertThat;

@ActiveProfiles("test")
@SpringBootTest
@Transactional
class RepositoryIntegrationTests {

	@Autowired
	private ProjectRepository projectRepository;

	@Autowired
	private HourEntryRepository hourEntryRepository;

	@Test
	void retrievesPredefinedProjects() {
		assertThat(projectRepository.findAll())
				.extracting(Project::getName)
				.contains("Project A", "Project B", "Internal");
	}

	@Test
	void retrievesProjectsInAscendingNameOrder() {
		assertThat(projectRepository.findAllByOrderByNameAsc())
				.extracting(Project::getName)
				.containsExactly("Internal", "Project A", "Project B");
	}

	@Test
	void persistsAndRetrievesHourEntryWithGeneratedIdAndProject() {
		Project project = projectRepository.findAll().get(0);
		LocalDate workDate = LocalDate.of(2026, 1, 5);
		HourEntry savedEntry = hourEntryRepository.saveAndFlush(new HourEntry(project, workDate, 60));

		assertThat(savedEntry.getId()).isNotNull();

		HourEntry retrievedEntry = hourEntryRepository.findById(savedEntry.getId()).orElseThrow();
		assertThat(retrievedEntry.getProject().getId()).isEqualTo(project.getId());
		assertThat(retrievedEntry.getWorkDate()).isEqualTo(workDate);
		assertThat(retrievedEntry.getDurationMinutes()).isEqualTo(60);
	}

	@Test
	void supportsMultipleEntriesForSameProjectAndDate() {
		Project project = projectRepository.findAll().get(0);
		LocalDate workDate = LocalDate.of(2026, 1, 5);
		hourEntryRepository.saveAll(List.of(
				new HourEntry(project, workDate, 30),
				new HourEntry(project, workDate, 45)));
		hourEntryRepository.flush();

		assertThat(hourEntryRepository.findByWorkDateBetween(workDate, workDate))
				.extracting(HourEntry::getDurationMinutes)
				.containsExactlyInAnyOrder(30, 45);
	}

	@Test
	void findsEntriesWithinInclusiveDateRangeAndExcludesEntriesOutsideIt() {
		Project project = projectRepository.findAll().get(0);
		LocalDate startDate = LocalDate.of(2026, 1, 5);
		LocalDate endDate = LocalDate.of(2026, 1, 7);
		hourEntryRepository.saveAll(List.of(
				new HourEntry(project, startDate.minusDays(1), 15),
				new HourEntry(project, startDate, 30),
				new HourEntry(project, startDate.plusDays(1), 45),
				new HourEntry(project, endDate, 60),
				new HourEntry(project, endDate.plusDays(1), 75)));
		hourEntryRepository.flush();

		assertThat(hourEntryRepository.findByWorkDateBetween(startDate, endDate))
				.extracting(HourEntry::getDurationMinutes)
				.containsExactlyInAnyOrder(30, 45, 60);
	}

	@Test
	void returnsNoEntriesWhenDateRangeContainsNoEntries() {
		Project project = projectRepository.findAll().get(0);
		hourEntryRepository.save(new HourEntry(project, LocalDate.of(2026, 1, 5), 30));

		assertThat(hourEntryRepository.findByWorkDateBetween(
				LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 7))).isEmpty();
	}
}
