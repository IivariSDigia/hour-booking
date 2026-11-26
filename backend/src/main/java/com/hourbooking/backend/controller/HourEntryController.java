package com.hourbooking.backend.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hourbooking.backend.dto.HourEntryRequest;
import com.hourbooking.backend.dto.HourEntryResponse;
import com.hourbooking.backend.service.HourEntryService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

@Validated
@RestController
@RequestMapping("/api/hour-entries")
public class HourEntryController {

	private final HourEntryService hourEntryService;

	public HourEntryController(HourEntryService hourEntryService) {
		this.hourEntryService = hourEntryService;
	}

	@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
	@ResponseStatus(HttpStatus.CREATED)
	public HourEntryResponse registerHourEntry(@Valid @RequestBody HourEntryRequest request) {
		return hourEntryService.registerHourEntry(request);
	}

	@GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
	public List<HourEntryResponse> getHourEntries(
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
			@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
		return hourEntryService.getHourEntries(startDate, endDate);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteHourEntry(@PathVariable @Positive(message = "Hour entry ID must be positive") Long id) {
		hourEntryService.deleteHourEntry(id);
	}
}
