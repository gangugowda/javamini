package com.contactmanager.dto;

import java.util.List;

public record ImportResult(
        int totalEntries,
        int imported,
        int skippedDuplicates,
        int skippedInvalid,
        List<String> errors,
        List<ContactResponse> contacts
) {
}
