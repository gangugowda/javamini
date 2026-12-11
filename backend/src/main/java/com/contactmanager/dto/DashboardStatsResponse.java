package com.contactmanager.dto;

import java.util.List;
import java.util.Map;

public record DashboardStatsResponse(
        long totalContacts,
        Map<String, Long> categoryCounts,
        List<ContactResponse> recentlyAdded,
        List<ContactResponse> recentlyUpdated
) {
}
