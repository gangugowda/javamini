package com.contactmanager;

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
import com.contactmanager.service.ContactService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@ActiveProfiles("test")
class ContactServiceIntegrationTest {

    @Autowired
    private ContactService contactService;

    @Autowired
    private ContactRepository contactRepository;

    @BeforeEach
    void cleanDatabase() {
        contactRepository.deleteAll();
    }

    @Test
    void createsContactWithGeneratedIdAndNormalizedValues() {
        ContactResponse created = contactService.create(
                new ContactRequest("  Aarav   Sharma ", "9876543210", "AARAV@Example.COM", ContactCategory.FAMILY)
        );

        assertThat(created.id()).isNotNull();
        assertThat(created.name()).isEqualTo("Aarav Sharma");
        assertThat(created.mobileNumber()).isEqualTo("9876543210");
        assertThat(created.email()).isEqualTo("aarav@example.com");
        assertThat(created.category()).isEqualTo(ContactCategory.FAMILY);
        assertThat(created.categoryLabel()).isEqualTo("Family");
        assertThat(created.createdAt()).isNotNull();
        assertThat(contactRepository.count()).isEqualTo(1);
    }

    @Test
    void rejectsInvalidMobileNumber() {
        BadRequestException error = assertThrows(BadRequestException.class, () ->
                contactService.create(new ContactRequest("Aarav Sharma", "98765", "aarav@example.com", ContactCategory.FAMILY))
        );
        assertThat(error.getMessage()).contains("10 digits");
        assertThat(contactRepository.count()).isZero();
    }

    @Test
    void rejectsInvalidEmail() {
        BadRequestException error = assertThrows(BadRequestException.class, () ->
                contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "not-an-email", ContactCategory.FAMILY))
        );
        assertThat(error.getMessage()).contains("valid email");
        assertThat(contactRepository.count()).isZero();
    }

    @Test
    void preventsDuplicateMobileAndEmail() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY));

        DuplicateContactException sameMobile = assertThrows(DuplicateContactException.class, () ->
                contactService.create(new ContactRequest("Another Person", "9876543210", "other@example.com", ContactCategory.FRIENDS))
        );
        assertThat(sameMobile.getExistingContacts()).hasSize(1);
        assertThat(sameMobile.getConflicts()).anyMatch(value -> value.contains("mobile number"));

        DuplicateContactException sameEmail = assertThrows(DuplicateContactException.class, () ->
                contactService.create(new ContactRequest("Another Person", "9876543211", "AARAV@example.com", ContactCategory.FRIENDS))
        );
        assertThat(sameEmail.getExistingContacts()).hasSize(1);
        assertThat(sameEmail.getConflicts()).anyMatch(value -> value.contains("email address"));

        assertThat(contactRepository.count()).isEqualTo(1);
    }

    @Test
    void duplicateCheckFindsExistingContactAndIgnoresExcludedId() {
        ContactResponse existing = contactService.create(
                new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY)
        );

        DuplicateCheckResponse duplicate = contactService.checkDuplicate("9876543210", null, null);
        assertThat(duplicate.duplicate()).isTrue();
        assertThat(duplicate.existingContacts()).hasSize(1);

        DuplicateCheckResponse excluded = contactService.checkDuplicate("9876543210", null, existing.id());
        assertThat(excluded.duplicate()).isFalse();

        DuplicateCheckResponse clear = contactService.checkDuplicate(null, null, null);
        assertThat(clear.duplicate()).isFalse();
    }

    @Test
    void updatesOnlyProvidedFieldsAndPreservesBlankOnes() {
        ContactResponse created = contactService.create(
                new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY)
        );

        ContactResponse updated = contactService.update(
                created.id(),
                new UpdateContactRequest("Aarav S. Sharma", "  ", null, ContactCategory.FRIENDS)
        );

        assertThat(updated.name()).isEqualTo("Aarav S. Sharma");
        assertThat(updated.mobileNumber()).isEqualTo("9876543210");
        assertThat(updated.email()).isEqualTo("aarav@example.com");
        assertThat(updated.category()).isEqualTo(ContactCategory.FRIENDS);
        assertThat(updated.updatedAt()).isAfterOrEqualTo(created.updatedAt());
    }

    @Test
    void rejectsUpdateThatWouldCreateDuplicate() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY));
        ContactResponse second = contactService.create(
                new ContactRequest("Priya Patel", "9876543211", "priya@example.com", ContactCategory.FRIENDS)
        );

        assertThrows(DuplicateContactException.class, () ->
                contactService.update(second.id(), new UpdateContactRequest(null, "9876543210", null, null))
        );
    }

    @Test
    void searchesPartiallyAndCaseInsensitively() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav.sharma@example.com", ContactCategory.FAMILY));
        contactService.create(new ContactRequest("Priya Patel", "9876543211", "priya.patel@example.com", ContactCategory.FRIENDS));
        contactService.create(new ContactRequest("Rohan Verma", "9876543212", "rohan.verma@college.edu", ContactCategory.COLLEGE));

        PageResponse<ContactResponse> byPartialName = contactService.getContacts("AAR", null, 0, 10, "name", "asc");
        assertThat(byPartialName.content()).extracting(ContactResponse::name).containsExactly("Aarav Sharma");

        PageResponse<ContactResponse> byMobile = contactService.getContacts("4321", null, 0, 10, "name", "asc");
        assertThat(byMobile.totalElements()).isEqualTo(3);

        PageResponse<ContactResponse> byEmail = contactService.getContacts("college.edu", null, 0, 10, "name", "asc");
        assertThat(byEmail.content()).extracting(ContactResponse::name).containsExactly("Rohan Verma");

        PageResponse<ContactResponse> noResults = contactService.getContacts("zzzz", null, 0, 10, "name", "asc");
        assertThat(noResults.content()).isEmpty();
        assertThat(noResults.totalElements()).isZero();
    }

    @Test
    void filtersByCategoryAndCalculatesDashboardStats() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY));
        contactService.create(new ContactRequest("Priya Patel", "9876543211", "priya@example.com", ContactCategory.FRIENDS));
        contactService.create(new ContactRequest("Rohan Verma", "9876543212", "rohan@example.com", ContactCategory.FRIENDS));

        PageResponse<ContactResponse> friends = contactService.getContacts(null, "FRIENDS", 0, 10, "name", "asc");
        assertThat(friends.totalElements()).isEqualTo(2);
        assertThat(friends.content()).allMatch(contact -> contact.category() == ContactCategory.FRIENDS);

        DashboardStatsResponse stats = contactService.getDashboardStats();
        assertThat(stats.totalContacts()).isEqualTo(3);
        assertThat(stats.categoryCounts().get("FAMILY")).isEqualTo(1);
        assertThat(stats.categoryCounts().get("FRIENDS")).isEqualTo(2);
        assertThat(stats.categoryCounts().get("COLLEGE")).isZero();
        assertThat(stats.recentlyAdded()).hasSize(3);
        assertThat(stats.recentlyUpdated()).isEmpty();
    }

    @Test
    void deletesContact() {
        ContactResponse created = contactService.create(
                new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY)
        );
        contactService.delete(created.id());

        assertThat(contactRepository.count()).isZero();
        assertThrows(ResourceNotFoundException.class, () -> contactService.getById(created.id()));
    }

    @Test
    void exportsAndImportsVCardFile() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY));
        byte[] exported = contactService.exportAllVCards();
        String vcard = new String(exported, StandardCharsets.UTF_8);
        assertThat(vcard).contains("BEGIN:VCARD", "FN:Aarav Sharma", "TEL;TYPE=CELL:9876543210", "END:VCARD");

        contactRepository.deleteAll();
        MockMultipartFile file = new MockMultipartFile(
                "file", "contacts.vcf", "text/vcard", exported
        );
        ImportResult result = contactService.importVCards(file);

        assertThat(result.totalEntries()).isEqualTo(1);
        assertThat(result.imported()).isEqualTo(1);
        assertThat(result.skippedDuplicates()).isZero();
        assertThat(result.skippedInvalid()).isZero();
        assertThat(result.contacts()).hasSize(1);
        assertThat(contactRepository.count()).isEqualTo(1);
    }

    @Test
    void importSkipsDuplicateAndInvalidEntries() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY));

        String vcards = """
                BEGIN:VCARD
                VERSION:3.0
                FN:Aarav Sharma
                TEL;TYPE=CELL:9876543210
                EMAIL:another@example.com
                END:VCARD
                BEGIN:VCARD
                VERSION:3.0
                FN:Broken Entry
                TEL:12
                EMAIL:broken@example.com
                END:VCARD
                BEGIN:VCARD
                VERSION:3.0
                FN:Priya Patel
                TEL;TYPE=CELL:+91 98765 43211
                EMAIL:priya@example.com
                CATEGORIES:Friends
                END:VCARD
                """;

        MockMultipartFile file = new MockMultipartFile(
                "file", "mixed.vcf", "text/vcard", vcards.getBytes(StandardCharsets.UTF_8)
        );
        ImportResult result = contactService.importVCards(file);

        assertThat(result.totalEntries()).isEqualTo(3);
        assertThat(result.imported()).isEqualTo(1);
        assertThat(result.skippedDuplicates()).isEqualTo(1);
        assertThat(result.skippedInvalid()).isEqualTo(1);
        assertThat(result.contacts().get(0).name()).isEqualTo("Priya Patel");
        assertThat(result.contacts().get(0).category()).isEqualTo(ContactCategory.FRIENDS);
    }

    @Test
    void databasePersistsContactEntityDirectly() {
        Contact saved = contactRepository.save(new Contact(
                "Database Check", "9999999999", "db.check@example.com", ContactCategory.OTHERS
        ));
        assertThat(saved.getId()).isNotNull();
        assertThat(contactRepository.findById(saved.getId())).isPresent();
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
    }

    @Test
    void returnsAllCategoriesWithDescriptions() {
        contactService.create(new ContactRequest("Aarav Sharma", "9876543210", "aarav@example.com", ContactCategory.FAMILY));

        var categories = contactService.getCategorySummaries();
        assertThat(categories).hasSize(6);
        assertThat(categories).filteredOn(category -> category.category() == ContactCategory.FAMILY)
                .singleElement()
                .satisfies(category -> {
                    assertThat(category.label()).isEqualTo("Family");
                    assertThat(category.count()).isEqualTo(1);
                    assertThat(category.description()).isNotBlank();
                });
        assertThat(categories.stream().map(category -> category.category()).toList())
                .containsExactly(
                        ContactCategory.FAMILY,
                        ContactCategory.FRIENDS,
                        ContactCategory.COLLEGE,
                        ContactCategory.FACULTY,
                        ContactCategory.WORKPLACE,
                        ContactCategory.OTHERS
                );
        assertThat(List.of(ContactCategory.values())).hasSize(6);
    }
}
