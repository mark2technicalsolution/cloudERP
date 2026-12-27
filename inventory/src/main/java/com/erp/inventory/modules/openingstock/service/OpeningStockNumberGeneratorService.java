package com.erp.inventory.modules.openingstock.service;

import com.erp.inventory.modules.openingstock.entity.OpeningStockSequence;
import com.erp.inventory.modules.openingstock.repository.OpeningStockRepository;
import com.erp.inventory.modules.openingstock.repository.OpeningStockSequenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OpeningStockNumberGeneratorService {

    private static final int MAX_ATTEMPTS = 5;

    private final OpeningStockSequenceRepository sequenceRepository;
    private final OpeningStockRepository openingStockRepository;

    @Transactional(readOnly = true)
    public String previewNextNumber(UUID companyId, LocalDate openingDate) {
        int year = (openingDate != null ? openingDate : LocalDate.now()).getYear();
        int nextSeq = sequenceRepository.findByCompanyIdAndDocYear(companyId, year)
                .map(s -> (s.getLastSeq() != null ? s.getLastSeq() : 0) + 1)
                .orElse(1);

        String candidate = formatNumber(year, nextSeq);
        while (openingStockRepository.existsByOpeningStockNoAndCompanyId(candidate, companyId)) {
            nextSeq++;
            candidate = formatNumber(year, nextSeq);
        }
        return candidate;
    }

    @Transactional
    public String nextNumber(UUID companyId, LocalDate openingDate) {
        int year = (openingDate != null ? openingDate : LocalDate.now()).getYear();
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            try {
                int nextSeq = incrementSequence(companyId, year);
                String candidate = formatNumber(year, nextSeq);
                while (openingStockRepository.existsByOpeningStockNoAndCompanyId(candidate, companyId)) {
                    nextSeq = incrementSequence(companyId, year);
                    candidate = formatNumber(year, nextSeq);
                }
                return candidate;
            } catch (DataIntegrityViolationException ex) {
                if (attempt == MAX_ATTEMPTS - 1) {
                    throw ex;
                }
            }
        }
        throw new IllegalStateException("Failed to generate opening stock document number for company " + companyId);
    }

    private int incrementSequence(UUID companyId, int year) {
        SeqHolder holder = new SeqHolder();
        sequenceRepository.findByCompanyIdAndDocYearForUpdate(companyId, year).ifPresentOrElse(seq -> {
            int updated = (seq.getLastSeq() != null ? seq.getLastSeq() : 0) + 1;
            seq.setLastSeq(updated);
            sequenceRepository.saveAndFlush(seq);
            holder.value = updated;
        }, () -> {
            OpeningStockSequence created = OpeningStockSequence.builder()
                    .companyId(companyId)
                    .docYear(year)
                    .lastSeq(1)
                    .build();
            sequenceRepository.saveAndFlush(created);
            holder.value = 1;
        });
        return holder.value;
    }

    public String formatNumber(int year, int sequence) {
        return String.format("OS-%04d-%03d", year, sequence);
    }

    private static final class SeqHolder {
        private int value;
    }
}
