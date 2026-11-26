package com.hourbooking.backend;

import java.sql.ResultSet;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@ActiveProfiles("test")
@SpringBootTest
@Transactional
class DatabaseSchemaIntegrationTests {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Test
	void createsTablesWorkDateIndexAndInitialProjects() {
		assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM project", Integer.class)).isEqualTo(3);
		assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM hour_entry", Integer.class)).isZero();
		assertThat(jdbcTemplate.queryForList("SELECT name FROM project ORDER BY id", String.class))
				.containsExactly("Project A", "Project B", "Internal");
		assertThat(hasWorkDateIndex()).isTrue();
	}

	@Test
	void enforcesHourEntryPrimaryKey() {
		long projectId = projectId("Project A");
		insertHourEntry(9001L, projectId, LocalDate.of(2026, 1, 5), 60);

		assertThrows(DataIntegrityViolationException.class,
				() -> insertHourEntry(9001L, projectId, LocalDate.of(2026, 1, 6), 60));
	}

	@Test
	void enforcesProjectForeignKey() {
		assertThrows(DataIntegrityViolationException.class,
				() -> insertHourEntry(null, Long.MAX_VALUE, LocalDate.of(2026, 1, 5), 60));
	}

	@Test
	void enforcesProjectNameConstraints() {
		assertThrows(DataIntegrityViolationException.class,
				() -> jdbcTemplate.update("INSERT INTO project (name) VALUES (?)", (Object) null));
		assertThrows(DataIntegrityViolationException.class,
				() -> jdbcTemplate.update("INSERT INTO project (name) VALUES (?)", "Project A"));
	}

	@Test
	void enforcesRequiredHourEntryColumns() {
		long projectId = projectId("Project A");
		LocalDate workDate = LocalDate.of(2026, 1, 5);

		assertThrows(DataIntegrityViolationException.class,
				() -> jdbcTemplate.update(
						"INSERT INTO hour_entry (project_id, work_date, duration_minutes) VALUES (?, ?, ?)",
						null, workDate, 60));
		assertThrows(DataIntegrityViolationException.class,
				() -> jdbcTemplate.update(
						"INSERT INTO hour_entry (project_id, work_date, duration_minutes) VALUES (?, ?, ?)",
						projectId, null, 60));
		assertThrows(DataIntegrityViolationException.class,
				() -> jdbcTemplate.update(
						"INSERT INTO hour_entry (project_id, work_date, duration_minutes) VALUES (?, ?, ?)",
						projectId, workDate, null));
	}

	@Test
	void rejectsDurationsOutsideAllowedRange() {
		long projectId = projectId("Project A");

		assertThrows(DataIntegrityViolationException.class,
				() -> insertHourEntry(null, projectId, LocalDate.of(2026, 1, 5), 0));
		assertThrows(DataIntegrityViolationException.class,
				() -> insertHourEntry(null, projectId, LocalDate.of(2026, 1, 5), 1441));
	}

	@Test
	void acceptsDurationBoundariesAndMultipleEntriesForSameProjectAndDate() {
		long projectId = projectId("Project A");
		LocalDate workDate = LocalDate.of(2026, 1, 5);

		insertHourEntry(null, projectId, workDate, 1);
		insertHourEntry(null, projectId, workDate, 1440);

		assertThat(jdbcTemplate.queryForObject(
				"SELECT COUNT(*) FROM hour_entry WHERE project_id = ? AND work_date = ?",
				Integer.class, projectId, workDate)).isEqualTo(2);
	}

	private long projectId(String name) {
		return jdbcTemplate.queryForObject("SELECT id FROM project WHERE name = ?", Long.class, name);
	}

	private void insertHourEntry(Long id, long projectId, LocalDate workDate, int durationMinutes) {
		jdbcTemplate.update(
				"INSERT INTO hour_entry (id, project_id, work_date, duration_minutes) VALUES (?, ?, ?, ?)",
				id, projectId, workDate, durationMinutes);
	}

	private boolean hasWorkDateIndex() {
		Boolean found = jdbcTemplate.execute((ConnectionCallback<Boolean>) connection -> {
			try (ResultSet indexes = connection.getMetaData()
					.getIndexInfo(null, null, "HOUR_ENTRY", false, false)) {
				while (indexes.next()) {
					if ("WORK_DATE".equalsIgnoreCase(indexes.getString("COLUMN_NAME"))) {
						return true;
					}
				}
				return false;
			}
		});
		return Boolean.TRUE.equals(found);
	}
}
