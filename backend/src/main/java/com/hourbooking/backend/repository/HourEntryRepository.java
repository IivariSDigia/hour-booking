package com.hourbooking.backend.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hourbooking.backend.entity.HourEntry;

public interface HourEntryRepository extends JpaRepository<HourEntry, Long> {

	List<HourEntry> findByWorkDateBetween(LocalDate startDate, LocalDate endDate);

	List<HourEntry> findByWorkDateBetweenOrderByWorkDateAscIdAsc(LocalDate startDate, LocalDate endDate);
}
