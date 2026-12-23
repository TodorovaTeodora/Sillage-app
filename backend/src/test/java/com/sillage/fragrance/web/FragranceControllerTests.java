package com.sillage.fragrance.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FragranceControllerTests {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void returnsTheDemoCatalogAndFacets() throws Exception {
		mockMvc.perform(get("/api/fragrances"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(12))
				.andExpect(jsonPath("$[0].id").value("acqua-di-gio"))
				.andExpect(jsonPath("$[11].id").value("wood-sage-sea-salt"));

		mockMvc.perform(get("/api/fragrances/facets"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalCount").value(12))
				.andExpect(jsonPath("$.manufacturerCount").value(12))
				.andExpect(jsonPath("$.earliestYear").value(1925))
				.andExpect(jsonPath("$.latestYear").value(2019))
				.andExpect(jsonPath("$.manufacturers[0]").value("Chanel"))
				.andExpect(jsonPath("$.designers[0].name").value("Chanel"))
				.andExpect(jsonPath("$.designers[0].perfumeCount").value(1));
	}

	@Test
	void combinesManufacturerNoteAndYearFilters() throws Exception {
		mockMvc.perform(get("/api/fragrances")
						.param("manufacturer", "Dior")
						.param("note", "Bergamot")
						.param("fromYear", "2010")
						.param("toYear", "2020"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value("sauvage"));
	}

	@Test
	void returnsProblemDetailsForInvalidRangesAndUnknownFragrances() throws Exception {
		mockMvc.perform(get("/api/fragrances")
						.param("fromYear", "2020")
						.param("toYear", "2010"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value(
						"fromYear must be less than or equal to toYear"
				));

		mockMvc.perform(get("/api/fragrances/not-a-fragrance"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.detail").value(
						"Fragrance not found: not-a-fragrance"
				));
	}
}
