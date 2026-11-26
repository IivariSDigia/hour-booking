package com.hourbooking.backend.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hourbooking.backend.dto.HourEntryRequest;
import com.hourbooking.backend.dto.HourEntryResponse;
import com.hourbooking.backend.entity.HourEntry;
import com.hourbooking.backend.entity.Project;
import com.hourbooking.backend.exception.HourEntryNotFoundException;
import com.hourbooking.backend.exception.InvalidDateRangeException;
import com.hourbooking.backend.exception.ProjectNotFoundException;
import com.hourbooking.backend.repository.HourEntryRepository;
import com.hourbooking.backend.repository.ProjectRepository;

@Service
public class HourEntryService {

	private final HourEntryRepository hourEntryRepository;
	private final ProjectRepository projectRepository;

	public HourEntryService(HourEntryRepository hourEntryRepository, ProjectRepository projectRepository) {
		this.hourEntryRepository = hourEntryRepository;
		this.projectRepository = projectRepository;
	}

	@Transactional
	public HourEntryResponse registerHourEntry(HourEntryRequest request) {
		Project project = projectRepository.findById(request.projectId())
				.orElseThrow(() -> new ProjectNotFoundException(request.projectId()));
		HourEntry hourEntry = hourEntryRepository.save(
				new HourEntry(project, request.workDate(), request.durationMinutes()));
		return toResponse(hourEntry);
	}

	@Transactional(readOnly = true)
	public List<HourEntryResponse> getHourEntries(LocalDate startDate, LocalDate endDate) {
		if (startDate.isAfter(endDate)) {
			throw new InvalidDateRangeException();
		}
		return hourEntryRepository.findByWorkDateBetweenOrderByWorkDateAscIdAsc(startDate, endDate).stream()
				.map(HourEntryService::toResponse)
				.toList();
	}

	@Transactional
	public void deleteHourEntry(Long id) {
		HourEntry hourEntry = hourEntryRepository.findById(id)
				.orElseThrow(() -> new HourEntryNotFoundException(id));
		hourEntryRepository.delete(hourEntry);
	}

	private static HourEntryResponse toResponse(HourEntry hourEntry) {
		return new HourEntryResponse(
				hourEntry.getId(),
				hourEntry.getProject().getId(),
				hourEntry.getWorkDate(),
				hourEntry.getDurationMinutes());
	}
}
