package com.contactmanager.dto;

import java.util.List;

public record DuplicateCheckResponse(
        boolean duplicate,
        List<String> conflicts,
        List<ContactResponse> existingContacts
) {
    public static DuplicateCheckResponse clear() {
        return new DuplicateCheckResponse(false, List.of(), List.of());
    }
}
