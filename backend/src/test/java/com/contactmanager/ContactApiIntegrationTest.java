package com.contactmanager;

import com.contactmanager.model.ContactCategory;
import com.contactmanager.repository.ContactRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ContactApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ContactRepository contactRepository;

    @BeforeEach
    void cleanDatabase() {
        contactRepository.deleteAll();
    }

    private Map<String, Object> validPayload(String name, String mobile, String email, String category) {
        return Map.of(
                "name", name,
                "mobileNumber", mobile,
                "email", email,
                "category", category
        );
    }

    private String createContact(String name, String mobile, String email, String category) throws Exception {
        String response = mockMvc.perform(post("/api/contacts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validPayload(name, mobile, email, category))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(response).path("data").path("id").asText();
    }

    @Test
    void createsAndRetrievesContact() throws Exception {
        String id = createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");

        mockMvc.perform(get("/api/contacts/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(Integer.parseInt(id)))
                .andExpect(jsonPath("$.data.name").value("Aarav Sharma"))
                .andExpect(jsonPath("$.data.mobileNumber").value("9876543210"))
                .andExpect(jsonPath("$.data.email").value("aarav@example.com"))
                .andExpect(jsonPath("$.data.category").value("FAMILY"))
                .andExpect(jsonPath("$.data.categoryLabel").value("Family"));
    }

    @Test
    void rejectsInvalidMobileNumberWithFieldError() throws Exception {
        mockMvc.perform(post("/api/contacts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                validPayload("Aarav Sharma", "12345", "aarav@example.com", "FAMILY"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").doesNotExist())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.mobileNumber").exists())
                .andExpect(jsonPath("$.message").value("Please correct the highlighted fields."));
    }

    @Test
    void rejectsInvalidEmailWithFieldError() throws Exception {
        mockMvc.perform(post("/api/contacts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                validPayload("Aarav Sharma", "9876543210", "not-an-email", "FAMILY"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }

    @Test
    void returnsConflictWithExistingContactForDuplicates() throws Exception {
        createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");

        mockMvc.perform(post("/api/contacts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                validPayload("Another Person", "9876543210", "other@example.com", "FRIENDS"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.conflictingContacts", hasSize(1)))
                .andExpect(jsonPath("$.conflictingContacts[0].name").value("Aarav Sharma"))
                .andExpect(jsonPath("$.message").value(containsString("already exists")));
    }

    @Test
    void checksDuplicatesAndExcludesCurrentContact() throws Exception {
        String id = createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");

        mockMvc.perform(get("/api/contacts/check-duplicate")
                        .param("mobileNumber", "9876543210")
                        .param("email", "aarav@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.duplicate").value(true))
                .andExpect(jsonPath("$.data.existingContacts", hasSize(1)));

        mockMvc.perform(get("/api/contacts/check-duplicate")
                        .param("mobileNumber", "9876543210")
                        .param("email", "aarav@example.com")
                        .param("excludeId", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.duplicate").value(false));
    }

    @Test
    void listsSearchesFiltersAndSortsContacts() throws Exception {
        createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");
        createContact("Priya Patel", "9876543211", "priya@example.com", "FRIENDS");
        createContact("Rohan Verma", "9876543212", "rohan@college.edu", "COLLEGE");

        mockMvc.perform(get("/api/contacts").param("page", "0").param("size", "2")
                        .param("sortBy", "name").param("sortDir", "asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(3))
                .andExpect(jsonPath("$.data.totalPages").value(2))
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.content[0].name").value("Aarav Sharma"));

        mockMvc.perform(get("/api/contacts/search").param("q", "PRI"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].name").value("Priya Patel"));

        mockMvc.perform(get("/api/contacts/search").param("q", "college.edu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].name").value("Rohan Verma"));

        mockMvc.perform(get("/api/contacts").param("category", "FAMILY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].category").value("FAMILY"));

        mockMvc.perform(get("/api/contacts/search").param("q", "no-such-contact"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(0))
                .andExpect(jsonPath("$.message").value("No contacts matched your search."));
    }

    @Test
    void updatesWithPartialPayloadAndPreservesUnchangedFields() throws Exception {
        String id = createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");

        mockMvc.perform(put("/api/contacts/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Aarav S. Sharma",
                                "category", "FRIENDS"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Aarav S. Sharma"))
                .andExpect(jsonPath("$.data.mobileNumber").value("9876543210"))
                .andExpect(jsonPath("$.data.email").value("aarav@example.com"))
                .andExpect(jsonPath("$.data.category").value("FRIENDS"))
                .andExpect(jsonPath("$.message").value("Contact updated successfully."));
    }

    @Test
    void deletesContactAndReturnsNotFoundAfterwards() throws Exception {
        String id = createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");

        mockMvc.perform(delete("/api/contacts/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Contact deleted successfully."));

        mockMvc.perform(get("/api/contacts/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void dashboardAndCategoryStatsAreCalculatedFromDatabase() throws Exception {
        createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");
        createContact("Priya Patel", "9876543211", "priya@example.com", "FRIENDS");
        createContact("Rohan Verma", "9876543212", "rohan@example.com", "FRIENDS");

        mockMvc.perform(get("/api/dashboard/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalContacts").value(3))
                .andExpect(jsonPath("$.data.categoryCounts.FAMILY").value(1))
                .andExpect(jsonPath("$.data.categoryCounts.FRIENDS").value(2))
                .andExpect(jsonPath("$.data.categoryCounts.COLLEGE").value(0))
                .andExpect(jsonPath("$.data.recentlyAdded", hasSize(3)));

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(6)))
                .andExpect(jsonPath("$.data[0].category").value("FAMILY"))
                .andExpect(jsonPath("$.data[0].count").value(1));
    }

    @Test
    void exportsAndImportsVCardThroughApi() throws Exception {
        createContact("Aarav Sharma", "9876543210", "aarav@example.com", "FAMILY");

        byte[] exported = mockMvc.perform(get("/api/contacts/export"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString(".vcf")))
                .andExpect(content().contentTypeCompatibleWith("text/vcard"))
                .andReturn()
                .getResponse()
                .getContentAsByteArray();

        contactRepository.deleteAll();

        MockMultipartFile file = new MockMultipartFile(
                "file", "backup.vcf", "text/vcard", exported
        );

        mockMvc.perform(multipart("/api/contacts/import").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.imported").value(1))
                .andExpect(jsonPath("$.data.totalEntries").value(1))
                .andExpect(jsonPath("$.data.contacts[0].name").value("Aarav Sharma"));

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.totalContacts").value(1));
    }

    @Test
    void importingInvalidFileReturnsMeaningfulError() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", "empty.vcf", "text/vcard", "not a vcard".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/contacts/import").file(file))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("No valid vCard")));
    }

    @Test
    void rejectsUnknownCategoryFilter() throws Exception {
        mockMvc.perform(get("/api/contacts").param("category", "NOT_A_CATEGORY"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("Unknown category")));
    }

    @Test
    void categoryEnumHasExpectedValues() {
        org.assertj.core.api.Assertions.assertThat(ContactCategory.values())
                .extracting(Enum::name)
                .containsExactly("FAMILY", "FRIENDS", "COLLEGE", "FACULTY", "WORKPLACE", "OTHERS");
    }
}
