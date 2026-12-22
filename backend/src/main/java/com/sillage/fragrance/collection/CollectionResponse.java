package com.sillage.fragrance.collection;

import java.util.List;

record CollectionResponse(
		List<String> fragranceIds,
		List<CollectionEntryResponse> items
) {

	CollectionResponse(List<CollectionItem> items) {
		this(
				items.stream().map(CollectionItem::getFragranceId).toList(),
				items.stream()
						.map(item -> new CollectionEntryResponse(
								item.getFragranceId(),
								item.getStatus()
						))
						.toList()
		);
	}
}
