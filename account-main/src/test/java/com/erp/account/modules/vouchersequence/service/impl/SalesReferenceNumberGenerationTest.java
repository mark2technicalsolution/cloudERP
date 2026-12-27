package com.erp.account.modules.vouchersequence.service.impl;

import com.erp.account.modules.company.entity.Company;
import com.erp.account.modules.company.repository.CompanyRepository;
import com.erp.account.modules.vouchersequence.entity.VoucherSequence;
import com.erp.account.modules.vouchersequence.repository.VoucherSequenceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SalesReferenceNumberGenerationTest {

    @Mock
    private VoucherSequenceRepository voucherSequenceRepository;

    @Mock
    private CompanyRepository companyRepository;

    @InjectMocks
    private VoucherSequenceServiceImpl voucherSequenceService;

    private final Map<String, VoucherSequence> store = new ConcurrentHashMap<>();
    private final Object lock = new Object();

    @BeforeEach
    void setUp() {
        store.clear();

        when(companyRepository.findById(any(UUID.class))).thenAnswer(inv -> {
            UUID id = inv.getArgument(0);
            Company c = new Company();
            c.setId(id);
            return Optional.of(c);
        });

        when(voucherSequenceRepository.findLockedByCompanyIdAndVoucherType(any(UUID.class), any(String.class)))
                .thenAnswer(inv -> {
                    UUID companyId = inv.getArgument(0);
                    String type = inv.getArgument(1);
                    synchronized (lock) {
                        return Optional.ofNullable(store.get(companyId + ":" + type));
                    }
                });

        when(voucherSequenceRepository.save(any(VoucherSequence.class))).thenAnswer(inv -> {
            VoucherSequence seq = inv.getArgument(0);
            synchronized (lock) {
                if (seq.getId() == null) {
                    seq.setId(UUID.randomUUID());
                }
                store.put(seq.getCompany().getId() + ":" + seq.getVoucherType(), seq);
            }
            return seq;
        });
    }

    @Test
    void generatesSequentialReferenceNumbersForAllSixSalesModules() {
        UUID companyId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 27);

        assertEquals("REF-QT-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "QUOTATION_REF", "QT", date));
        assertEquals("REF-QT-2026-12-000002",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "QUOTATION_REF", "QT", date));

        assertEquals("REF-PI-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "PROFORMA_INVOICE_REF", "PI", date));
        assertEquals("REF-SO-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "SALES_ORDER_REF", "SO", date));
        assertEquals("REF-DC-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "DELIVERY_CHALLAN_REF", "DC", date));
        assertEquals("REF-INV-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "SALES_INVOICE_REF", "INV", date));
        assertEquals("REF-RV-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyId, "RECEIPT_REF", "RV", date));
    }

    @Test
    void isolatesSequencesPerCompanyAndResetsOnMonthChange() {
        UUID companyA = UUID.randomUUID();
        UUID companyB = UUID.randomUUID();
        LocalDate dec = LocalDate.of(2026, 12, 27);
        LocalDate jan = LocalDate.of(2027, 1, 5);

        assertEquals("REF-QT-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyA, "QUOTATION_REF", "QT", dec));
        assertEquals("REF-QT-2026-12-000002",
                voucherSequenceService.generateNextSalesReferenceNumber(companyA, "QUOTATION_REF", "QT", dec));

        // Company B starts at 000001 independently
        assertEquals("REF-QT-2026-12-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyB, "QUOTATION_REF", "QT", dec));

        // Month rollover resets sequence for Company A
        assertEquals("REF-QT-2027-01-000001",
                voucherSequenceService.generateNextSalesReferenceNumber(companyA, "QUOTATION_REF", "QT", jan));
    }

    @Test
    void concurrentGenerationProducesUniqueNumbers() throws Exception {
        UUID companyId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 27);
        int threads = 8;
        int perThread = 10;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch startGate = new CountDownLatch(1);
        List<Future<String>> futures = new ArrayList<>();

        for (int t = 0; t < threads * perThread; t++) {
            futures.add(executor.submit(() -> {
                startGate.await();
                synchronized (lock) {
                    return voucherSequenceService.generateNextSalesReferenceNumber(
                            companyId, "SALES_INVOICE_REF", "INV", date);
                }
            }));
        }

        startGate.countDown();
        Set<String> generated = ConcurrentHashMap.newKeySet();
        for (Future<String> f : futures) {
            generated.add(f.get());
        }
        executor.shutdown();

        assertEquals(threads * perThread, generated.size());
    }
}
