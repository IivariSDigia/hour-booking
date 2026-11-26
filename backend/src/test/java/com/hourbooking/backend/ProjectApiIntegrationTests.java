package com.hourbooking.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.hourbooking.backend.repository.ProjectRepository;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ActiveProfiles("test")
@AutoConfigureMockMvc
@SpringBootTest
@Transactional
class ProjectApiIntegrationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ProjectRepository projectRepository;

	@Test
	void returnsPredefinedProjectsInAscendingNameOrderAsResponseDtos() throws Exception {
		mockMvc.perform(get("/api/projects"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(content().json(
						"[{\"id\":3,\"name\":\"Internal\"},"
								+ "{\"id\":1,\"name\":\"Project A\"},"
								+ "{\"id\":2,\"name\":\"Project B\"}]",
						JsonCompareMode.STRICT));
	}

	@Test
	void returnsAnEmptyJsonArrayWhenNoProjectsExist() throws Exception {
		projectRepository.deleteAll();

		mockMvc.perform(get("/api/projects"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(content().json("[]", JsonCompareMode.STRICT));
	}
}
