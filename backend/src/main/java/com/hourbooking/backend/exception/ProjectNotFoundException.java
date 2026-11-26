package com.hourbooking.backend.exception;

public class ProjectNotFoundException extends RuntimeException {

	public ProjectNotFoundException(Long projectId) {
		super("Project with ID " + projectId + " was not found.");
	}
}
