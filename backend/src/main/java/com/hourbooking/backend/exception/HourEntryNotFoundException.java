package com.hourbooking.backend.exception;

public class HourEntryNotFoundException extends RuntimeException {

	public HourEntryNotFoundException(Long hourEntryId) {
		super("Hour entry with ID " + hourEntryId + " was not found.");
	}
}
