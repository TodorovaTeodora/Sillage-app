package com.sillage.fragrance.collection;

import jakarta.validation.constraints.NotNull;

record CollectionStatusRequest(@NotNull CollectionStatus status) {
}
