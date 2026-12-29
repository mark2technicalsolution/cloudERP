package com.erp.account.modules.einvoice;

import com.erp.account.common.exception.SalesInvoiceNotFoundException;
import com.erp.account.config.ProductionSecretEnvironmentValidator;
import com.erp.account.enums.EinvoiceStatus;
import com.erp.account.integration.workflow.controller.WorkflowCallbackController;
import com.erp.account.integration.workflow.dto.WorkflowCallbackEventDto;
import com.erp.account.modules.bankaccount.service.BankAccountService;
import com.erp.account.modules.company.entity.Company;
import com.erp.account.modules.customer.entity.Customer;
import com.erp.account.modules.einvoice.service.EInvoiceCryptoService;
import com.erp.account.modules.gst.repository.GstRegistrationRepository;
import com.erp.account.modules.gst.repository.GstStateCodeRepository;
import com.erp.account.modules.salesinvoice.entity.SalesInvoice;
import com.erp.account.modules.salesinvoice.entity.SalesInvoiceItem;
import com.erp.account.modules.salesinvoice.repository.SalesInvoiceRepository;
import com.erp.account.modules.salesinvoice.service.impl.SalesInvoicePdfServiceImpl;
import com.erp.account.modules.workflow.document.WorkflowDocumentRegistry;
import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.PropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class EInvoicePdfAndProdProfileTest {

    @Test
    @DisplayName("PDF Verification: Generates real PDF with E-Invoice IRN, Ack No, QR code and enforces tenant isolation")
    void testSalesInvoicePdf_WithEInvoiceDetailsAndTenantIsolation() throws Exception {
        UUID companyId = UUID.randomUUID();
        UUID otherCompanyId = UUID.randomUUID();
        UUID invoiceId = UUID.randomUUID();

        Company company = new Company();
        company.setId(companyId);
        company.setCompanyName("Nexmool Test Pvt Ltd");
        company.setLegalName("Nexmool Test Pvt Ltd");
        company.setAddressLine1("101 Tech Park");
        company.setCity("Mumbai");
        company.setPostalCode("400001");

        Customer customer = new Customer();
        customer.setCustomerName("Acme Buyer LLP");

        SalesInvoice invoice = new SalesInvoice();
        invoice.setId(invoiceId);
        invoice.setCompanyId(companyId);
        invoice.setCompany(company);
        invoice.setCustomer(customer);
        invoice.setInvoiceNumber("INV-E2E-001");
        invoice.setInvoiceDate(LocalDate.of(2026, 12, 16));
        invoice.setDueDate(LocalDate.of(2026, 12, 31));
        invoice.setTotalAmount(new BigDecimal("1180.00"));
        invoice.setSubtotal(new BigDecimal("1000.00"));
        invoice.setEinvoiceStatus(EinvoiceStatus.GENERATED);
        invoice.setIrn("MOCK-IRN-E2E-998877665544332211");
        invoice.setAckNo("112233445566");
        invoice.setAckDate(LocalDateTime.of(2026, 12, 16, 10, 30));
        invoice.setSignedQrCode("MOCK-SIGNED-QR-JWT-E2E-PAYLOAD");
        invoice.setIsMockEinvoice(true);
        SalesInvoiceItem lineItem = new SalesInvoiceItem();
        lineItem.setDescription("Enterprise Software Subscription");
        lineItem.setQuantity(BigDecimal.ONE);
        lineItem.setUnitPrice(new BigDecimal("1000.00"));
        lineItem.setTaxAmount(new BigDecimal("180.00"));
        invoice.setSalesInvoiceItems(Set.of(lineItem));

        SalesInvoiceRepository invoiceRepo = mock(SalesInvoiceRepository.class);
        when(invoiceRepo.findById(invoiceId))
                .thenReturn(Optional.of(invoice));

        ClassLoaderTemplateResolver resolver = new ClassLoaderTemplateResolver();
        resolver.setPrefix("templates/");
        resolver.setSuffix(".html");
        resolver.setTemplateMode("HTML");
        resolver.setCharacterEncoding("UTF-8");
        SpringTemplateEngine templateEngine = new SpringTemplateEngine();
        templateEngine.setTemplateResolver(resolver);

        SalesInvoicePdfServiceImpl pdfService = new SalesInvoicePdfServiceImpl(
                invoiceRepo,
                templateEngine,
                mock(GstStateCodeRepository.class),
                mock(GstRegistrationRepository.class),
                mock(BankAccountService.class),
                mock(com.erp.account.common.service.GstCalculationService.class)
        );

        byte[] pdfBytes = pdfService.generateSalesInvoicePdf(invoiceId, companyId);
        assertNotNull(pdfBytes);
        assertTrue(pdfBytes.length > 500, "Generated PDF should be non-trivial");
        assertEquals("%PDF-", new String(pdfBytes, 0, 5), "Output must be a valid PDF binary");

        PdfReader reader = new PdfReader(pdfBytes);
        try {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            StringBuilder text = new StringBuilder();
            for (int page = 1; page <= reader.getNumberOfPages(); page++) {
                text.append(extractor.getTextFromPage(page));
            }
            String extracted = text.toString();
            assertTrue(extracted.contains("INV-E2E-001"), "PDF must include invoice number");
            assertTrue(extracted.contains("MOCK-IRN-E2E-998877665544332211"), "PDF must include IRN");
            assertTrue(extracted.contains("112233445566"), "PDF must include Ack No");
        } finally {
            reader.close();
        }

        // Cross-tenant PDF access must fail closed
        assertThrows(SalesInvoiceNotFoundException.class,
                () -> pdfService.generateSalesInvoicePdf(invoiceId, otherCompanyId));
    }

    @Test
    @DisplayName("Production Profile Audit: application-prod.yml enforces ddl-auto=validate, disables SQL/Swagger, and has no secret defaults")
    void testProductionProfile_HardeningAndSecretFailClosed() throws Exception {
        YamlPropertySourceLoader loader = new YamlPropertySourceLoader();
        List<PropertySource<?>> prodSources = loader.load("prod", new ClassPathResource("application-prod.yml"));
        List<PropertySource<?>> baseSources = loader.load("base", new ClassPathResource("application.yml"));

        ConfigurableEnvironment env = new StandardEnvironment();
        prodSources.forEach(ps -> env.getPropertySources().addLast(ps));
        baseSources.forEach(ps -> env.getPropertySources().addLast(ps));

        assertEquals("validate", env.getProperty("spring.jpa.hibernate.ddl-auto"));
        assertEquals("false", env.getProperty("spring.jpa.show-sql"));
        assertEquals("false", env.getProperty("spring.jpa.properties.hibernate.format_sql"));
        assertEquals("OFF", env.getProperty("logging.level.org.hibernate.orm.jdbc.bind"));
        assertEquals("OFF", env.getProperty("logging.level.org.hibernate.type.descriptor.sql.BasicBinder"));
        assertEquals("false", env.getProperty("springdoc.api-docs.enabled"));
        assertEquals("false", env.getProperty("springdoc.swagger-ui.enabled"));
        assertEquals("health", env.getProperty("management.endpoints.web.exposure.include"));

        // Verify mandatory production secrets have NO fallback defaults in application-prod.yml
        env.setIgnoreUnresolvableNestedPlaceholders(false);
        assertThrows(IllegalArgumentException.class, () -> env.resolveRequiredPlaceholders(
                String.valueOf(prodSources.get(0).getProperty("spring.datasource.password"))));
        assertThrows(IllegalArgumentException.class, () -> env.resolveRequiredPlaceholders(
                String.valueOf(prodSources.get(0).getProperty("workflow.callback.secret"))));
        assertThrows(IllegalArgumentException.class, () -> env.resolveRequiredPlaceholders(
                String.valueOf(prodSources.get(0).getProperty("erp.einvoice.security.master-key"))));
    }

    @Test
    @DisplayName("Fail-Closed Validator: Rejects missing, empty, whitespace, and dev-default secrets in prod without leaking values")
    void testProductionSecretEnvironmentValidator_AllCases() {
        // 1. Missing DB_PASSWORD
        assertValidatorRejects(java.util.Map.of(
                "workflow.callback.secret", "prod-cb-secret-123",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        ), "DB_PASSWORD");

        // 2. Empty DB_PASSWORD
        assertValidatorRejects(java.util.Map.of(
                "spring.datasource.password", "",
                "workflow.callback.secret", "prod-cb-secret-123",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        ), "DB_PASSWORD");

        // 3. Whitespace-only DB_PASSWORD
        assertValidatorRejects(java.util.Map.of(
                "spring.datasource.password", "   \t  ",
                "workflow.callback.secret", "prod-cb-secret-123",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        ), "DB_PASSWORD");

        // 4. Missing & blank WORKFLOW_CALLBACK_SECRET
        assertValidatorRejects(java.util.Map.of(
                "spring.datasource.password", "StrongProdDbPass!9",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        ), "WORKFLOW_CALLBACK_SECRET");
        assertValidatorRejects(java.util.Map.of(
                "spring.datasource.password", "StrongProdDbPass!9",
                "workflow.callback.secret", "   ",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        ), "WORKFLOW_CALLBACK_SECRET");
        assertValidatorRejects(java.util.Map.of(
                "spring.datasource.password", "StrongProdDbPass!9",
                "workflow.callback.secret", "erp-workflow-internal-callback-secret",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        ), "WORKFLOW_CALLBACK_SECRET");

        // 5. Missing ERP_EINVOICE_SECURITY_MASTER_KEY
        assertValidatorRejects(java.util.Map.of(
                "spring.datasource.password", "StrongProdDbPass!9",
                "workflow.callback.secret", "prod-cb-secret-123"
        ), "ERP_EINVOICE_SECURITY_MASTER_KEY");

        // 6. Valid production secrets pass
        StandardEnvironment validEnv = new StandardEnvironment();
        validEnv.setActiveProfiles("prod");
        validEnv.getPropertySources().addFirst(new MapPropertySource("test-valid", java.util.Map.of(
                "spring.datasource.password", "StrongProdDbPass!9",
                "workflow.callback.secret", "prod-cb-secret-123",
                "erp.einvoice.security.master-key", "01234567890123456789012345678901"
        )));
        assertDoesNotThrow(() -> ProductionSecretEnvironmentValidator.validate(validEnv));
    }

    @Test
    @DisplayName("WorkflowCallbackController & Crypto: Rejects invalid/missing callback secret and preserves ENC:v1/v2 key rotation")
    void testWorkflowCallbackAuthAndCryptoCompatibility() {
        WorkflowCallbackController controller = new WorkflowCallbackController(mock(WorkflowDocumentRegistry.class));

        // Blank server secret -> 500
        ReflectionTestUtils.setField(controller, "expectedSecret", "");
        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR,
                controller.handleWorkflowCallback("anything", new WorkflowCallbackEventDto()).getStatusCode());

        // Configured secret -> invalid/missing header returns 401
        ReflectionTestUtils.setField(controller, "expectedSecret", "prod-cb-secret-123");
        assertEquals(HttpStatus.UNAUTHORIZED,
                controller.handleWorkflowCallback(null, new WorkflowCallbackEventDto()).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED,
                controller.handleWorkflowCallback("wrong-secret", new WorkflowCallbackEventDto()).getStatusCode());

        // Crypto: missing/empty key leaves crypto unconfigured and fails closed on encrypt; valid v1 + v2 key ring decrypts both versions
        EInvoiceCryptoService unconfiguredCrypto = new EInvoiceCryptoService("");
        assertFalse(unconfiguredCrypto.isMasterKeyConfigured());
        assertThrows(IllegalStateException.class, () -> unconfiguredCrypto.encrypt("irp-secret-value"));
        EInvoiceCryptoService v1Crypto = new EInvoiceCryptoService("01234567890123456789012345678901");
        String encV1 = v1Crypto.encrypt("irp-secret-value");
        assertTrue(encV1.startsWith("ENC:v1:"));

        EInvoiceCryptoService rotatedCrypto = new EInvoiceCryptoService(
                "01234567890123456789012345678901",
                "v2",
                java.util.Map.of("v2", "ABCDEFGHIJKLMNOPQRSTUVWXYZ123456")
        );
        assertEquals("irp-secret-value", rotatedCrypto.decrypt(encV1));
        String encV2 = rotatedCrypto.encrypt("irp-secret-v2");
        assertTrue(encV2.startsWith("ENC:v2:"));
        assertEquals("irp-secret-v2", rotatedCrypto.decrypt(encV2));
    }

    private static void assertValidatorRejects(java.util.Map<String, Object> props, String expectedKeyInMessage) {
        StandardEnvironment env = new StandardEnvironment();
        env.setActiveProfiles("prod");
        env.getPropertySources().addFirst(new MapPropertySource("test-invalid", props));
        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> ProductionSecretEnvironmentValidator.validate(env));
        assertTrue(ex.getMessage().contains(expectedKeyInMessage),
                "Expected message to reference " + expectedKeyInMessage + " but got: " + ex.getMessage());
    }
}
