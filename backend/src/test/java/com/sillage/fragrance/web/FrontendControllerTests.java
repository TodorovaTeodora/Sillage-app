package com.sillage.fragrance.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FrontendControllerTests {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void forwardsFrontendRoutesToTheReactApplication() throws Exception {
		mockMvc.perform(get("/fragrances/acqua-di-gio"))
				.andExpect(status().isOk())
				.andExpect(forwardedUrl("/index.html"));

		mockMvc.perform(get("/account"))
				.andExpect(status().isOk())
				.andExpect(forwardedUrl("/index.html"));
	}
}
