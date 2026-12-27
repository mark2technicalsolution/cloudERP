package com.erp.crm.modules.activity.service.serviceImpl;

import com.erp.crm.common.security.CurrentUserContext;
import com.erp.crm.common.util.TenantUtils;
import com.erp.crm.modules.account.entity.CrmAccount;
import com.erp.crm.modules.account.entity.CrmContact;
import com.erp.crm.modules.account.repository.CrmAccountRepository;
import com.erp.crm.modules.account.repository.CrmContactRepository;
import com.erp.crm.modules.activity.dto.request.ActivityRequest;
import com.erp.crm.modules.activity.dto.response.ActivityResponse;
import com.erp.crm.modules.activity.entity.CrmActivity;
import com.erp.crm.modules.activity.repository.CrmActivityRepository;
import com.erp.crm.modules.activity.service.CrmActivityService;
import com.erp.crm.modules.lead.entity.CrmLead;
import com.erp.crm.modules.lead.repository.CrmLeadRepository;
import com.erp.crm.modules.pipeline.entity.CrmOpportunity;
import com.erp.crm.modules.pipeline.repository.CrmOpportunityRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CrmActivityServiceImpl implements CrmActivityService {

    private final CrmActivityRepository activityRepository;

    @Autowired(required = false)
    private CrmOpportunityRepository opportunityRepository;

    @Autowired(required = false)
    private CrmLeadRepository leadRepository;

    @Autowired(required = false)
    private CrmAccountRepository accountRepository;

    @Autowired(required = false)
    private CrmContactRepository contactRepository;

    private static final UUID SYSTEM_USER_FALLBACK = UUID.fromString("00000000-0000-0000-0000-000000000000");

    @Override
    public ActivityResponse logActivity(ActivityRequest request, UUID requestCompanyId) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        String rawEntityType = (request.getEntityType() != null && !request.getEntityType().isBlank())
                ? request.getEntityType()
                : request.getRelatedEntityType();
        UUID resolvedEntityId = request.getEntityId() != null ? request.getEntityId() : request.getRelatedEntityId();
        if (rawEntityType == null || rawEntityType.isBlank()) {
            throw new IllegalArgumentException("Entity type is required");
        }
        if (resolvedEntityId == null) {
            throw new IllegalArgumentException("Entity ID is required");
        }

        String normalizedEntityType = rawEntityType.trim().toUpperCase();
        String normalizedActivityType = request.getActivityType().trim().toUpperCase();
        String resolvedDesc = (request.getDescription() != null && !request.getDescription().isBlank())
                ? request.getDescription()
                : request.getNotes();
        UUID performedBy = request.getPerformedByUserId() != null
                ? request.getPerformedByUserId()
                : TenantUtils.getCurrentUserId();
        if (performedBy == null || Boolean.TRUE.equals(request.getIsAutomated())) {
            performedBy = SYSTEM_USER_FALLBACK;
        }

        String resolvedPerformerName = request.getPerformedByName();
        if (resolvedPerformerName == null || resolvedPerformerName.isBlank()) {
            resolvedPerformerName = CurrentUserContext.getUserFullName();
        }
        if (resolvedPerformerName == null || resolvedPerformerName.isBlank()) {
            resolvedPerformerName = CurrentUserContext.getUsername();
        }
        if (Boolean.TRUE.equals(request.getIsAutomated()) && (resolvedPerformerName == null || resolvedPerformerName.isBlank())) {
            resolvedPerformerName = "System Automation";
        }

        String resolvedOutcome = (request.getCallOutcome() != null && !request.getCallOutcome().isBlank())
                ? request.getCallOutcome().trim().toUpperCase()
                : (request.getOutcome() != null && !request.getOutcome().isBlank()
                        ? request.getOutcome().trim().toUpperCase()
                        : null);

        Integer durationSeconds = request.getDurationSeconds() != null && request.getDurationSeconds() >= 0
                ? request.getDurationSeconds()
                : null;
        Integer durationMinutes = request.getDurationMinutes() != null && request.getDurationMinutes() >= 0
                ? request.getDurationMinutes()
                : (durationSeconds != null && durationSeconds > 0
                        ? Math.max(1, (durationSeconds + 59) / 60)
                        : null);

        LocalDateTime activityTimestamp = request.getActivityAt() != null ? request.getActivityAt() : LocalDateTime.now();

        log.info("Logging CRM Activity: {} for {}/{} (duration={}m, outcome={}, by={})",
                normalizedActivityType, normalizedEntityType, resolvedEntityId,
                durationMinutes, resolvedOutcome, resolvedPerformerName);

        CrmActivity activity = CrmActivity.builder()
                .entityType(normalizedEntityType)
                .entityId(resolvedEntityId)
                .activityType(normalizedActivityType)
                .subject(request.getSubject())
                .description(resolvedDesc)
                .activityAt(activityTimestamp)
                .performedByUserId(performedBy)
                .performedByName(resolvedPerformerName)
                .durationMinutes(durationMinutes)
                .durationSeconds(durationSeconds)
                .callOutcome(resolvedOutcome)
                .build();
        activity.setCompanyId(companyId);

        CrmActivity saved = activityRepository.save(activity);

        // Update Lead lastContactedAt & optional nextFollowUpDate when logging a CALL or outreach
        if ("LEAD".equals(normalizedEntityType) && leadRepository != null
                && ("CALL".equals(normalizedActivityType) || "EMAIL".equals(normalizedActivityType)
                        || "MEETING".equals(normalizedActivityType))) {
            leadRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, resolvedEntityId)
                    .ifPresent(lead -> {
                        lead.setLastContactedAt(activityTimestamp);
                        if (request.getNextFollowUpDate() != null) {
                            lead.setNextFollowUpDate(request.getNextFollowUpDate());
                        }
                        leadRepository.save(lead);
                    });
        }

        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ActivityResponse> getTimeline(String entityType, UUID entityId, UUID requestCompanyId) {
        return getActivities(entityType, entityId, null, requestCompanyId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ActivityResponse> getActivities(String entityType, UUID entityId, String activityType, UUID requestCompanyId) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);

        boolean hasEntityType = entityType != null && !entityType.isBlank();
        boolean hasEntityId = entityId != null;
        boolean hasType = activityType != null && !activityType.isBlank();

        List<CrmActivity> activities;
        if (hasEntityType && hasEntityId && hasType) {
            activities = activityRepository.findByCompanyIdAndEntityTypeAndEntityIdAndActivityTypeAndIsDeletedFalseOrderByActivityAtDesc(
                    companyId, entityType.trim().toUpperCase(), entityId, activityType.trim().toUpperCase());
        } else if (hasEntityType && hasEntityId) {
            activities = activityRepository.findByCompanyIdAndEntityTypeAndEntityIdAndIsDeletedFalseOrderByActivityAtDesc(
                    companyId, entityType.trim().toUpperCase(), entityId);
        } else if (hasEntityType && hasType) {
            activities = activityRepository.findByCompanyIdAndEntityTypeAndActivityTypeAndIsDeletedFalseOrderByActivityAtDesc(
                    companyId, entityType.trim().toUpperCase(), activityType.trim().toUpperCase());
        } else if (hasEntityType) {
            activities = activityRepository.findByCompanyIdAndEntityTypeAndIsDeletedFalseOrderByActivityAtDesc(
                    companyId, entityType.trim().toUpperCase());
        } else if (hasType) {
            activities = activityRepository.findByCompanyIdAndActivityTypeAndIsDeletedFalseOrderByActivityAtDesc(
                    companyId, activityType.trim().toUpperCase());
        } else {
            activities = activityRepository.findByCompanyIdAndIsDeletedFalseOrderByActivityAtDesc(companyId);
        }

        return enrichResponses(activities);
    }

    private ActivityResponse mapToResponse(CrmActivity a) {
        if (a == null) {
            return null;
        }
        return enrichResponses(List.of(a)).get(0);
    }

    private List<ActivityResponse> enrichResponses(List<CrmActivity> activities) {
        if (activities == null || activities.isEmpty()) {
            return Collections.emptyList();
        }

        Set<UUID> oppIds = new HashSet<>();
        Set<UUID> leadIds = new HashSet<>();
        Set<UUID> accountIds = new HashSet<>();
        Set<UUID> contactIds = new HashSet<>();

        for (CrmActivity a : activities) {
            if (a.getEntityId() == null || a.getEntityType() == null) continue;
            switch (a.getEntityType().trim().toUpperCase()) {
                case "OPPORTUNITY" -> oppIds.add(a.getEntityId());
                case "LEAD" -> leadIds.add(a.getEntityId());
                case "ACCOUNT" -> accountIds.add(a.getEntityId());
                case "CONTACT" -> contactIds.add(a.getEntityId());
                default -> { }
            }
        }

        Map<UUID, CrmOpportunity> oppMap = new HashMap<>();
        if (!oppIds.isEmpty() && opportunityRepository != null) {
            opportunityRepository.findAllById(oppIds).forEach(o -> oppMap.put(o.getId(), o));
        }

        Map<UUID, CrmLead> leadMap = new HashMap<>();
        if (!leadIds.isEmpty() && leadRepository != null) {
            leadRepository.findAllById(leadIds).forEach(l -> leadMap.put(l.getId(), l));
        }

        Map<UUID, CrmAccount> accountMap = new HashMap<>();
        if (!accountIds.isEmpty() && accountRepository != null) {
            accountRepository.findAllById(accountIds).forEach(acc -> accountMap.put(acc.getId(), acc));
        }

        Map<UUID, CrmContact> contactMap = new HashMap<>();
        if (!contactIds.isEmpty() && contactRepository != null) {
            contactRepository.findAllById(contactIds).forEach(c -> contactMap.put(c.getId(), c));
        }

        List<ActivityResponse> responses = new ArrayList<>(activities.size());
        for (CrmActivity a : activities) {
            String relatedName = null;
            String relatedCode = null;
            if (a.getEntityId() != null && a.getEntityType() != null) {
                switch (a.getEntityType().trim().toUpperCase()) {
                    case "OPPORTUNITY" -> {
                        CrmOpportunity o = oppMap.get(a.getEntityId());
                        if (o != null && Objects.equals(o.getCompanyId(), a.getCompanyId())) {
                            relatedName = o.getOpportunityName();
                            relatedCode = o.getOpportunityCode();
                        }
                    }
                    case "LEAD" -> {
                        CrmLead l = leadMap.get(a.getEntityId());
                        if (l != null && Objects.equals(l.getCompanyId(), a.getCompanyId())) {
                            relatedName = l.getDisplayName();
                            relatedCode = l.getLeadCode();
                        }
                    }
                    case "ACCOUNT" -> {
                        CrmAccount acc = accountMap.get(a.getEntityId());
                        if (acc != null && Objects.equals(acc.getCompanyId(), a.getCompanyId())) {
                            relatedName = acc.getAccountName();
                            relatedCode = acc.getAccountCode();
                        }
                    }
                    case "CONTACT" -> {
                        CrmContact c = contactMap.get(a.getEntityId());
                        if (c != null && Objects.equals(c.getCompanyId(), a.getCompanyId())) {
                            relatedName = c.getDisplayName();
                            relatedCode = c.getContactCode();
                        }
                    }
                    default -> { }
                }
            }

            responses.add(com.erp.crm.common.dto.AuditMapper.applyAudit(a, ActivityResponse.builder()
                    .id(a.getId())
                    .companyId(a.getCompanyId())
                    .entityType(a.getEntityType())
                    .entityId(a.getEntityId())
                    .relatedEntityType(a.getEntityType())
                    .relatedEntityId(a.getEntityId())
                    .relatedEntityName(relatedName)
                    .relatedEntityCode(relatedCode)
                    .isAutomated(SYSTEM_USER_FALLBACK.equals(a.getPerformedByUserId()))
                    .activityType(a.getActivityType())
                    .subject(a.getSubject())
                    .description(a.getDescription())
                    .activityAt(a.getActivityAt())
                    .performedByUserId(a.getPerformedByUserId())
                    .performedByName(a.getPerformedByName())
                    .createdByName(a.getPerformedByName())
                    .durationMinutes(a.getDurationMinutes())
                    .durationSeconds(a.getDurationSeconds())
                    .outcome(a.getCallOutcome())
                    .callOutcome(a.getCallOutcome())
                    .createdAt(a.getCreatedAt())
                    .build()));
        }
        return responses;
    }
}

