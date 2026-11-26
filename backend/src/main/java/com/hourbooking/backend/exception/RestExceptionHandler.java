package com.hourbooking.backend.exception;

import java.util.Map;
import java.util.TreeMap;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import jakarta.validation.ConstraintViolationException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestControllerAdvice
public class RestExceptionHandler {

	private static final Logger LOGGER = LoggerFactory.getLogger(RestExceptionHandler.class);

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ProblemDetail handleValidationFailure(MethodArgumentNotValidException exception) {
		ProblemDetail problem = badRequest("Request validation failed.");
		Map<String, String> errors = new TreeMap<>();
		exception.getBindingResult().getFieldErrors().forEach(error ->
				errors.putIfAbsent(error.getField(), error.getDefaultMessage()));
		problem.setProperty("errors", errors);
		return problem;
	}

	@ExceptionHandler({
			MissingServletRequestParameterException.class,
			MethodArgumentTypeMismatchException.class,
			HttpMessageNotReadableException.class
	})
	public ProblemDetail handleInvalidRequest(Exception exception) {
		if (exception instanceof MissingServletRequestParameterException missingParameter) {
			return badRequest("Required parameter '" + missingParameter.getParameterName() + "' is missing.");
		}
		if (exception instanceof MethodArgumentTypeMismatchException typeMismatch) {
			return badRequest("Invalid value for parameter '" + typeMismatch.getName() + "'.");
		}
		return badRequest("Request body contains malformed or invalid JSON.");
	}

	@ExceptionHandler(ProjectNotFoundException.class)
	public ProblemDetail handleProjectNotFound(ProjectNotFoundException exception) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
	}

	@ExceptionHandler(HourEntryNotFoundException.class)
	public ProblemDetail handleHourEntryNotFound(HourEntryNotFoundException exception) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
	}

	@ExceptionHandler(InvalidDateRangeException.class)
	public ProblemDetail handleInvalidDateRange(InvalidDateRangeException exception) {
		return badRequest(exception.getMessage());
	}

	@ExceptionHandler(ConstraintViolationException.class)
	public ProblemDetail handleConstraintViolation(ConstraintViolationException exception) {
		ProblemDetail problem = badRequest("Request validation failed.");
		Map<String, String> errors = new TreeMap<>();
		exception.getConstraintViolations().forEach(violation -> {
			String property = violation.getPropertyPath().toString();
			errors.putIfAbsent(property, violation.getMessage());
		});
		problem.setProperty("errors", errors);
		return problem;
	}

	@ExceptionHandler(Exception.class)
	public ProblemDetail handleUnexpectedFailure(Exception exception) {
		LOGGER.error("Unexpected REST request failure", exception);
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(
				HttpStatus.INTERNAL_SERVER_ERROR,
				"An unexpected error occurred.");
		return problem;
	}

	private ProblemDetail badRequest(String detail) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
	}
}
