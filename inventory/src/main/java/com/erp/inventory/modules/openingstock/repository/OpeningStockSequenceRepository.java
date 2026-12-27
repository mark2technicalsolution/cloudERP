package com.erp.inventory.modules.openingstock.repository;

import com.erp.inventory.modules.openingstock.entity.OpeningStockSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OpeningStockSequenceRepository extends JpaRepository<OpeningStockSequence, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM OpeningStockSequence s WHERE s.companyId = :companyId AND s.docYear = :docYear")
    Optional<OpeningStockSequence> findByCompanyIdAndDocYearForUpdate(
            @Param("companyId") UUID companyId,
            @Param("docYear") Integer docYear);

    Optional<OpeningStockSequence> findByCompanyIdAndDocYear(UUID companyId, Integer docYear);
}
