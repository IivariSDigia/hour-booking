package com.hourbooking.backend.dto;

import java.time.LocalDate;

public record HourEntryResponse(Long id, Long projectId, LocalDate workDate, Integer durationMinutes) {
}
