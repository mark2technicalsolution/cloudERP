package com.erp.crm.modules.activity.service.serviceImpl;

import com.erp.crm.common.exception.ResourceNotFoundException;
import com.erp.crm.common.security.CurrentUserContext;
import com.erp.crm.common.util.TenantUtils;
import com.erp.crm.modules.account.entity.CrmAccount;
import com.erp.crm.modules.account.entity.CrmContact;
import com.erp.crm.modules.account.repository.CrmAccountRepository;
import com.erp.crm.modules.account.repository.CrmContactRepository;
import com.erp.crm.modules.activity.dto.request.TaskRequest;
import com.erp.crm.modules.activity.dto.response.TaskResponse;
import com.erp.crm.modules.activity.entity.CrmTask;
import com.erp.crm.modules.activity.enums.TaskPriority;
import com.erp.crm.modules.activity.enums.TaskStatus;
import com.erp.crm.modules.activity.enums.TaskType;
import com.erp.crm.modules.activity.repository.CrmTaskRepository;
import com.erp.crm.modules.activity.service.CrmTaskService;
import com.erp.crm.modules.lead.entity.CrmLead;
import com.erp.crm.modules.lead.repository.CrmLeadRepository;
import com.erp.crm.modules.pipeline.entity.CrmOpportunity;
import com.erp.crm.modules.pipeline.repository.CrmOpportunityRepository;
import com.erp.crm.modules.workflow.client.CrmWorkflowClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CrmTaskServiceImpl implements CrmTaskService {

    private final CrmTaskRepository taskRepository;

    @Autowired(required = false)
    private CrmWorkflowClient workflowClient;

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
    public TaskResponse createTask(TaskRequest request, UUID requestCompanyId) {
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
        log.info("Creating Task: {} for {}/{}", request.getTitle(), normalizedEntityType, resolvedEntityId);

        if (Boolean.TRUE.equals(request.getIdempotent()) && request.getTitle() != null) {
            List<CrmTask> existing = taskRepository.findByCompanyIdAndEntityTypeAndEntityIdAndIsDeletedFalse(
                    companyId, normalizedEntityType, resolvedEntityId);
            Optional<CrmTask> match = existing.stream()
                    .filter(t -> t.getStatus() == TaskStatus.PENDING
                            && t.getTitle() != null
                            && t.getTitle().equalsIgnoreCase(request.getTitle().trim()))
                    .findFirst();
            if (match.isPresent()) {
                return mapToResponse(match.get());
            }
        }

        java.time.LocalDate resolvedDueDate = request.getDueDate();
        if (resolvedDueDate == null && request.getDueOffset() != null && !request.getDueOffset().isBlank()) {
            resolvedDueDate = parseDueOffsetToDate(request.getDueOffset());
        }
        if (resolvedDueDate == null) {
            int offset = request.getDueInDays() != null && request.getDueInDays() >= 0 ? request.getDueInDays() : 2;
            resolvedDueDate = java.time.LocalDate.now().plusDays(offset);
        }

        UUID currentUser = TenantUtils.getCurrentUserId();
        UUID requestedAssignee = request.getAssignedToUserId() != null ? request.getAssignedToUserId() : request.getAssignedTo();
        UUID assignedUser = requestedAssignee != null
                ? requestedAssignee
                : (currentUser != null ? currentUser : SYSTEM_USER_FALLBACK);
        UUID createdByUser = currentUser != null ? currentUser : assignedUser;

        TaskType resolvedTaskType = request.getTaskType() != null ? request.getTaskType() : TaskType.FOLLOW_UP;
        TaskPriority resolvedPriority = request.getPriority() != null ? request.getPriority() : TaskPriority.MEDIUM;

        CrmTask task = CrmTask.builder()
                .entityType(normalizedEntityType)
                .entityId(resolvedEntityId)
                .taskType(resolvedTaskType)
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(resolvedPriority)
                .status(TaskStatus.PENDING)
                .dueDate(resolvedDueDate)
                .dueTime(request.getDueTime())
                .assignedToUserId(assignedUser)
                .createdByUserId(createdByUser)
                .reminderAt(request.getReminderAt())
                .reminderSent(false)
                .build();
        task.setCompanyId(companyId);

        CrmTask saved = taskRepository.save(task);
        if (workflowClient != null) {
            java.util.Map<String, Object> payload = new java.util.HashMap<>();
            String taskIdStr = saved.getId() != null ? saved.getId().toString() : null;
            payload.put("documentId", taskIdStr);
            payload.put("documentNumber", saved.getTitle());
            payload.put("title", saved.getTitle());
            payload.put("entityType", saved.getEntityType());
            payload.put("priority", saved.getPriority() != null ? saved.getPriority().name() : null);
            payload.put("dueDate", saved.getDueDate() != null ? saved.getDueDate().toString() : null);
            payload.put("assignedToUserId", saved.getAssignedToUserId() != null ? saved.getAssignedToUserId().toString() : null);
            workflowClient.publishDomainEvent(
                    companyId,
                    "CRM_TASK_CREATED",
                    "CRM_TASK",
                    taskIdStr,
                    saved.getTitle(),
                    payload
            );
        }
        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public TaskResponse getTaskById(UUID id, UUID requestCompanyId) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        CrmTask task = taskRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + id));
        return mapToResponse(task);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TaskResponse> getAllTasks(UUID requestCompanyId, Pageable pageable) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        Page<CrmTask> page = taskRepository.findByCompanyIdAndIsDeletedFalse(companyId, pageable);
        List<TaskResponse> enriched = enrichTaskResponses(page.getContent());
        return new PageImpl<>(enriched, pageable, page.getTotalElements());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TaskResponse> getTasksByEntityType(String entityType, UUID requestCompanyId, Pageable pageable) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        Page<CrmTask> page = taskRepository.findByCompanyIdAndEntityTypeAndIsDeletedFalse(
                companyId, entityType.trim().toUpperCase(), pageable);
        List<TaskResponse> enriched = enrichTaskResponses(page.getContent());
        return new PageImpl<>(enriched, pageable, page.getTotalElements());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksForEntity(String entityType, UUID entityId, UUID requestCompanyId) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        List<CrmTask> list = taskRepository.findByCompanyIdAndEntityTypeAndEntityIdAndIsDeletedFalse(
                companyId, entityType.toUpperCase(), entityId);
        return enrichTaskResponses(list);
    }

    @Override
    public TaskResponse completeTask(UUID id, UUID requestCompanyId) {
        UUID companyId = TenantUtils.resolveCompanyId(requestCompanyId);
        CrmTask task = taskRepository.findByCompanyIdAndIdAndIsDeletedFalse(companyId, id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + id));

        task.setStatus(TaskStatus.COMPLETED);
        task.setCompletedAt(LocalDateTime.now());
        CrmTask saved = taskRepository.save(task);
        if (workflowClient != null) {
            java.util.Map<String, Object> payload = new java.util.HashMap<>();
            String taskIdStr = saved.getId() != null ? saved.getId().toString() : null;
            payload.put("documentId", taskIdStr);
            payload.put("documentNumber", saved.getTitle());
            payload.put("title", saved.getTitle());
            payload.put("entityType", saved.getEntityType());
            payload.put("status", "COMPLETED");
            workflowClient.publishDomainEvent(
                    companyId,
                    "CRM_TASK_COMPLETED",
                    "CRM_TASK",
                    taskIdStr,
                    saved.getTitle(),
                    payload
            );
        }
        return mapToResponse(saved);
    }

    private java.time.LocalDate parseDueOffsetToDate(String offsetStr) {
        String trimmed = offsetStr.trim().toLowerCase();
        if (trimmed.startsWith("+")) trimmed = trimmed.substring(1);
        try {
            if (trimmed.endsWith("h")) {
                long hours = Long.parseLong(trimmed.substring(0, trimmed.length() - 1).trim());
                return LocalDateTime.now().plusHours(Math.max(0, hours)).toLocalDate();
            }
            if (trimmed.endsWith("d")) {
                long days = Long.parseLong(trimmed.substring(0, trimmed.length() - 1).trim());
                return java.time.LocalDate.now().plusDays(Math.max(0, days));
            }
            return java.time.LocalDate.now().plusDays(Math.max(0, Long.parseLong(trimmed)));
        } catch (NumberFormatException e) {
            return java.time.LocalDate.now().plusDays(2);
        }
    }

    private TaskResponse mapToResponse(CrmTask t) {
        if (t == null) {
            return null;
        }
        return enrichTaskResponses(List.of(t)).get(0);
    }

    private List<TaskResponse> enrichTaskResponses(List<CrmTask> tasks) {
        if (tasks == null || tasks.isEmpty()) {
            return Collections.emptyList();
        }

        Set<UUID> oppIds = new HashSet<>();
        Set<UUID> leadIds = new HashSet<>();
        Set<UUID> accountIds = new HashSet<>();
        Set<UUID> contactIds = new HashSet<>();

        for (CrmTask t : tasks) {
            if (t.getEntityId() == null || t.getEntityType() == null) continue;
            switch (t.getEntityType().trim().toUpperCase()) {
                case "OPPORTUNITY" -> oppIds.add(t.getEntityId());
                case "LEAD" -> leadIds.add(t.getEntityId());
                case "ACCOUNT" -> accountIds.add(t.getEntityId());
                case "CONTACT" -> contactIds.add(t.getEntityId());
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
            accountRepository.findAllById(accountIds).forEach(a -> accountMap.put(a.getId(), a));
        }

        Map<UUID, CrmContact> contactMap = new HashMap<>();
        if (!contactIds.isEmpty() && contactRepository != null) {
            contactRepository.findAllById(contactIds).forEach(c -> contactMap.put(c.getId(), c));
        }

        UUID currentUserId = CurrentUserContext.getUserId();
        String currentUserDisplay = CurrentUserContext.getUserFullName();
        if (currentUserDisplay == null || currentUserDisplay.isBlank()) {
            currentUserDisplay = CurrentUserContext.getUsername();
        }

        List<TaskResponse> responses = new ArrayList<>(tasks.size());
        for (CrmTask t : tasks) {
            String relatedName = null;
            String relatedCode = null;
            if (t.getEntityId() != null && t.getEntityType() != null) {
                switch (t.getEntityType().trim().toUpperCase()) {
                    case "OPPORTUNITY" -> {
                        CrmOpportunity o = oppMap.get(t.getEntityId());
                        if (o != null && Objects.equals(o.getCompanyId(), t.getCompanyId())) {
                            relatedName = o.getOpportunityName();
                            relatedCode = o.getOpportunityCode();
                        }
                    }
                    case "LEAD" -> {
                        CrmLead l = leadMap.get(t.getEntityId());
                        if (l != null && Objects.equals(l.getCompanyId(), t.getCompanyId())) {
                            relatedName = l.getDisplayName();
                            relatedCode = l.getLeadCode();
                        }
                    }
                    case "ACCOUNT" -> {
                        CrmAccount a = accountMap.get(t.getEntityId());
                        if (a != null && Objects.equals(a.getCompanyId(), t.getCompanyId())) {
                            relatedName = a.getAccountName();
                            relatedCode = a.getAccountCode();
                        }
                    }
                    case "CONTACT" -> {
                        CrmContact c = contactMap.get(t.getEntityId());
                        if (c != null && Objects.equals(c.getCompanyId(), t.getCompanyId())) {
                            relatedName = c.getDisplayName();
                            relatedCode = c.getContactCode();
                        }
                    }
                    default -> { }
                }
            }

            String assignedUsername = null;
            if (t.getAssignedToUserId() != null && t.getAssignedToUserId().equals(currentUserId)
                    && currentUserDisplay != null && !currentUserDisplay.isBlank()) {
                assignedUsername = currentUserDisplay;
            }

            responses.add(com.erp.crm.common.dto.AuditMapper.applyAudit(t, TaskResponse.builder()
                    .id(t.getId())
                    .companyId(t.getCompanyId())
                    .entityType(t.getEntityType())
                    .entityId(t.getEntityId())
                    .relatedEntityName(relatedName)
                    .relatedEntityCode(relatedCode)
                    .taskType(t.getTaskType())
                    .title(t.getTitle())
                    .description(t.getDescription())
                    .priority(t.getPriority())
                    .status(t.getStatus())
                    .dueDate(t.getDueDate())
                    .dueTime(t.getDueTime())
                    .completedAt(t.getCompletedAt())
                    .assignedToUserId(t.getAssignedToUserId())
                    .assignedToUsername(assignedUsername)
                    .createdByUserId(t.getCreatedByUserId())
                    .reminderAt(t.getReminderAt())
                    .reminderSent(t.getReminderSent())
                    .createdAt(t.getCreatedAt())
                    .updatedAt(t.getUpdatedAt())
                    .build()));
        }
        return responses;
    }
}

