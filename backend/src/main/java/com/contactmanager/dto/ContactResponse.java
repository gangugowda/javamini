package com.contactmanager.dto;

import com.contactmanager.model.Contact;
import com.contactmanager.model.ContactCategory;

import java.time.Instant;

public record ContactResponse(
        Long id,
        String name,
        String mobileNumber,
        String email,
        ContactCategory category,
        String categoryLabel,
        Instant createdAt,
        Instant updatedAt
) {
    public static ContactResponse from(Contact contact) {
        return new ContactResponse(
                contact.getId(),
                contact.getName(),
                contact.getMobileNumber(),
                contact.getEmail(),
                contact.getCategory(),
                contact.getCategory().getLabel(),
                contact.getCreatedAt(),
                contact.getUpdatedAt()
        );
    }
}
