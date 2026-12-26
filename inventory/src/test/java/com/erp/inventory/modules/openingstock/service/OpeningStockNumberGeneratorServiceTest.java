package com.erp.inventory.modules.openingstock.service;

import com.erp.inventory.modules.openingstock.entity.OpeningStockSequence;
import com.erp.inventory.modules.openingstock.repository.OpeningStockRepository;
import com.erp.inventory.modules.openingstock.repository.OpeningStockSequenceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OpeningStockNumberGeneratorServiceTest {

    @Mock
    private OpeningStockSequenceRepository sequenceRepository;

    @Mock
    private OpeningStockRepository openingStockRepository;

    private OpeningStockNumberGeneratorService service;

    @BeforeEach
    void setUp() {
        service = new OpeningStockNumberGeneratorService(sequenceRepository, openingStockRepository);
    }

    @Test
    void nextNumber_incrementsPerCompanyAndYear() {
        Map<String, OpeningStockSequence> store = new ConcurrentHashMap<>();
        when(sequenceRepository.findByCompanyIdAndDocYearForUpdate(any(), any())).thenAnswer(inv -> {
            UUID cid = inv.getArgument(0);
            Integer yr = inv.getArgument(1);
            return Optional.ofNullable(store.get(cid + ":" + yr));
        });
        when(sequenceRepository.saveAndFlush(any(OpeningStockSequence.class))).thenAnswer(inv -> {
            OpeningStockSequence seq = inv.getArgument(0);
            if (seq.getId() == null) seq.setId(UUID.randomUUID());
            store.put(seq.getCompanyId() + ":" + seq.getDocYear(), seq);
            return seq;
        });
        when(openingStockRepository.existsByOpeningStockNoAndCompanyId(anyString(), any())).thenReturn(false);

        UUID companyA = UUID.randomUUID();
        UUID companyB = UUID.randomUUID();
        LocalDate d2026 = LocalDate.of(2026, 12, 26);
        LocalDate d2027 = LocalDate.of(2027, 1, 5);

        assertEquals("OS-2026-001", service.nextNumber(companyA, d2026));
        assertEquals("OS-2026-002", service.nextNumber(companyA, d2026));
        assertEquals("OS-2026-001", service.nextNumber(companyB, d2026));
        assertEquals("OS-2027-001", service.nextNumber(companyA, d2027));
    }

    @Test
    void nextNumber_retriesOnConcurrentFirstInsertCollision() {
        UUID companyId = UUID.randomUUID();
        OpeningStockSequence existing = OpeningStockSequence.builder()
                .id(UUID.randomUUID())
                .companyId(companyId)
                .docYear(2026)
                .lastSeq(1)
                .build();

        AtomicInteger findCalls = new AtomicInteger(0);
        when(sequenceRepository.findByCompanyIdAndDocYearForUpdate(companyId, 2026)).thenAnswer(inv -> {
            if (findCalls.incrementAndGet() == 1) {
                return Optional.empty();
            }
            return Optional.of(existing);
        });
        when(sequenceRepository.saveAndFlush(any(OpeningStockSequence.class))).thenAnswer(inv -> {
            OpeningStockSequence seq = inv.getArgument(0);
            if (seq.getId() == null) {
                throw new DataIntegrityViolationException("duplicate key uk_opening_stock_seq_company_year");
            }
            return seq;
        });
        when(openingStockRepository.existsByOpeningStockNoAndCompanyId(anyString(), any())).thenReturn(false);

        assertEquals("OS-2026-002", service.nextNumber(companyId, LocalDate.of(2026, 12, 26)));
    }

    @Test
    void previewNextNumber_skipsExistingManualNumbers() {
        UUID companyId = UUID.randomUUID();
        Set<String> existingNos = Set.of("OS-2026-001", "OS-2026-002");

        when(sequenceRepository.findByCompanyIdAndDocYear(companyId, 2026)).thenReturn(Optional.empty());
        when(openingStockRepository.existsByOpeningStockNoAndCompanyId(anyString(), any())).thenAnswer(inv -> {
            String no = inv.getArgument(0);
            return existingNos.contains(no);
        });

        assertEquals("OS-2026-003", service.previewNextNumber(companyId, LocalDate.of(2026, 12, 26)));
    }
}
