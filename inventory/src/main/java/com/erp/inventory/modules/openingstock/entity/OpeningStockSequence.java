package com.erp.inventory.modules.openingstock.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "opening_stock_sequence", uniqueConstraints = {
        @UniqueConstraint(name = "uk_opening_stock_seq_company_year", columnNames = { "company_id", "doc_year" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OpeningStockSequence {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "company_id", nullable = false)
    private UUID companyId;

    @Column(name = "doc_year", nullable = false)
    private Integer docYear;

    @Column(name = "last_seq", nullable = false)
    private Integer lastSeq;
}
