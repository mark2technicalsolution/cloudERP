package com.erp.auth_service.repository;

import com.erp.auth_service.model.Company;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

public interface CompanyRepository
        extends JpaRepository<Company, UUID> {

    Optional<Company> findByIdAndDeletedFalse(UUID id);

    @Modifying
    @Query("UPDATE Company c SET c.deleted = true, c.deletedAt = :deletedAt, c.active = false WHERE c.id = :id AND c.deleted = false")
    int softDeleteById(@Param("id") UUID id, @Param("deletedAt") LocalDateTime deletedAt);

    @Query("SELECT c FROM Company c WHERE LOWER(TRIM(c.companyCode)) = LOWER(TRIM(:companyCode)) AND c.deleted = false")
    Optional<Company> findByCompanyCode(@Param("companyCode") String companyCode);

    @Query("SELECT c FROM Company c WHERE LOWER(TRIM(c.companyCode)) = LOWER(TRIM(:companyCode)) AND c.deleted = false")
    Optional<Company> findByCompanyCodeIgnoreCase(@Param("companyCode") String companyCode);

    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN TRUE ELSE FALSE END FROM Company c WHERE LOWER(TRIM(c.companyCode)) = LOWER(TRIM(:companyCode)) AND c.deleted = false")
    boolean existsByCompanyCode(@Param("companyCode") String companyCode);

    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN TRUE ELSE FALSE END FROM Company c WHERE LOWER(TRIM(c.companyCode)) = LOWER(TRIM(:companyCode)) AND c.deleted = false")
    boolean existsByCompanyCodeIgnoreCase(@Param("companyCode") String companyCode);

    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN TRUE ELSE FALSE END FROM Company c WHERE c.companyName = :companyName AND c.deleted = false")
    boolean existsByCompanyName(@Param("companyName") String companyName);

    @Query("""
            SELECT c
            FROM Company c
            WHERE c.deleted = false
            AND (
                    :search IS NULL
                    OR LOWER(c.companyName)
                        LIKE %:search%
                    OR LOWER(c.companyCode)
                        LIKE %:search%
                )
            AND (
                    :active IS NULL
                    OR c.active = :active
                )
            """)
    Page<Company> findCompanies(
            @Param("search") String search,
            @Param("active") Boolean active,
            Pageable pageable);

    @Query("""
            SELECT c
            FROM Company c
            WHERE c.organization.id = :organizationId
            AND c.deleted = false
            AND (
                :search IS NULL
                OR LOWER(c.companyName) LIKE %:search%
                OR LOWER(c.companyCode) LIKE %:search%
            )
            AND (
                :active IS NULL
                OR c.active = :active
            )
            """)
    Page<Company> findCompaniesByOrganization(
            @Param("organizationId") UUID organizationId,
            @Param("search") String search,
            @Param("active") Boolean active,
            Pageable pageable);

    @Query(value = """
            SELECT *
            FROM company
            WHERE company_code ~ '^[0-9]+$'
            ORDER BY company_code DESC
            LIMIT 1
            """, nativeQuery = true)
    Optional<Company> findLastNumericCompanyCode();

    @Query("SELECT c FROM Company c WHERE c.id = :id AND LOWER(TRIM(c.companyCode)) = LOWER(TRIM(:companyCode)) AND c.deleted = false")
    Optional<Company> findByIdAndCompanyCode(@Param("id") UUID id, @Param("companyCode") String companyCode);

    @Query("SELECT c FROM Company c WHERE c.id = :id AND LOWER(TRIM(c.companyCode)) = LOWER(TRIM(:companyCode)) AND c.deleted = false")
    Optional<Company> findByIdAndCompanyCodeIgnoreCase(@Param("id") UUID id, @Param("companyCode") String companyCode);

    @Query("SELECT c FROM Company c WHERE c.id = :id AND c.organization.id = :organizationId AND c.active = true AND c.deleted = false")
    Optional<Company> findByIdAndOrganization_IdAndActiveTrue(@Param("id") UUID id, @Param("organizationId") UUID organizationId);

    @Query("SELECT COUNT(c) FROM Company c WHERE c.organization.id = :organizationId AND c.active = true AND c.deleted = false")
    long countByOrganization_IdAndActiveTrue(@Param("organizationId") UUID organizationId);

    @Query("SELECT COUNT(c) FROM Company c WHERE c.organization.id = :organizationId AND c.deleted = false")
    long countByOrganization_Id(@Param("organizationId") UUID organizationId);

    @Query("SELECT c FROM Company c WHERE c.organization.id = :organizationId AND c.deleted = false")
    java.util.List<Company> findByOrganization_Id(@Param("organizationId") UUID organizationId);

    @Query("SELECT c FROM Company c WHERE c.organization.id = :organizationId AND c.active = true AND c.deleted = false")
    java.util.List<Company> findByOrganization_IdAndActiveTrue(@Param("organizationId") UUID organizationId);
}
