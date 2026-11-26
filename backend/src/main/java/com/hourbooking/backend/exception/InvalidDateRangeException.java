package com.hourbooking.backend.exception;

public class InvalidDateRangeException extends RuntimeException {

	public InvalidDateRangeException() {
		super("startDate must be on or before endDate.");
	}
}
