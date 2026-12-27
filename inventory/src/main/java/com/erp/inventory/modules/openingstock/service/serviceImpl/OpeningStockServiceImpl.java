package com.erp.inventory.modules.openingstock.service.serviceImpl;

import com.erp.inventory.common.exception.BusinessValidationException;
import com.erp.inventory.common.exception.ConflictException;
import com.erp.inventory.common.exception.ResourceNotFoundException;
import com.erp.inventory.modules.batch.repository.ProductBatchRepository;
import com.erp.inventory.modules.openingstock.dto.request.OpeningStockRequest;
import com.erp.inventory.modules.openingstock.dto.request.OpeningStockFilterRequest;
import com.erp.inventory.modules.openingstock.dto.response.OpeningStockResponse;
import com.erp.inventory.modules.openingstock.entity.OpeningStock;
import com.erp.inventory.modules.openingstock.entity.OpeningStockLine;
import com.erp.inventory.modules.openingstock.service.OpeningStockNumberGeneratorService;
import com.erp.inventory.modules.openingstock.service.OpeningStockService;
import com.erp.inventory.modules.openingstock.mapper.OpeningStockLineMapper;
import com.erp.inventory.modules.openingstock.mapper.OpeningStockMapper;
import com.erp.inventory.modules.openingstock.repository.OpeningStockRepository;
import com.erp.inventory.modules.openingstock.repository.OpeningStockLineRepository;
import com.erp.inventory.modules.product.enums.TrackingType;
import com.erp.inventory.modules.product.enums.ReferenceType;
import com.erp.inventory.modules.product.repository.ProductRepository;
import com.erp.inventory.modules.stock.entity.StockMovement;
import com.erp.inventory.modules.stock.entity.StockMovementLine;
import com.erp.inventory.modules.stock.repository.StockMovementRepository;
import com.erp.inventory.modules.stock.repository.StockMovementLineRepository;
import com.erp.inventory.modules.stock.service.InventoryStockService;
import com.erp.inventory.modules.valuation.service.InventoryCostLayerService;
import com.erp.inventory.modules.warehouse.repository.WarehouseLocationRepository;
import com.erp.inventory.modules.warehouse.repository.WarehouseRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.math.BigDecimal;
import com.erp.inventory.common.security.CurrentUserContext;
import com.erp.inventory.common.util.TenantUtils;
import com.erp.inventory.modules.workflow.client.WorkflowClient;
import org.springframework.beans.factory.annotation.Autowired;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class OpeningStockServiceImpl implements OpeningStockService {

    private final OpeningStockRepository repository;

    @Autowired(required = false)
    private WorkflowClient workflowClient;
    private final OpeningStockMapper mapper;
    private final WarehouseRepository warehouseRepository;
    private final StockMovementRepository stockMovementRepository;
    private final OpeningStockLineRepository openingStockLineRepository;
    private final StockMovementLineRepository stockMovementLineRepository;
    private final ProductBatchRepository productBatchRepository;
    private final InventoryStockService inventoryStockService;
    private final InventoryCostLayerService inventoryCostLayerService;
    private final ProductRepository productRepository;
    private final WarehouseLocationRepository warehouseLocationRepository;
    private final com.erp.inventory.modules.period.service.InventoryPeriodService inventoryPeriodService;

    @Autowired(required = false)
    private OpeningStockNumberGeneratorService numberGeneratorService;

    @Autowired(required = false)
    private OpeningStockLineMapper lineMapper;

    @Override
    @Transactional(readOnly = true)
    public String getNextDocumentNumber(UUID warehouseId, java.time.LocalDate openingDate, UUID companyId) {
        UUID company = TenantUtils.resolveCompanyIdForQuery(companyId);
        if (numberGeneratorService == null) {
            int year = (openingDate != null ? openingDate : java.time.LocalDate.now()).getYear();
            return String.format("OS-%04d-%03d", year, 1);
        }
        return numberGeneratorService.previewNextNumber(company, openingDate);
    }

    @Override
    public OpeningStockResponse create(OpeningStockRequest request, UUID companyId) {
        UUID company = TenantUtils.resolveCompanyId(companyId);
        log.info("Initiating OpeningStock creation for company: {}", company);

        validateRequest(request);
        java.time.LocalDate effectiveDate = request.getOpeningDate() != null ? request.getOpeningDate() : java.time.LocalDate.now();
        inventoryPeriodService.validateTransactionDate(effectiveDate, company);

        warehouseRepository.findByIdAndCompanyId(request.getWarehouseId(), company)
                .orElseThrow(() -> new BusinessValidationException(
                        "Warehouse not found with id: " + request.getWarehouseId()));

        String resolvedNo;
        boolean shouldAutoGenerate = Boolean.TRUE.equals(request.getAutoGenerateNo())
                || request.getOpeningStockNo() == null
                || request.getOpeningStockNo().isBlank();
        if (shouldAutoGenerate) {
            if (numberGeneratorService != null) {
                resolvedNo = numberGeneratorService.nextNumber(company, effectiveDate);
            } else {
                resolvedNo = String.format("OS-%04d-%03d", effectiveDate.getYear(), 1);
            }
        } else {
            resolvedNo = request.getOpeningStockNo().trim();
            if (repository.existsByOpeningStockNoAndCompanyId(resolvedNo, company)) {
                throw new ConflictException("Duplicate openingStockNo: " + resolvedNo);
            }
        }

        UUID authenticatedUserId = CurrentUserContext.getUserId();
        if (request.getApprovedBy() != null && authenticatedUserId != null
                && !request.getApprovedBy().equals(authenticatedUserId)) {
            throw new BusinessValidationException("Client-supplied approvedBy cannot differ from authenticated user");
        }

        String requestedStatus = request.getStatus() != null && !request.getStatus().isBlank()
                ? request.getStatus().trim().toUpperCase(Locale.ROOT)
                : "APPROVED";
        if (!"DRAFT".equals(requestedStatus) && !"PENDING_APPROVAL".equals(requestedStatus)
                && !"APPROVED".equals(requestedStatus)) {
            throw new BusinessValidationException("Invalid initial status for opening stock: " + requestedStatus);
        }

        // 1. Save OpeningStock (server-derived approval attribution)
        OpeningStock entity = mapper.toEntity(request);
        entity.setOpeningStockNo(resolvedNo);
        entity.setCompanyId(company);
        entity.setStatus(requestedStatus);
        if ("APPROVED".equals(requestedStatus)) {
            entity.setApprovedBy(authenticatedUserId);
            entity.setApprovedAt(LocalDateTime.now());
        } else {
            entity.setApprovedBy(null);
            entity.setApprovedAt(null);
        }
        try {
            entity = repository.saveAndFlush(entity);
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw new ConflictException("Duplicate openingStockNo: " + resolvedNo);
        }

        // 2. Validate and save OpeningStockLines
        List<OpeningStockLine> savedLines = new ArrayList<>();
        for (var lineReq : request.getLines()) {
            var product = productRepository.findByIdAndCompanyId(lineReq.getProductId(), company)
                    .orElseThrow(
                            () -> new BusinessValidationException("Product not found: " + lineReq.getProductId()));

            if (product.getStatus() != com.erp.inventory.modules.product.enums.ProductStatus.ACTIVE) {
                throw new BusinessValidationException("Product is not active: " + lineReq.getProductId());
            }

            var location = warehouseLocationRepository
                    .findByIdAndCompanyId(lineReq.getWarehouseLocationId(), company)
                    .orElseThrow(() -> new BusinessValidationException(
                            "Location not found: " + lineReq.getWarehouseLocationId()));

            if (location.getWarehouseId() == null) {
                throw new BusinessValidationException("Warehouse location is not associated with a warehouse");
            }

            if (!location.getWarehouseId().equals(request.getWarehouseId())) {
                throw new BusinessValidationException("Warehouse location does not belong to the selected warehouse");
            }

            if ((TrackingType.BATCH.equals(product.getTrackingType())
                    || TrackingType.BATCH_AND_SERIAL.equals(product.getTrackingType()))
                    && lineReq.getBatchId() == null) {
                throw new BusinessValidationException("Batch is required for product: " + product.getId());
            }

            if (lineReq.getBatchId() != null) {
                var batch = productBatchRepository.findByIdAndCompanyId(lineReq.getBatchId(), company)
                        .orElseThrow(() -> new BusinessValidationException("Batch not found with id: " + lineReq.getBatchId()));
                if (!batch.getProductId().equals(product.getId())) {
                    throw new BusinessValidationException("Batch does not belong to product: " + product.getId());
                }
            }
            if ((TrackingType.SERIAL.equals(product.getTrackingType())
                    || TrackingType.BATCH_AND_SERIAL.equals(product.getTrackingType()))
                    && lineReq.getSerialId() == null) {
                throw new BusinessValidationException("Serial is required for product: " + product.getId());
            }
            if (lineReq.getQuantity() == null || lineReq.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessValidationException("Quantity must be greater than zero");
            }
            if (lineReq.getUnitCost() == null || lineReq.getUnitCost().compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessValidationException("Unit cost must not be negative");
            }

            OpeningStockLine osLine = OpeningStockLine.builder()
                    .openingStockId(entity.getId())
                    .productId(lineReq.getProductId())
                    .warehouseLocationId(lineReq.getWarehouseLocationId())
                    .batchId(lineReq.getBatchId())
                    .serialId(lineReq.getSerialId())
                    .quantity(lineReq.getQuantity())
                    .unitCost(lineReq.getUnitCost())
                    .totalValue(lineReq.getQuantity().multiply(lineReq.getUnitCost()))
                    .uomId(lineReq.getUomId())
                    .build();
            osLine.setCompanyId(company);
            savedLines.add(openingStockLineRepository.save(osLine));
        }

        // 3. Post to stock only at the APPROVED boundary
        if ("APPROVED".equals(requestedStatus)) {
            postLinesToInventory(entity, savedLines, company);
        }

        OpeningStockResponse response = mapper.toResponse(entity);
        if (response != null && lineMapper != null) {
            response.setLines(lineMapper.toResponseList(savedLines));
        }
        return response;
    }

    @Override
    public void postApprovedOpeningStock(UUID openingStockId, UUID companyId) {
        UUID company = TenantUtils.resolveCompanyId(companyId);
        OpeningStock entity = repository.findByIdAndCompanyId(openingStockId, company)
                .orElseThrow(() -> new ResourceNotFoundException("Opening Stock not found with id: " + openingStockId));

        if ("APPROVED".equalsIgnoreCase(entity.getStatus()) && entity.getStockMovementId() != null) {
            log.info("Opening stock {} already posted, skipping duplicate posting", entity.getOpeningStockNo());
            return;
        }

        entity.setStatus("APPROVED");
        entity.setApprovedAt(LocalDateTime.now());
        UUID currentUserId = CurrentUserContext.getUserId();
        if (currentUserId != null) {
            entity.setApprovedBy(currentUserId);
        }
        entity = repository.save(entity);

        if (entity.getStockMovementId() == null) {
            List<OpeningStockLine> lines = openingStockLineRepository.findAllByOpeningStockIdAndCompanyId(entity.getId(), company);
            postLinesToInventory(entity, lines, company);
        }
    }

    @Override
    public void reversePostedOpeningStock(UUID openingStockId, UUID companyId, String targetStatus) {
        UUID company = TenantUtils.resolveCompanyId(companyId);
        OpeningStock entity = repository.findByIdAndCompanyId(openingStockId, company)
                .orElseThrow(() -> new ResourceNotFoundException("Opening Stock not found with id: " + openingStockId));

        if (entity.getStockMovementId() != null) {
            List<OpeningStockLine> lines = openingStockLineRepository.findAllByOpeningStockIdAndCompanyId(entity.getId(), company);
            for (OpeningStockLine line : lines) {
                inventoryStockService.removeStock(
                        line.getProductId(),
                        entity.getWarehouseId(),
                        line.getWarehouseLocationId(),
                        line.getBatchId(),
                        line.getQuantity(),
                        company
                );
            }
            stockMovementRepository.findById(entity.getStockMovementId()).ifPresent(movement -> {
                movement.setStatus("CANCELLED");
                stockMovementRepository.save(movement);
            });
            entity.setStockMovementId(null);
        }

        entity.setStatus(targetStatus);
        if ("DRAFT".equalsIgnoreCase(targetStatus)) {
            entity.setApprovedBy(null);
            entity.setApprovedAt(null);
        }
        repository.save(entity);
    }

    private void postLinesToInventory(OpeningStock entity, List<OpeningStockLine> lines, UUID company) {
        StockMovement movement = StockMovement.builder()
                .movementNo("MOV-" + System.currentTimeMillis())
                .movementDate(entity.getOpeningDate() != null ? entity.getOpeningDate().atStartOfDay()
                        : LocalDateTime.now())
                .movementType("OPENING")
                .status("APPROVED")
                .referenceType(ReferenceType.OPENING_STOCK)
                .remarks(entity.getRemarks())
                .build();
        movement.setCompanyId(company);
        movement = stockMovementRepository.saveAndFlush(movement);

        BigDecimal totalQty = BigDecimal.ZERO;
        BigDecimal totalVal = BigDecimal.ZERO;

        for (OpeningStockLine line : lines) {
            StockMovementLine smLine = StockMovementLine.builder()
                    .stockMovementId(movement.getId())
                    .productId(line.getProductId())
                    .destinationWarehouseId(entity.getWarehouseId())
                    .destinationLocationId(line.getWarehouseLocationId())
                    .batchId(line.getBatchId())
                    .serialId(line.getSerialId())
                    .quantity(line.getQuantity())
                    .unitCost(line.getUnitCost())
                    .totalCost(line.getQuantity().multiply(line.getUnitCost()))
                    .uomId(line.getUomId())
                    .build();
            smLine.setCompanyId(company);
            stockMovementLineRepository.saveAndFlush(smLine);

            inventoryStockService.addStock(line.getProductId(), entity.getWarehouseId(),
                    line.getWarehouseLocationId(), line.getBatchId(), line.getQuantity(),
                    line.getUnitCost(), company);

            inventoryCostLayerService.processInboundCost(smLine, company);

            totalQty = totalQty.add(line.getQuantity());
            totalVal = totalVal.add(smLine.getTotalCost());
        }

        movement.setTotalQuantity(totalQty);
        movement.setTotalValue(totalVal);
        stockMovementRepository.save(movement);

        entity.setStockMovementId(movement.getId());
        repository.save(entity);

        if (workflowClient != null) {
            java.util.Map<String, Object> payload = new java.util.HashMap<>();
            payload.put("documentId", entity.getId() != null ? entity.getId().toString() : null);
            payload.put("documentNumber", entity.getOpeningStockNo());
            payload.put("warehouseId", entity.getWarehouseId() != null ? entity.getWarehouseId().toString() : null);
            payload.put("stockMovementId", movement.getId() != null ? movement.getId().toString() : null);
            payload.put("quantity", totalQty);
            payload.put("amount", totalVal);
            payload.put("status", entity.getStatus());
            payload.put("createdByName", CurrentUserContext.getUsername());
            workflowClient.publishDomainEvent(
                    company,
                    "OPENING_STOCK_POSTED",
                    "OPENING_STOCK",
                    entity.getId(),
                    entity.getOpeningStockNo(),
                    payload
            );
        }
    }

    @Override
    public OpeningStockResponse getById(UUID id, UUID companyId) {
        UUID company = TenantUtils.resolveCompanyId(companyId);
        var entity = repository.findByIdAndCompanyId(id, company)
                .orElseThrow(() -> new ResourceNotFoundException("Opening Stock not found with id: " + id));
        OpeningStockResponse response = mapper.toResponse(entity);
        if (response != null && lineMapper != null) {
            List<OpeningStockLine> lines = openingStockLineRepository
                    .findAllByOpeningStockIdAndCompanyId(entity.getId(), company);
            response.setLines(lineMapper.toResponseList(lines));
        }
        return response;
    }

    @Override
    public Page<OpeningStockResponse> getAll(OpeningStockFilterRequest filter, Pageable pageable, UUID companyId) {
        UUID company = TenantUtils.resolveCompanyIdForQuery(companyId != null ? companyId : (filter != null ? filter.getCompanyId() : null));
        Specification<OpeningStock> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("companyId"), company));

            if (filter != null) {
                if (filter.getIds() != null && !filter.getIds().isEmpty()) {
                    predicates.add(root.get("id").in(filter.getIds()));
                }
                if (filter.getOpeningStockNo() != null && !filter.getOpeningStockNo().isBlank()) {
                    String pattern = "%" + filter.getOpeningStockNo().trim().toLowerCase(Locale.ROOT) + "%";
                    predicates.add(cb.like(cb.lower(root.get("openingStockNo")), pattern));
                }
                if (filter.getSearchKey() != null && !filter.getSearchKey().isBlank()) {
                    String pattern = "%" + filter.getSearchKey().trim().toLowerCase(Locale.ROOT) + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("openingStockNo")), pattern),
                            cb.like(cb.lower(cb.coalesce(root.get("remarks"), "")), pattern)
                    ));
                }
                if (filter.getWarehouseId() != null) {
                    predicates.add(cb.equal(root.get("warehouseId"), filter.getWarehouseId()));
                }
                if (filter.getStatus() != null && !filter.getStatus().isBlank()) {
                    predicates.add(cb.equal(cb.upper(root.get("status")), filter.getStatus().trim().toUpperCase(Locale.ROOT)));
                }
                if (filter.getOpeningDate() != null) {
                    predicates.add(cb.equal(root.get("openingDate"), filter.getOpeningDate()));
                }
                if (filter.getFromDate() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("openingDate"), filter.getFromDate()));
                }
                if (filter.getToDate() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("openingDate"), filter.getToDate()));
                }
                if (filter.getCreatedFrom() != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), filter.getCreatedFrom()));
                }
                if (filter.getCreatedTo() != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), filter.getCreatedTo()));
                }
                if (filter.getApprovedBy() != null) {
                    predicates.add(cb.equal(root.get("approvedBy"), filter.getApprovedBy()));
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return repository.findAll(spec, pageable).map(mapper::toResponse);
    }

    private void validateRequest(OpeningStockRequest request) {
        if (request == null) {
            throw new BusinessValidationException("Opening stock request is required");
        }
        if (request.getLines() == null || request.getLines().isEmpty()) {
            throw new BusinessValidationException("At least one opening stock line is required");
        }
        if (request.getOpeningDate() != null && request.getApprovedAt() != null) {
            if (request.getApprovedAt().toLocalDate().isBefore(request.getOpeningDate())) {
                throw new BusinessValidationException("Approved at date cannot be before opening date");
            }
        }
    }
}
