package com.erp.auth_service.service.impl;

import com.erp.auth_service.controller.CompanyController;
import com.erp.auth_service.dto.response.CompanyResponse;
import com.erp.auth_service.exception.GlobalExceptionHandler;
import com.erp.auth_service.mapper.CompanyMapper;
import com.erp.auth_service.model.Company;
import com.erp.auth_service.model.Organization;
import com.erp.auth_service.repository.*;
import com.erp.auth_service.security.PlatformAdminPrincipal;
import com.erp.auth_service.security.RequestContext;
import com.erp.auth_service.service.AuthorizationService;
import com.erp.auth_service.service.CloudinaryService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.client.RestClient;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class CompanyDeleteTest {

    @Mock private CompanyRepository companyRepository;
    @Mock private CompanyMapper companyMapper;
    @Mock private RestClient.Builder restClientBuilder;
    @Mock private CloudinaryService cloudinaryService;
    @Mock private AuthorizationService authorizationService;
    @Mock private OrganizationRepository organizationRepository;
    @Mock private SubscriptionRepository subscriptionRepository;
    @Mock private OrganizationMemberRepository organizationMemberRepository;
    @Mock private MemberCompanyAccessRepository memberCompanyAccessRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private UserRoleRepository userRoleRepository;

    @InjectMocks
    private CompanyServiceImpl companyService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        PlatformAdminPrincipal principal = PlatformAdminPrincipal.builder()
                .adminId(UUID.randomUUID())
                .email("admin@mark2.in")
                .authorities(List.of(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN")))
                .build();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_SUPER_ADMIN"))));

        CompanyController controller = new CompanyController(companyService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        RequestContext.clear();
    }

    @Test
    void deleteCompany_softDeletesRow_andSubsequentGetExcludesIt() throws Exception {
        UUID companyId = UUID.randomUUID();
        Organization org = Organization.builder().id(UUID.randomUUID()).organizationCode("KASERA").build();
        Company company = Company.builder()
                .id(companyId)
                .companyCode("KASERA01")
                .companyName("Kasera")
                .organization(org)
                .active(true)
                .deleted(false)
                .build();

        doNothing().when(authorizationService).requireWriteAccess();
        when(companyRepository.findByIdAndDeletedFalse(companyId)).thenReturn(Optional.of(company));
        when(companyRepository.softDeleteById(eq(companyId), any(LocalDateTime.class))).thenAnswer(inv -> {
            company.setDeleted(true);
            company.setActive(false);
            return 1;
        });
        when(companyRepository.findCompanies(isNull(), isNull(), any(Pageable.class)))
                .thenAnswer(inv -> {
                    List<Company> visible = Boolean.TRUE.equals(company.getDeleted()) ? List.of() : List.of(company);
                    return new PageImpl<>(visible);
                });
        when(companyMapper.toCompanyResponseList(any())).thenAnswer(inv -> {
            List<Company> list = inv.getArgument(0);
            return list.stream()
                    .map(c -> CompanyResponse.builder().id(c.getId()).companyName(c.getCompanyName()).build())
                    .toList();
        });

        mockMvc.perform(delete("/api/sso/company/{id}", companyId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.deleted").value(true))
                .andExpect(jsonPath("$.data.id").value(companyId.toString()));

        mockMvc.perform(get("/api/sso/company")
                        .param("page", "1")
                        .param("pageSize", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.companies.length()").value(0));
    }

    @Test
    void deleteCompany_returns404WhenZeroRowsAffected() throws Exception {
        UUID companyId = UUID.randomUUID();
        Company company = Company.builder()
                .id(companyId)
                .companyCode("KASERA01")
                .companyName("Kasera")
                .active(true)
                .deleted(false)
                .build();

        doNothing().when(authorizationService).requireWriteAccess();
        when(companyRepository.findByIdAndDeletedFalse(companyId)).thenReturn(Optional.of(company));
        when(companyRepository.softDeleteById(eq(companyId), any(LocalDateTime.class))).thenReturn(0);

        mockMvc.perform(delete("/api/sso/company/{id}", companyId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }
}
