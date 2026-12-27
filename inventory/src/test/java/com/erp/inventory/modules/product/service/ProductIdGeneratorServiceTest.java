package com.erp.inventory.modules.product.service;

import com.erp.inventory.modules.product.entity.Product;
import com.erp.inventory.modules.product.entity.ProductIdSequence;
import com.erp.inventory.modules.product.repository.ProductIdSequenceRepository;
import com.erp.inventory.modules.product.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductIdGeneratorServiceTest {

    @Mock
    private ProductIdSequenceRepository sequenceRepository;

    @Mock
    private ProductRepository productRepository;

    private ProductIdGeneratorService service;

    @BeforeEach
    void setUp() {
        service = new ProductIdGeneratorService(sequenceRepository, productRepository);
        ReflectionTestUtils.setField(service, "prefix", "pod");
        ReflectionTestUtils.setField(service, "uppercase", false);
    }

    @Test
    void nextProductId_formatsPodDdMmYyyyNn_andIncrementsDailyPerCompany() {
        Map<String, ProductIdSequence> store = new ConcurrentHashMap<>();
        when(sequenceRepository.findByCompanyIdAndSeqDateForUpdate(any(), any())).thenAnswer(inv -> {
            UUID cid = inv.getArgument(0);
            LocalDate d = inv.getArgument(1);
            return Optional.ofNullable(store.get(cid + ":" + d));
        });
        when(sequenceRepository.saveAndFlush(any(ProductIdSequence.class))).thenAnswer(inv -> {
            ProductIdSequence seq = inv.getArgument(0);
            if (seq.getId() == null) seq.setId(UUID.randomUUID());
            store.put(seq.getCompanyId() + ":" + seq.getSeqDate(), seq);
            return seq;
        });
        when(productRepository.existsByProductIdIgnoreCaseAndCompanyId(anyString(), any())).thenReturn(false);

        UUID companyA = UUID.randomUUID();
        UUID companyB = UUID.randomUUID();
        LocalDate dec26 = LocalDate.of(2026, 12, 26);
        LocalDate dec27 = LocalDate.of(2026, 12, 27);

        assertEquals("pod-26-12-2026-01", service.nextProductId(companyA, dec26));
        assertEquals("pod-26-12-2026-02", service.nextProductId(companyA, dec26));
        assertEquals("pod-26-12-2026-01", service.nextProductId(companyB, dec26));
        assertEquals("pod-27-12-2026-01", service.nextProductId(companyA, dec27));
    }

    @Test
    void nextProductId_retriesOnConcurrentFirstInsertCollision() {
        UUID companyId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 26);
        ProductIdSequence existing = ProductIdSequence.builder()
                .id(UUID.randomUUID())
                .companyId(companyId)
                .seqDate(date)
                .lastSeq(1)
                .build();

        AtomicInteger findCalls = new AtomicInteger(0);
        when(sequenceRepository.findByCompanyIdAndSeqDateForUpdate(companyId, date)).thenAnswer(inv -> {
            if (findCalls.incrementAndGet() == 1) {
                return Optional.empty();
            }
            return Optional.of(existing);
        });
        when(sequenceRepository.saveAndFlush(any(ProductIdSequence.class))).thenAnswer(inv -> {
            ProductIdSequence seq = inv.getArgument(0);
            if (seq.getId() == null) {
                throw new DataIntegrityViolationException("duplicate key uk_product_id_seq_company_date");
            }
            return seq;
        });
        when(productRepository.existsByProductIdIgnoreCaseAndCompanyId(anyString(), any())).thenReturn(false);

        String generated = service.nextProductId(companyId, date);
        assertEquals("pod-26-12-2026-02", generated);
    }

    @Test
    void formatProductId_supportsConfigurablePrefixAndUppercase() {
        ReflectionTestUtils.setField(service, "prefix", "PRD");
        ReflectionTestUtils.setField(service, "uppercase", true);

        String formatted = service.formatProductId(LocalDate.of(2026, 12, 26), 7);
        assertEquals("PRD-26-12-2026-07", formatted);
    }
}
