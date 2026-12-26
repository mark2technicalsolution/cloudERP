package com.erp.inventory.modules.product.service;

import com.erp.inventory.modules.product.entity.ProductIdSequence;
import com.erp.inventory.modules.product.repository.ProductIdSequenceRepository;
import com.erp.inventory.modules.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductIdGeneratorService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd-MM-yyyy");
    private static final int MAX_ATTEMPTS = 5;

    private final ProductIdSequenceRepository sequenceRepository;
    private final ProductRepository productRepository;

    @Value("${inventory.product-id.prefix:pod}")
    private String prefix = "pod";

    @Value("${inventory.product-id.uppercase:false}")
    private boolean uppercase = false;

    @Transactional
    public String nextProductId(UUID companyId, LocalDate date) {
        LocalDate effectiveDate = date != null ? date : LocalDate.now();
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            try {
                int nextSeq = incrementSequence(companyId, effectiveDate);
                String candidate = formatProductId(effectiveDate, nextSeq);
                while (productRepository.existsByProductIdIgnoreCaseAndCompanyId(candidate, companyId)) {
                    nextSeq = incrementSequence(companyId, effectiveDate);
                    candidate = formatProductId(effectiveDate, nextSeq);
                }
                return candidate;
            } catch (DataIntegrityViolationException ex) {
                if (attempt == MAX_ATTEMPTS - 1) {
                    throw ex;
                }
            }
        }
        throw new IllegalStateException("Failed to generate unique productId for company " + companyId);
    }

    private int incrementSequence(UUID companyId, LocalDate date) {
        OptionalHolder holder = new OptionalHolder();
        sequenceRepository.findByCompanyIdAndSeqDateForUpdate(companyId, date).ifPresentOrElse(seq -> {
            int updated = (seq.getLastSeq() != null ? seq.getLastSeq() : 0) + 1;
            seq.setLastSeq(updated);
            sequenceRepository.saveAndFlush(seq);
            holder.value = updated;
        }, () -> {
            ProductIdSequence created = ProductIdSequence.builder()
                    .companyId(companyId)
                    .seqDate(date)
                    .lastSeq(1)
                    .build();
            sequenceRepository.saveAndFlush(created);
            holder.value = 1;
        });
        return holder.value;
    }

    public String formatProductId(LocalDate date, int sequence) {
        String cleanPrefix = (prefix == null || prefix.isBlank()) ? "pod" : prefix.trim();
        String formatted = String.format("%s-%s-%02d", cleanPrefix, date.format(DATE_FORMATTER), sequence);
        return uppercase ? formatted.toUpperCase(Locale.ROOT) : formatted.toLowerCase(Locale.ROOT);
    }

    private static final class OptionalHolder {
        private int value;
    }
}
