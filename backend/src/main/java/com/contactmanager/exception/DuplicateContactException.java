package com.contactmanager.exception;

import com.contactmanager.dto.ContactResponse;

import java.util.List;

public class DuplicateContactException extends RuntimeException {

    private final List<ContactResponse> existingContacts;
    private final List<String> conflicts;

    public DuplicateContactException(String message, List<ContactResponse> existingContacts, List<String> conflicts) {
        super(message);
        this.existingContacts = existingContacts;
        this.conflicts = conflicts;
    }

    public List<ContactResponse> getExistingContacts() {
        return existingContacts;
    }

    public List<String> getConflicts() {
        return conflicts;
    }
}
