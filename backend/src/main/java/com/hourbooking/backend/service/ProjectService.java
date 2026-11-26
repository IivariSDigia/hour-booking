package com.hourbooking.backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hourbooking.backend.dto.ProjectResponse;
import com.hourbooking.backend.repository.ProjectRepository;

@Service
public class ProjectService {

	private final ProjectRepository projectRepository;

	public ProjectService(ProjectRepository projectRepository) {
		this.projectRepository = projectRepository;
	}

	@Transactional(readOnly = true)
	public List<ProjectResponse> getAllProjects() {
		return projectRepository.findAllByOrderByNameAsc().stream()
				.map(project -> new ProjectResponse(project.getId(), project.getName()))
				.toList();
	}
}
