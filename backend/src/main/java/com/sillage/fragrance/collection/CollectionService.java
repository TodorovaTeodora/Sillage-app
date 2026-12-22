package com.sillage.fragrance.collection;

import com.sillage.fragrance.auth.AuthService;
import com.sillage.fragrance.auth.AuthenticationRequiredException;
import com.sillage.fragrance.auth.UserAccount;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
class CollectionService {

	private final CollectionItemRepository repository;
	private final AuthService authService;

	CollectionService(CollectionItemRepository repository, AuthService authService) {
		this.repository = repository;
		this.authService = authService;
	}

	@Transactional(readOnly = true)
	List<CollectionItem> findAll(long userId) {
		return repository.findAllByUser_IdOrderById(userId);
	}

	@Transactional
	void add(long userId, String fragranceId) {
		setStatus(userId, fragranceId, CollectionStatus.HAVE);
	}

	@Transactional
	void setStatus(long userId, String fragranceId, CollectionStatus status) {
		CollectionItem existing = repository.findByUser_IdAndFragranceId(userId, fragranceId)
				.orElse(null);
		if (existing != null) {
			existing.setStatus(status);
			return;
		}
		UserAccount account = authService.findById(userId)
				.orElseThrow(AuthenticationRequiredException::new);
		repository.saveAndFlush(new CollectionItem(account, fragranceId, status));
	}

	@Transactional
	void remove(long userId, String fragranceId) {
		repository.deleteByUser_IdAndFragranceId(userId, fragranceId);
	}
}
