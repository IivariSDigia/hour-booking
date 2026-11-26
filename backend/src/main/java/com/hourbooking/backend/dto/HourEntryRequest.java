package com.hourbooking.backend.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record HourEntryRequest(
		@NotNull(message = "Project is required")
		@Positive(message = "Project ID must be positive")
		Long projectId,
		@NotNull(message = "Work date is required")
		LocalDate workDate,
		@NotNull(message = "Duration is required")
		@Min(value = 1, message = "Duration must be at least 1 minute")
		@Max(value = 1440, message = "Duration must not exceed 1440 minutes")
		Integer durationMinutes) {
}
