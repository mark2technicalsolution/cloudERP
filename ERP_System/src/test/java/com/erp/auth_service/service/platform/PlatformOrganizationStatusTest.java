package com.erp.auth_service.service.platform;

import com.erp.auth_service.controller.platform.PlatformOrganizationController;
import com.erp.auth_service.dto.platform.PlatformOrganizationSummaryResponse;
import com.erp.auth_service.exception.GlobalExceptionHandler;
import com.erp.auth_service.exception.ResourceNotFoundException;
import com.erp.auth_service.model.Organization;
import com.erp.auth_service.repository.*;
import com.erp.auth_service.utility.AccessMode;
import com.erp.auth_service.utility.OrganizationStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class PlatformOrganizationStatusTest {

    @Mock
    private OrganizationRepository organizationRepository;
    @Mock
    private OrganizationMemberRepository organizationMemberRepository;
    @Mock
    private MemberCompanyAccessRepository memberCompanyAccessRepository;
    @Mock
    private CompanyRepository companyRepository;
    @Mock
    private CompanyModuleRepository companyModuleRepository;
    @Mock
    private OrganizationModuleRepository organizationModuleRepository;
    @Mock
    private SubscriptionRepository subscriptionRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private InvoiceRepository invoiceRepository;

    private PlatformOrganizationService service;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        service = new PlatformOrganizationService(
                organizationRepository,
                organizationMemberRepository,
                memberCompanyAccessRepository,
                companyRepository,
                companyModuleRepository,
                organizationModuleRepository,
                subscriptionRepository,
                paymentRepository,
                invoiceRepository
        );
        PlatformOrganizationController controller = new PlatformOrganizationController(service);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void patchStatus_suspendsOrganization_andReturns200() throws Exception {
        UUID orgId = UUID.fromString("a0db5296-d025-47a9-8f1e-3cf2cde8eba8");
        Organization org = Organization.builder()
                .id(orgId)
                .organizationCode("KASERA")
                .legalName("Kasera")
                .displayName("Kasera")
                .status(OrganizationStatus.ACTIVE)
                .accessMode(AccessMode.FULL)
                .build();

        when(organizationRepository.findById(orgId)).thenReturn(Optional.of(org));
        when(organizationRepository.save(any(Organization.class))).thenAnswer(inv -> inv.getArgument(0));
        when(organizationMemberRepository.countByOrganization_Id(orgId)).thenReturn(3L);
        when(companyRepository.countByOrganization_Id(orgId)).thenReturn(1L);
        when(subscriptionRepository.findEffectiveByOrganizationId(orgId)).thenReturn(Optional.empty());

        mockMvc.perform(patch("/api/sso/admin/organizations/{id}/status", orgId)
                        .param("status", "SUSPENDED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(orgId.toString()))
                .andExpect(jsonPath("$.data.status").value("SUSPENDED"));

        assertEquals(OrganizationStatus.SUSPENDED, org.getStatus());
    }

    @Test
    void updateOrganizationStatus_throwsNotFoundWhenMissing() {
        UUID missingId = UUID.randomUUID();
        when(organizationRepository.findById(missingId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> service.updateOrganizationStatus(missingId, OrganizationStatus.SUSPENDED));
    }

    @Test
    void updateOrganizationStatus_reactivatesOrganization() {
        UUID orgId = UUID.randomUUID();
        Organization org = Organization.builder()
                .id(orgId)
                .organizationCode("TEST")
                .legalName("Test")
                .displayName("Test")
                .status(OrganizationStatus.SUSPENDED)
                .accessMode(AccessMode.FULL)
                .build();

        when(organizationRepository.findById(orgId)).thenReturn(Optional.of(org));
        when(organizationRepository.save(any(Organization.class))).thenAnswer(inv -> inv.getArgument(0));
        when(organizationMemberRepository.countByOrganization_Id(orgId)).thenReturn(1L);
        when(companyRepository.countByOrganization_Id(orgId)).thenReturn(1L);
        when(subscriptionRepository.findEffectiveByOrganizationId(orgId)).thenReturn(Optional.empty());

        PlatformOrganizationSummaryResponse response = service.updateOrganizationStatus(orgId, OrganizationStatus.ACTIVE);
        assertEquals(OrganizationStatus.ACTIVE, response.getStatus());
    }
}
