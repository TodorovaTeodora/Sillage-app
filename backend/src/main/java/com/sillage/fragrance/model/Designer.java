package com.sillage.fragrance.model;

import java.util.List;

public record Designer(
		String id,
		String name,
		String country,
		String type,
		Integer founded,
		int perfumeCount,
		List<String> knownFor
) {
}
