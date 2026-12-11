package com.contactmanager.dto;

import com.contactmanager.model.ContactCategory;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

/**
 * Payload for a partial update. Null or blank fields are intentionally left
 * unchanged by the service layer, which satisfies the "preserve unchanged
 * fields" requirement.
 */
public record UpdateContactRequest(
        @Size(max = 100, message = "Full name must not exceed 100 characters")
        String name,

        @Size(max = 10, message = "Mobile number must contain exactly 10 digits")
        String mobileNumber,

        @Email(message = "Enter a valid email address")
        @Size(max = 150, message = "Email address must not exceed 150 characters")
        String email,

        ContactCategory category
) {
}
