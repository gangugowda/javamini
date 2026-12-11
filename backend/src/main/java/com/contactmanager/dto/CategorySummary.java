package com.contactmanager.dto;

import com.contactmanager.model.ContactCategory;

public record CategorySummary(
        ContactCategory category,
        String label,
        String description,
        long count
) {
}
