package com.erp.inventory.modules.product.repository;

import com.erp.inventory.modules.product.entity.ProductIdSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductIdSequenceRepository extends JpaRepository<ProductIdSequence, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ProductIdSequence s WHERE s.companyId = :companyId AND s.seqDate = :seqDate")
    Optional<ProductIdSequence> findByCompanyIdAndSeqDateForUpdate(
            @Param("companyId") UUID companyId,
            @Param("seqDate") LocalDate seqDate);
}
