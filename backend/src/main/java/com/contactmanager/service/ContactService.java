package com.contactmanager.service;

import com.contactmanager.dto.CategorySummary;
import com.contactmanager.dto.ContactRequest;
import com.contactmanager.dto.ContactResponse;
import com.contactmanager.dto.DashboardStatsResponse;
import com.contactmanager.dto.DuplicateCheckResponse;
import com.contactmanager.dto.ImportResult;
import com.contactmanager.dto.PageResponse;
import com.contactmanager.dto.UpdateContactRequest;
import com.contactmanager.exception.BadRequestException;
import com.contactmanager.exception.DuplicateContactException;
import com.contactmanager.exception.ResourceNotFoundException;
import com.contactmanager.model.Contact;
import com.contactmanager.model.ContactCategory;
import com.contactmanager.repository.ContactRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class ContactService {

    private static final Logger log = LoggerFactory.getLogger(ContactService.class);

    private static final Pattern MOBILE_PATTERN = Pattern.compile("^[0-9]{10}$");
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern NAME_PATTERN = Pattern.compile("^[\\p{L}\\p{M} .'\\-]{2,100}$");
    private static final Pattern VCARD_BLOCK_PATTERN =
            Pattern.compile("(?is)BEGIN:VCARD(.*?)END:VCARD");

    private static final Set<String> SORTABLE_FIELDS = Set.of(
            "id", "name", "mobileNumber", "email", "category", "createdAt", "updatedAt"
    );

    private static final long MAX_IMPORT_BYTES = 2L * 1024 * 1024;

    private final ContactRepository contactRepository;

    public ContactService(ContactRepository contactRepository) {
        this.contactRepository = contactRepository;
    }

    /* ------------------------------------------------------------------ */
    /* Queries                                                            */
    /* ------------------------------------------------------------------ */

    public PageResponse<ContactResponse> getContacts(String query,
                                                     String category,
                                                     int page,
                                                     int size,
                                                     String sortBy,
                                                     String sortDir) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        String safeSortBy = SORTABLE_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(direction, safeSortBy));

        String searchTerm = query == null ? null : query.trim();
        ContactCategory categoryFilter = parseCategoryFilter(category);

        Page<Contact> contacts = contactRepository.search(searchTerm, categoryFilter, pageable);
        Page<ContactResponse> mapped = contacts.map(ContactResponse::from);
        return PageResponse.from(mapped, safeSortBy, direction.name().toLowerCase(Locale.ROOT));
    }

    public ContactResponse getById(Long id) {
        return ContactResponse.from(findContact(id));
    }

    public List<ContactResponse> getRecentlyAdded(int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 20);
        return contactRepository.findByOrderByCreatedAtDesc(PageRequest.of(0, safeLimit))
                .stream()
                .map(ContactResponse::from)
                .toList();
    }

    public List<ContactResponse> getRecentlyUpdated(int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 20);
        return contactRepository.findRecentlyUpdated(PageRequest.of(0, safeLimit))
                .stream()
                .map(ContactResponse::from)
                .toList();
    }

    public DashboardStatsResponse getDashboardStats() {
        Map<String, Long> counts = new LinkedHashMap<>();
        Arrays.stream(ContactCategory.values())
                .forEach(category -> counts.put(category.name(), contactRepository.countByCategory(category)));

        return new DashboardStatsResponse(
                contactRepository.count(),
                counts,
                getRecentlyAdded(5),
                getRecentlyUpdated(5)
        );
    }

    public List<CategorySummary> getCategorySummaries() {
        return Arrays.stream(ContactCategory.values())
                .map(category -> new CategorySummary(
                        category,
                        category.getLabel(),
                        category.getDescription(),
                        contactRepository.countByCategory(category)
                ))
                .toList();
    }

    /* ------------------------------------------------------------------ */
    /* Commands                                                           */
    /* ------------------------------------------------------------------ */

    @Transactional
    public ContactResponse create(ContactRequest request) {
        if (request == null) {
            throw new BadRequestException("Contact details are required.");
        }
        String name = normalizeName(request.name());
        String mobile = normalizeMobile(request.mobileNumber());
        String email = normalizeEmail(request.email());
        ContactCategory category = request.category() == null ? ContactCategory.OTHERS : request.category();
        return persistContact(name, mobile, email, category);
    }

    @Transactional
    public ContactResponse update(Long id, UpdateContactRequest request) {
        if (request == null) {
            throw new BadRequestException("Contact details are required.");
        }
        Contact contact = findContact(id);

        String newName = contact.getName();
        String newMobile = contact.getMobileNumber();
        String newEmail = contact.getEmail();
        ContactCategory newCategory = contact.getCategory();

        if (request.name() != null && !request.name().isBlank()) {
            newName = normalizeName(request.name());
        }
        if (request.mobileNumber() != null && !request.mobileNumber().isBlank()) {
            newMobile = normalizeMobile(request.mobileNumber());
        }
        if (request.email() != null && !request.email().isBlank()) {
            newEmail = normalizeEmail(request.email());
        }
        if (request.category() != null) {
            newCategory = request.category();
        }

        boolean changed = !newName.equals(contact.getName())
                || !newMobile.equals(contact.getMobileNumber())
                || !newEmail.equals(contact.getEmail())
                || newCategory != contact.getCategory();

        if (!changed) {
            return ContactResponse.from(contact);
        }

        assertNoDuplicates(newMobile, newEmail, contact.getId());

        contact.setName(newName);
        contact.setMobileNumber(newMobile);
        contact.setEmail(newEmail);
        contact.setCategory(newCategory);

        Contact saved = contactRepository.save(contact);
        return ContactResponse.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        Contact contact = findContact(id);
        contactRepository.delete(contact);
    }

    public DuplicateCheckResponse checkDuplicate(String mobileNumber, String email, Long excludeId) {
        String mobile = (mobileNumber == null || mobileNumber.isBlank()) ? null : normalizeMobile(mobileNumber);
        String normalizedEmail = (email == null || email.isBlank()) ? null : normalizeEmail(email);

        if (mobile == null && normalizedEmail == null) {
            return DuplicateCheckResponse.clear();
        }

        List<Contact> matches = contactRepository.findDuplicates(mobile, normalizedEmail, excludeId);
        if (matches.isEmpty()) {
            return DuplicateCheckResponse.clear();
        }

        List<String> conflicts = new ArrayList<>();
        for (Contact match : matches) {
            if (mobile != null && mobile.equals(match.getMobileNumber())) {
                conflicts.add("Mobile number " + mobile + " is already used by contact #" + match.getId());
            }
            if (normalizedEmail != null && normalizedEmail.equalsIgnoreCase(match.getEmail())) {
                conflicts.add("Email " + normalizedEmail + " is already used by contact #" + match.getId());
            }
        }

        List<ContactResponse> responses = matches.stream()
                .sorted(Comparator.comparing(Contact::getId))
                .map(ContactResponse::from)
                .toList();

        return new DuplicateCheckResponse(true, new LinkedHashSet<>(conflicts).stream().toList(), responses);
    }

    /* ------------------------------------------------------------------ */
    /* vCard import / export                                              */
    /* ------------------------------------------------------------------ */

    public byte[] exportAllVCards() {
        List<Contact> contacts = contactRepository.findAll(Sort.by(Sort.Direction.ASC, "name"));
        StringBuilder builder = new StringBuilder();
        contacts.forEach(contact -> builder.append(buildVCard(contact)));
        return builder.toString().getBytes(StandardCharsets.UTF_8);
    }

    public byte[] exportOneVCard(Long id) {
        return buildVCard(findContact(id)).getBytes(StandardCharsets.UTF_8);
    }

    public ImportResult importVCards(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please choose a non-empty .vcf file to import.");
        }
        if (file.getSize() > MAX_IMPORT_BYTES) {
            throw new BadRequestException("The vCard file must not be larger than 2 MB.");
        }

        String filename = file.getOriginalFilename();
        if (filename != null) {
            String lower = filename.toLowerCase(Locale.ROOT);
            if (!lower.endsWith(".vcf") && !lower.endsWith(".vcard") && !lower.endsWith(".txt")) {
                throw new BadRequestException("Unsupported file type. Upload a .vcf vCard file.");
            }
        }

        String rawContent;
        try {
            rawContent = new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            throw new BadRequestException("The uploaded file could not be read.");
        }

        String unfolded = rawContent
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .replaceAll("\\n[ \\t]", "");

        Matcher matcher = VCARD_BLOCK_PATTERN.matcher(unfolded);
        List<String> blocks = new ArrayList<>();
        while (matcher.find()) {
            blocks.add(matcher.group(1));
        }

        if (blocks.isEmpty()) {
            throw new BadRequestException("No valid vCard entries were found in the uploaded file.");
        }

        int imported = 0;
        int skippedDuplicates = 0;
        int skippedInvalid = 0;
        List<String> errors = new ArrayList<>();
        List<ContactResponse> importedContacts = new ArrayList<>();

        for (int index = 0; index < blocks.size(); index++) {
            int entryNumber = index + 1;
            try {
                ParsedVCard parsed = parseVCard(blocks.get(index));
                ContactResponse saved = persistContact(
                        parsed.name(), parsed.mobileNumber(), parsed.email(), parsed.category()
                );
                importedContacts.add(saved);
                imported++;
            } catch (DuplicateContactException ex) {
                skippedDuplicates++;
                addImportError(errors, entryNumber, "Duplicate contact skipped. " + ex.getMessage());
            } catch (BadRequestException ex) {
                skippedInvalid++;
                addImportError(errors, entryNumber, "Invalid entry skipped. " + ex.getMessage());
            } catch (DataIntegrityViolationException ex) {
                skippedDuplicates++;
                addImportError(errors, entryNumber, "Duplicate contact skipped by the database constraint.");
            } catch (Exception ex) {
                log.warn("Could not import vCard entry {}", entryNumber, ex);
                skippedInvalid++;
                addImportError(errors, entryNumber, "This entry could not be imported.");
            }
        }

        return new ImportResult(blocks.size(), imported, skippedDuplicates, skippedInvalid, errors, importedContacts);
    }

    public String buildExportFilename() {
        return "contacts-" + DateTimeFormatter.ofPattern("yyyyMMdd-HHmm")
                .withZone(ZoneId.systemDefault())
                .format(Instant.now()) + ".vcf";
    }

    /* ------------------------------------------------------------------ */
    /* Internal helpers                                                   */
    /* ------------------------------------------------------------------ */

    private Contact findContact(Long id) {
        if (id == null) {
            throw new BadRequestException("Contact id is required.");
        }
        return contactRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact #" + id + " was not found."));
    }

    private ContactResponse persistContact(String name, String mobile, String email, ContactCategory category) {
        assertNoDuplicates(mobile, email, null);
        Contact contact = new Contact(name, mobile, email, category);
        Contact saved = contactRepository.save(contact);
        return ContactResponse.from(saved);
    }

    private void assertNoDuplicates(String mobile, String email, Long excludeId) {
        List<Contact> matches = contactRepository.findDuplicates(mobile, email, excludeId);
        if (matches.isEmpty()) {
            return;
        }

        LinkedHashSet<String> conflicts = new LinkedHashSet<>();
        for (Contact match : matches) {
            if (mobile != null && mobile.equals(match.getMobileNumber())) {
                conflicts.add("mobile number " + mobile);
            }
            if (email != null && email.equalsIgnoreCase(match.getEmail())) {
                conflicts.add("email address " + email);
            }
        }

        List<ContactResponse> existingContacts = matches.stream()
                .sorted(Comparator.comparing(Contact::getId))
                .map(ContactResponse::from)
                .toList();

        throw new DuplicateContactException(
                "A contact with the same mobile number or email address already exists.",
                existingContacts,
                conflicts.stream().toList()
        );
    }

    private String normalizeName(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Full name is required.");
        }
        String normalized = value.trim().replaceAll("\\s+", " ");
        if (normalized.length() < 2 || normalized.length() > 100) {
            throw new BadRequestException("Full name must contain between 2 and 100 characters.");
        }
        if (!NAME_PATTERN.matcher(normalized).matches()) {
            throw new BadRequestException(
                    "Full name may contain letters, spaces, dots, apostrophes and hyphens only."
            );
        }
        return normalized;
    }

    private String normalizeMobile(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Mobile number is required.");
        }
        String normalized = value.trim().replaceAll("\\s+", "");
        if (!MOBILE_PATTERN.matcher(normalized).matches()) {
            throw new BadRequestException("Mobile number must contain exactly 10 digits.");
        }
        return normalized;
    }

    private String normalizeEmail(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Email address is required.");
        }
        String normalized = value.trim().toLowerCase(Locale.ROOT);
        if (normalized.length() > 150) {
            throw new BadRequestException("Email address must not exceed 150 characters.");
        }
        if (!EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new BadRequestException("Enter a valid email address.");
        }
        return normalized;
    }

    private ContactCategory parseCategoryFilter(String value) {
        if (value == null || value.isBlank() || "ALL".equalsIgnoreCase(value.trim())) {
            return null;
        }
        String normalized = value.trim().toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        try {
            return ContactCategory.valueOf(normalized);
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(
                    "Unknown category '" + value + "'. Valid values: "
                            + Arrays.stream(ContactCategory.values())
                            .map(Enum::name)
                            .collect(Collectors.joining(", ")) + "."
            );
        }
    }

    private String buildVCard(Contact contact) {
        StringBuilder builder = new StringBuilder();
        appendLine(builder, "BEGIN:VCARD");
        appendLine(builder, "VERSION:3.0");
        appendLine(builder, "PRODID:-//Contact Management System//EN");

        String[] nameParts = contact.getName().split("\\s+");
        String lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";
        String firstName = nameParts.length > 1
                ? String.join(" ", Arrays.copyOfRange(nameParts, 0, nameParts.length - 1))
                : contact.getName();

        appendLine(builder, "N:" + escapeVCard(lastName) + ";" + escapeVCard(firstName) + ";;;");
        appendLine(builder, "FN:" + escapeVCard(contact.getName()));
        appendLine(builder, "TEL;TYPE=CELL:" + contact.getMobileNumber());
        appendLine(builder, "EMAIL;TYPE=INTERNET:" + contact.getEmail());
        appendLine(builder, "CATEGORIES:" + escapeVCard(contact.getCategory().getLabel()));
        appendLine(builder, "UID:contact-" + contact.getId());
        if (contact.getUpdatedAt() != null) {
            appendLine(builder, "REV:" + DateTimeFormatter.ISO_INSTANT.format(contact.getUpdatedAt()));
        }
        appendLine(builder, "END:VCARD");
        return builder.toString();
    }

    private void appendLine(StringBuilder builder, String line) {
        if (line.length() <= 75) {
            builder.append(line).append("\r\n");
            return;
        }
        int index = 0;
        boolean firstLine = true;
        while (index < line.length()) {
            int budget = firstLine ? 75 : 74;
            int end = Math.min(index + budget, line.length());
            if (!firstLine) {
                builder.append(' ');
            }
            builder.append(line, index, end).append("\r\n");
            index = end;
            firstLine = false;
        }
    }

    private String escapeVCard(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("\r\n", "\\n")
                .replace("\n", "\\n")
                .replace("\r", "\\n")
                .replace(";", "\\;")
                .replace(",", "\\,");
    }

    private ParsedVCard parseVCard(String block) {
        String fullName = null;
        String structuredName = null;
        String mobile = null;
        String email = null;
        String categories = null;

        for (String rawLine : block.split("\n")) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                continue;
            }
            int colon = line.indexOf(':');
            if (colon < 0) {
                continue;
            }
            String key = line.substring(0, colon).toUpperCase(Locale.ROOT);
            String value = line.substring(colon + 1).trim();

            if (key.equals("FN")) {
                fullName = unescapeVCard(value);
            } else if (key.equals("N")) {
                structuredName = unescapeVCard(value);
            } else if (key.startsWith("TEL") && mobile == null) {
                mobile = sanitizeImportedMobile(value);
            } else if (key.startsWith("EMAIL") && email == null) {
                email = value.replaceFirst("(?i)^mailto:", "").trim();
            } else if (key.startsWith("CATEGORIES") && categories == null) {
                categories = unescapeVCard(value);
            }
        }

        String name = fullName;
        if (name == null || name.isBlank()) {
            name = nameFromStructuredValue(structuredName);
        }
        if (name == null || name.isBlank()) {
            throw new BadRequestException("The vCard does not contain a name.");
        }
        if (mobile == null || mobile.isBlank()) {
            throw new BadRequestException("The vCard for '" + name + "' does not contain a usable mobile number.");
        }
        if (email == null || email.isBlank()) {
            throw new BadRequestException("The vCard for '" + name + "' does not contain an email address.");
        }

        ContactCategory category = ContactCategory.OTHERS;
        if (categories != null && !categories.isBlank()) {
            String firstCategory = categories.split("[,;]")[0].trim();
            category = ContactCategory.fromValue(firstCategory);
        }

        return new ParsedVCard(
                normalizeName(name),
                normalizeMobile(mobile),
                normalizeEmail(email),
                category
        );
    }

    private String nameFromStructuredValue(String structuredName) {
        if (structuredName == null || structuredName.isBlank()) {
            return null;
        }
        String[] parts = structuredName.split(";", -1);
        String last = parts.length > 0 ? parts[0].trim() : "";
        String first = parts.length > 1 ? parts[1].trim() : "";
        String middle = parts.length > 2 ? parts[2].trim() : "";
        return (first + " " + middle + " " + last).trim().replaceAll("\\s+", " ");
    }

    private String sanitizeImportedMobile(String value) {
        String digits = value.split("[,;]")[0].replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        } else if (digits.length() == 11 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        return digits;
    }

    private String unescapeVCard(String value) {
        StringBuilder result = new StringBuilder(value.length());
        for (int index = 0; index < value.length(); index++) {
            char current = value.charAt(index);
            if (current == '\\' && index + 1 < value.length()) {
                char next = value.charAt(index + 1);
                switch (next) {
                    case 'n', 'N' -> result.append(' ');
                    case ',', ';', '\\' -> result.append(next);
                    default -> result.append(next);
                }
                index++;
            } else {
                result.append(current);
            }
        }
        return result.toString().trim();
    }

    private void addImportError(List<String> errors, int entryNumber, String message) {
        if (errors.size() < 50) {
            errors.add("Entry " + entryNumber + ": " + message);
        }
    }

    private record ParsedVCard(String name, String mobileNumber, String email, ContactCategory category) {
    }
}
