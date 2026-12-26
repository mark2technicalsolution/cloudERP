package com.erp.inventory.modules.batch.service;

import com.erp.inventory.modules.batch.dto.request.ProductBatchRequest;
import com.erp.inventory.modules.batch.dto.response.ProductBatchResponse;
import com.erp.inventory.modules.batch.entity.ProductBatch;
import com.erp.inventory.modules.batch.mapper.ProductBatchMapper;
import com.erp.inventory.modules.batch.repository.ProductBatchRepository;
import com.erp.inventory.modules.batch.service.serviceImpl.ProductBatchServiceImpl;
import com.erp.inventory.modules.product.entity.Product;
import com.erp.inventory.modules.product.enums.TrackingType;
import com.erp.inventory.modules.product.repository.ProductRepository;
import com.erp.inventory.modules.stock.repository.InventoryStockRepository;
import com.erp.inventory.modules.stock.repository.StockMovementLineRepository;
import com.erp.inventory.modules.openingstock.repository.OpeningStockLineRepository;
import com.erp.inventory.modules.adjustment.repository.StockAdjustmentLineRepository;
import com.erp.inventory.modules.transfer.repository.StockTransferLineRepository;
import com.erp.inventory.modules.reservation.repository.StockReservationRepository;
import com.erp.inventory.modules.valuation.repository.InventoryCostLayerRepository;
import com.erp.inventory.modules.valuation.repository.InventoryValuationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductBatchNameTest {

    @Mock private ProductBatchRepository repository;
    @Mock private ProductBatchMapper mapper;
    @Mock private ProductRepository productRepository;
    @Mock private InventoryStockRepository inventoryStockRepository;
    @Mock private InventoryCostLayerRepository inventoryCostLayerRepository;
    @Mock private StockMovementLineRepository stockMovementLineRepository;
    @Mock private OpeningStockLineRepository openingStockLineRepository;
    @Mock private StockAdjustmentLineRepository stockAdjustmentLineRepository;
    @Mock private StockTransferLineRepository stockTransferLineRepository;
    @Mock private StockReservationRepository stockReservationRepository;
    @Mock private InventoryValuationRepository inventoryValuationRepository;

    @InjectMocks
    private ProductBatchServiceImpl service;

    @Test
    void create_persistsBatchNameAndEnrichesProductHumanId() {
        UUID companyId = UUID.randomUUID();
        UUID productUuid = UUID.randomUUID();
        UUID supplierId = UUID.randomUUID();

        Product product = Product.builder()
                .id(productUuid)
                .productId("pod-26-12-2026-01")
                .productName("Ice Cream Cart")
                .trackingType(TrackingType.BATCH)
                .build();

        ProductBatchRequest req = new ProductBatchRequest();
        req.setProductId(productUuid);
        req.setBatchName("  Cold Bay Batch A  ");
        req.setBatchNumber("BAT-2026-A");
        req.setManufacturingDate(LocalDate.of(2026, 12, 26));
        req.setExpiryDate(LocalDate.of(2027, 12, 26));
        req.setSupplierId(supplierId);

        ProductBatch mappedEntity = ProductBatch.builder()
                .productId(productUuid)
                .batchName("  Cold Bay Batch A  ")
                .supplierId(supplierId)
                .build();

        when(productRepository.findByIdAndCompanyId(productUuid, companyId)).thenReturn(Optional.of(product));
        when(mapper.toEntity(req)).thenReturn(mappedEntity);
        when(repository.existsByBatchNumberAndCompanyId(anyString(), any())).thenReturn(false);
        when(repository.saveAndFlush(any(ProductBatch.class))).thenAnswer(inv -> {
            ProductBatch b = inv.getArgument(0);
            b.setId(UUID.randomUUID());
            return b;
        });
        when(mapper.toResponse(any(ProductBatch.class))).thenAnswer(inv -> {
            ProductBatch b = inv.getArgument(0);
            return ProductBatchResponse.builder()
                    .id(b.getId())
                    .productId(b.getProductId())
                    .batchNumber(b.getBatchNumber())
                    .batchName(b.getBatchName())
                    .build();
        });

        ProductBatchResponse response = service.create(req, companyId);
        assertEquals("Cold Bay Batch A", response.getBatchName());
        assertEquals("pod-26-12-2026-01", response.getProductHumanId());
        assertEquals("Ice Cream Cart", response.getProductName());
    }

    @Test
    void create_handlesBlankBatchNameSafelyAsNull() {
        UUID companyId = UUID.randomUUID();
        UUID productUuid = UUID.randomUUID();

        Product product = Product.builder()
                .id(productUuid)
                .productId("pod-26-12-2026-02")
                .productName("Ice Cream Cart")
                .trackingType(TrackingType.BATCH)
                .build();

        ProductBatchRequest req = new ProductBatchRequest();
        req.setProductId(productUuid);
        req.setBatchName("   ");
        req.setBatchNumber("BAT-2026-B");
        req.setSupplierId(UUID.randomUUID());

        ProductBatch mappedEntity = ProductBatch.builder()
                .productId(productUuid)
                .batchName("   ")
                .build();

        when(productRepository.findByIdAndCompanyId(productUuid, companyId)).thenReturn(Optional.of(product));
        when(mapper.toEntity(req)).thenReturn(mappedEntity);
        when(repository.existsByBatchNumberAndCompanyId(anyString(), any())).thenReturn(false);
        when(repository.saveAndFlush(any(ProductBatch.class))).thenAnswer(inv -> {
            ProductBatch b = inv.getArgument(0);
            b.setId(UUID.randomUUID());
            return b;
        });
        when(mapper.toResponse(any(ProductBatch.class))).thenAnswer(inv -> {
            ProductBatch b = inv.getArgument(0);
            return ProductBatchResponse.builder()
                    .id(b.getId())
                    .productId(b.getProductId())
                    .batchNumber(b.getBatchNumber())
                    .batchName(b.getBatchName())
                    .build();
        });

        ProductBatchResponse response = service.create(req, companyId);
        assertNull(response.getBatchName());
    }
}
