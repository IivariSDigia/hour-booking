package com.hourbooking.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hourbooking.backend.entity.Project;

public interface ProjectRepository extends JpaRepository<Project, Long> {

	List<Project> findAllByOrderByNameAsc();
}
