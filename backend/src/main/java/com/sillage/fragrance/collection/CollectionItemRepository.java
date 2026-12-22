package com.sillage.fragrance.collection;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

interface CollectionItemRepository extends JpaRepository<CollectionItem, Long> {

	List<CollectionItem> findAllByUser_IdOrderById(Long userId);

	Optional<CollectionItem> findByUser_IdAndFragranceId(Long userId, String fragranceId);

	void deleteByUser_IdAndFragranceId(Long userId, String fragranceId);
}
