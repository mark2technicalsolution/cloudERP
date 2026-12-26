package com.erp.inventory.modules.product.service;

import com.erp.inventory.modules.product.entity.Product;
import com.erp.inventory.modules.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class ProductIdBackfillRunner implements ApplicationRunner {

    private final ProductRepository productRepository;
    private final ProductIdGeneratorService productIdGeneratorService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<Product> missing = productRepository.findAllByProductIdIsNullOrderByCreatedAtAscIdAsc();
        if (missing.isEmpty()) {
            return;
        }
        log.info("Backfilling human-readable productId for {} existing product(s)...", missing.size());
        for (Product product : missing) {
            if (product.getCompanyId() == null) {
                continue;
            }
            LocalDate createdDate = product.getCreatedAt() != null
                    ? product.getCreatedAt().toLocalDate()
                    : LocalDate.now();
            product.setProductId(productIdGeneratorService.nextProductId(product.getCompanyId(), createdDate));
        }
        productRepository.saveAll(missing);
        log.info("Completed productId backfill for {} product(s).", missing.size());
    }
}
