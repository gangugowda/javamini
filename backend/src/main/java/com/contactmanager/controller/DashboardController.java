package com.contactmanager.controller;

import com.contactmanager.dto.ApiResponse;
import com.contactmanager.dto.CategorySummary;
import com.contactmanager.dto.DashboardStatsResponse;
import com.contactmanager.service.ContactService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final ContactService contactService;

    public DashboardController(ContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping("/dashboard/stats")
    public ApiResponse<DashboardStatsResponse> getDashboardStats() {
        return ApiResponse.success("Dashboard statistics loaded successfully.",
                contactService.getDashboardStats());
    }

    @GetMapping("/categories")
    public ApiResponse<List<CategorySummary>> getCategories() {
        return ApiResponse.success("Categories loaded successfully.",
                contactService.getCategorySummaries());
    }
}
