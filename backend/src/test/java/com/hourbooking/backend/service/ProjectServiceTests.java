package com.hourbooking.backend.service;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hourbooking.backend.dto.ProjectResponse;
import com.hourbooking.backend.entity.Project;
import com.hourbooking.backend.repository.ProjectRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTests {

	@Mock
	private ProjectRepository projectRepository;

	@InjectMocks
	private ProjectService projectService;

	@Test
	void retrievesProjectsAndConvertsThemToResponseDtos() {
		Project internalProject = project(3L, "Internal");
		Project projectA = project(1L, "Project A");
		Project projectB = project(2L, "Project B");
		when(projectRepository.findAllByOrderByNameAsc())
				.thenReturn(List.of(internalProject, projectA, projectB));

		List<ProjectResponse> projects = projectService.getAllProjects();

		assertThat(projects).containsExactly(
				new ProjectResponse(3L, "Internal"),
				new ProjectResponse(1L, "Project A"),
				new ProjectResponse(2L, "Project B"));
		verify(projectRepository).findAllByOrderByNameAsc();
	}

	@Test
	void returnsAnEmptyListWhenNoProjectsExist() {
		when(projectRepository.findAllByOrderByNameAsc()).thenReturn(List.of());

		assertThat(projectService.getAllProjects()).isEmpty();
		verify(projectRepository).findAllByOrderByNameAsc();
	}

	private Project project(Long id, String name) {
		Project project = org.mockito.Mockito.mock(Project.class);
		when(project.getId()).thenReturn(id);
		when(project.getName()).thenReturn(name);
		return project;
	}
}
