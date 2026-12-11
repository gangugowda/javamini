package com.contactmanager.dto;

import com.contactmanager.model.ContactCategory;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Payload used when a new contact is created. Name is normalized and the email
 * address is lower-cased by the service layer.
 */
public record ContactRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Full name must contain between 2 and 100 characters")
        @Pattern(regexp = "^[\\p{L}\\p{M} .'\\-]{2,100}$",
                message = "Full name may contain letters, spaces, dots, apostrophes and hyphens only")
        String name,

        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[0-9]{10}$", message = "Mobile number must contain exactly 10 digits")
        String mobileNumber,

        @NotBlank(message = "Email address is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 150, message = "Email address must not exceed 150 characters")
        String email,

        @NotNull(message = "Please select a category")
        ContactCategory category
) {
}
