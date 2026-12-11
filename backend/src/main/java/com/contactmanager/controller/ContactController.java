package com.contactmanager.controller;

import com.contactmanager.dto.ApiResponse;
import com.contactmanager.dto.ContactRequest;
import com.contactmanager.dto.ContactResponse;
import com.contactmanager.dto.DuplicateCheckResponse;
import com.contactmanager.dto.ImportResult;
import com.contactmanager.dto.PageResponse;
import com.contactmanager.dto.UpdateContactRequest;
import com.contactmanager.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/contacts")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping
    public ApiResponse<PageResponse<ContactResponse>> getContacts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        PageResponse<ContactResponse> contacts =
                contactService.getContacts(q, category, page, size, sortBy, sortDir);
        return ApiResponse.success("Contacts loaded successfully.", contacts);
    }

    @GetMapping("/search")
    public ApiResponse<PageResponse<ContactResponse>> searchContacts(
            @RequestParam(name = "q", required = false, defaultValue = "") String query,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir
    ) {
        PageResponse<ContactResponse> contacts =
                contactService.getContacts(query, category, page, size, sortBy, sortDir);
        String message = contacts.totalElements() == 0
                ? "No contacts matched your search."
                : "Search completed successfully.";
        return ApiResponse.success(message, contacts);
    }

    @GetMapping("/check-duplicate")
    public ApiResponse<DuplicateCheckResponse> checkDuplicate(
            @RequestParam(required = false) String mobileNumber,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) Long excludeId
    ) {
        DuplicateCheckResponse result = contactService.checkDuplicate(mobileNumber, email, excludeId);
        String message = result.duplicate()
                ? "A matching contact already exists."
                : "No duplicate contact found.";
        return ApiResponse.success(message, result);
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportAllContacts() {
        byte[] file = contactService.exportAllVCards();
        return vCardResponse(file, contactService.buildExportFilename());
    }

    @GetMapping("/{id}/export")
    public ResponseEntity<byte[]> exportContact(@PathVariable Long id) {
        byte[] file = contactService.exportOneVCard(id);
        return vCardResponse(file, "contact-" + id + ".vcf");
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ImportResult> importContacts(@RequestParam("file") MultipartFile file) {
        ImportResult result = contactService.importVCards(file);
        String message = result.imported() == 0
                ? "No contacts were imported."
                : result.imported() + " contact" + (result.imported() == 1 ? "" : "s") + " imported successfully.";
        return ApiResponse.success(message, result);
    }

    @GetMapping("/{id}")
    public ApiResponse<ContactResponse> getContact(@PathVariable Long id) {
        return ApiResponse.success("Contact loaded successfully.", contactService.getById(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ContactResponse>> createContact(
            @Valid @RequestBody ContactRequest request
    ) {
        ContactResponse created = contactService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Contact added successfully.", created));
    }

    @PutMapping("/{id}")
    public ApiResponse<ContactResponse> updateContact(
            @PathVariable Long id,
            @Valid @RequestBody UpdateContactRequest request
    ) {
        ContactResponse updated = contactService.update(id, request);
        return ApiResponse.success("Contact updated successfully.", updated);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteContact(@PathVariable Long id) {
        contactService.delete(id);
        return ApiResponse.success("Contact deleted successfully.");
    }

    private ResponseEntity<byte[]> vCardResponse(byte[] file, String filename) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("text/vcard; charset=UTF-8"));
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        headers.setCacheControl("no-cache, no-store, must-revalidate");
        headers.setContentLength(file.length);
        return new ResponseEntity<>(file, headers, HttpStatus.OK);
    }
}
