package com.hourbooking.backend;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.hourbooking.backend.entity.HourEntry;
import com.hourbooking.backend.entity.Project;
import com.hourbooking.backend.repository.HourEntryRepository;
import com.hourbooking.backend.repository.ProjectRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ActiveProfiles("test")
@AutoConfigureMockMvc
@SpringBootTest
@Transactional
class HourEntryApiIntegrationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ProjectRepository projectRepository;

	@Autowired
	private HourEntryRepository hourEntryRepository;

	@Test
	void registersEntryAndRetrievesItThroughTheDateRangeEndpoint() throws Exception {
		Project project = existingProject();
		String response = register(project.getId(), "2026-01-05", 120)
				.andExpect(status().isCreated())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.projectId").value(project.getId()))
				.andExpect(jsonPath("$.workDate").value("2026-01-05"))
				.andExpect(jsonPath("$.durationMinutes").value(120))
				.andReturn().getResponse().getContentAsString();

		assertThat(hourEntryRepository.count()).isEqualTo(1);

		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "2026-01-05")
						.param("endDate", "2026-01-05"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(content().json("[" + response + "]"));
	}

	@Test
	void reportsFieldLevelErrorsForMissingRequiredFields() throws Exception {
		mockMvc.perform(post("/api/hour-entries")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Request validation failed."))
				.andExpect(jsonPath("$.errors.projectId").exists())
				.andExpect(jsonPath("$.errors.workDate").exists())
				.andExpect(jsonPath("$.errors.durationMinutes").exists());
	}

	@Test
	void rejectsNonPositiveProjectIdentifiers() throws Exception {
		for (long projectId : new long[] { 0, -1 }) {
			register(projectId, "2026-01-05", 60)
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.errors.projectId").exists());
		}
		assertThat(hourEntryRepository.count()).isZero();
	}

	@Test
	void rejectsDurationsOutsideTheAllowedRange() throws Exception {
		Project project = existingProject();
		for (int duration : new int[] { 0, -1, 1441 }) {
			register(project.getId(), "2026-01-05", duration)
					.andExpect(status().isBadRequest())
					.andExpect(jsonPath("$.detail").exists());
		}
		assertThat(hourEntryRepository.count()).isZero();
	}

	@Test
	void acceptsDurationBoundaries() throws Exception {
		Project project = existingProject();
		register(project.getId(), "2026-01-05", 1).andExpect(status().isCreated());
		register(project.getId(), "2026-01-06", 1440).andExpect(status().isCreated());

		assertThat(hourEntryRepository.count()).isEqualTo(2);
	}

	@Test
	void returnsNotFoundForUnknownProject() throws Exception {
		register(Long.MAX_VALUE, "2026-01-05", 60)
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.detail").value("Project with ID " + Long.MAX_VALUE + " was not found."));
	}

	@Test
	void rejectsMalformedJsonAndInvalidDateFormats() throws Exception {
		mockMvc.perform(post("/api/hour-entries")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Request body contains malformed or invalid JSON."));

		mockMvc.perform(post("/api/hour-entries")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"projectId":1,"workDate":"not-a-date","durationMinutes":60}
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Request body contains malformed or invalid JSON."));

		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "not-a-date")
						.param("endDate", "2026-01-05"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Invalid value for parameter 'startDate'."));
	}

	@Test
	void rejectsMissingQueryParametersAndReversedDateRanges() throws Exception {
		mockMvc.perform(get("/api/hour-entries").param("endDate", "2026-01-05"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Required parameter 'startDate' is missing."));

		mockMvc.perform(get("/api/hour-entries").param("startDate", "2026-01-05"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Required parameter 'endDate' is missing."));

		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "2026-01-06")
						.param("endDate", "2026-01-05"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("startDate must be on or before endDate."));
	}

	@Test
	void includesBothDateBoundariesAndExcludesEntriesOutsideTheRange() throws Exception {
		Project project = existingProject();
		register(project.getId(), "2026-01-04", 15).andExpect(status().isCreated());
		register(project.getId(), "2026-01-05", 30).andExpect(status().isCreated());
		register(project.getId(), "2026-01-07", 60).andExpect(status().isCreated());
		register(project.getId(), "2026-01-08", 75).andExpect(status().isCreated());

		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "2026-01-05")
						.param("endDate", "2026-01-07"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].workDate").value("2026-01-05"))
				.andExpect(jsonPath("$[1].workDate").value("2026-01-07"));
	}

	@Test
	void allowsEqualDateRangesAndMultipleEntriesForSameProjectAndDate() throws Exception {
		Project project = existingProject();
		register(project.getId(), "2026-01-05", 30).andExpect(status().isCreated());
		register(project.getId(), "2026-01-05", 45).andExpect(status().isCreated());

		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "2026-01-05")
						.param("endDate", "2026-01-05"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].durationMinutes").value(30))
				.andExpect(jsonPath("$[1].durationMinutes").value(45));
	}

	@Test
	void returnsEmptyArrayWhenNoEntriesMatch() throws Exception {
		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "2026-01-05")
						.param("endDate", "2026-01-05"))
				.andExpect(status().isOk())
				.andExpect(content().json("[]"));
	}

	@Test
	void deletesOnlyTheSpecifiedEntryAndPreservesRelatedEntriesAndProject() throws Exception {
		Project project = existingProject();
		LocalDate workDate = LocalDate.of(2026, 1, 5);
		HourEntry firstEntry = hourEntryRepository.saveAndFlush(new HourEntry(project, workDate, 60));
		HourEntry secondEntry = hourEntryRepository.saveAndFlush(new HourEntry(project, workDate, 60));
		Long firstEntryId = firstEntry.getId();
		Long secondEntryId = secondEntry.getId();

		mockMvc.perform(delete("/api/hour-entries/{id}", firstEntryId))
				.andExpect(status().isNoContent())
				.andExpect(content().string(""));

		assertThat(hourEntryRepository.findById(firstEntryId)).isEmpty();
		assertThat(hourEntryRepository.findById(secondEntryId)).isPresent();
		assertThat(projectRepository.findById(project.getId())).isPresent();

		mockMvc.perform(get("/api/hour-entries")
						.param("startDate", "2026-01-05")
						.param("endDate", "2026-01-05"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value(secondEntryId))
				.andExpect(jsonPath("$[0].durationMinutes").value(60));
	}

	@Test
	void returnsNotFoundWhenDeletingAnUnknownOrAlreadyDeletedEntry() throws Exception {
		Project project = existingProject();
		HourEntry entry = hourEntryRepository.saveAndFlush(
				new HourEntry(project, LocalDate.of(2026, 1, 5), 60));
		Long id = entry.getId();

		mockMvc.perform(delete("/api/hour-entries/{id}", id))
				.andExpect(status().isNoContent())
				.andExpect(content().string(""));

		mockMvc.perform(delete("/api/hour-entries/{id}", id))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.detail").value("Hour entry with ID " + id + " was not found."));
	}

	@Test
	void rejectsInvalidHourEntryIdentifiers() throws Exception {
		mockMvc.perform(delete("/api/hour-entries/not-a-number"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Invalid value for parameter 'id'."));

		mockMvc.perform(delete("/api/hour-entries/0"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("Request validation failed."));
	}

	private org.springframework.test.web.servlet.ResultActions register(
			Long projectId, String workDate, int durationMinutes) throws Exception {
		return mockMvc.perform(post("/api/hour-entries")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"projectId":%d,"workDate":"%s","durationMinutes":%d}
						""".formatted(projectId, workDate, durationMinutes)));
	}

	private Project existingProject() {
		return projectRepository.findAll().get(0);
	}
}
