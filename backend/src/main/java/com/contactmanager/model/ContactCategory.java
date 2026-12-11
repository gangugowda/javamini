package com.contactmanager.model;

import java.util.Arrays;

public enum ContactCategory {
    FAMILY("Family", "Parents, siblings, relatives and close family members."),
    FRIENDS("Friends", "Your trusted circle of friends and acquaintances."),
    COLLEGE("College", "Classmates, project partners and campus connections."),
    FACULTY("Faculty", "Professors, mentors and academic guides."),
    WORKPLACE("Workplace", "Colleagues, managers and professional contacts."),
    OTHERS("Others", "Everything else that deserves a place in your address book.");

    private final String label;
    private final String description;

    ContactCategory(String label, String description) {
        this.label = label;
        this.description = description;
    }

    public String getLabel() {
        return label;
    }

    public String getDescription() {
        return description;
    }

    public static ContactCategory fromValue(String value) {
        if (value == null || value.isBlank()) {
            return OTHERS;
        }
        String normalized = value.trim().toUpperCase().replace(' ', '_').replace('-', '_');
        return Arrays.stream(values())
                .filter(category -> category.name().equals(normalized)
                        || category.label.equalsIgnoreCase(value.trim()))
                .findFirst()
                .orElse(OTHERS);
    }
}
