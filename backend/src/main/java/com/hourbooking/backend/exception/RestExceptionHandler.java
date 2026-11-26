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

@RestControllerAdvice
public class RestExceptionHandler {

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

	private ProblemDetail badRequest(String detail) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
	}
}
