package com.hourbooking.backend.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hourbooking.backend.dto.ProjectResponse;
import com.hourbooking.backend.service.ProjectService;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

	private final ProjectService projectService;

	public ProjectController(ProjectService projectService) {
		this.projectService = projectService;
	}

	@GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
	public List<ProjectResponse> getProjects() {
		return projectService.getAllProjects();
	}
}
