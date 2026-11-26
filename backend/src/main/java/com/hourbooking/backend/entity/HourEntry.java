package com.hourbooking.backend.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "hour_entry")
public class HourEntry {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "project_id", nullable = false)
	private Project project;

	@Column(name = "work_date", nullable = false)
	private LocalDate workDate;

	@Column(name = "duration_minutes", nullable = false)
	private Integer durationMinutes;

	protected HourEntry() {
	}

	public HourEntry(Project project, LocalDate workDate, Integer durationMinutes) {
		this.project = project;
		this.workDate = workDate;
		this.durationMinutes = durationMinutes;
	}

	public Long getId() {
		return id;
	}

	public Project getProject() {
		return project;
	}

	public LocalDate getWorkDate() {
		return workDate;
	}

	public Integer getDurationMinutes() {
		return durationMinutes;
	}
}
