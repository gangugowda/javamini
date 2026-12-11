package com.contactmanager.repository;

import com.contactmanager.model.Contact;
import com.contactmanager.model.ContactCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ContactRepository extends JpaRepository<Contact, Long> {

    Optional<Contact> findByMobileNumber(String mobileNumber);

    Optional<Contact> findByEmailIgnoreCase(String email);

    boolean existsByMobileNumber(String mobileNumber);

    boolean existsByEmailIgnoreCase(String email);

    long countByCategory(ContactCategory category);

    List<Contact> findByOrderByCreatedAtDesc(Pageable pageable);

    @Query("""
            select c from Contact c
            where c.updatedAt > c.createdAt
            order by c.updatedAt desc
            """)
    List<Contact> findRecentlyUpdated(Pageable pageable);

    @Query("""
            select c from Contact c
            where (:category is null or c.category = :category)
              and (:query is null or :query = ''
                   or lower(c.name) like lower(concat('%', :query, '%'))
                   or c.mobileNumber like concat('%', :query, '%')
                   or lower(c.email) like lower(concat('%', :query, '%')))
            """)
    Page<Contact> search(
            @Param("query") String query,
            @Param("category") ContactCategory category,
            Pageable pageable
    );

    @Query("""
            select c from Contact c
            where (:excludeId is null or c.id <> :excludeId)
              and ((:mobileNumber is not null and c.mobileNumber = :mobileNumber)
                or (:email is not null and lower(c.email) = lower(:email)))
            """)
    List<Contact> findDuplicates(
            @Param("mobileNumber") String mobileNumber,
            @Param("email") String email,
            @Param("excludeId") Long excludeId
    );

    @Query("""
            select c from Contact c
            where (:mobileNumber is not null and c.mobileNumber = :mobileNumber)
               or (:email is not null and lower(c.email) = lower(:email))
            """)
    List<Contact> findMatchingMobileOrEmail(
            @Param("mobileNumber") String mobileNumber,
            @Param("email") String email
    );
}
