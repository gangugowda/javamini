package com.contactmanager.controller;

import com.contactmanager.dto.ApiResponse;
import com.contactmanager.repository.ContactRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final ContactRepository contactRepository;

    public HealthController(ContactRepository contactRepository) {
        this.contactRepository = contactRepository;
    }

    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> health() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("status", "UP");
        status.put("application", "Contact Management System");
        status.put("databaseReachable", true);
        status.put("totalContacts", contactRepository.count());
        status.put("serverTime", Instant.now());
        return ApiResponse.success("Backend and database are reachable.", status);
    }
}
