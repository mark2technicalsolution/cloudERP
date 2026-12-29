package com.erp.workflow.automation.monitoring;

import com.erp.workflow.automation.engine.node.AutomationNodeRegistry;
import com.erp.workflow.automation.entity.AutomationExecution;
import com.erp.workflow.automation.enums.AutomationExecutionStatus;
import com.erp.workflow.automation.repository.AutomationExecutionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Spring Boot Actuator Health Indicator for the Automation Engine.
 * Exposes real-time engine health, node registry readiness, and stalled execution alerts
 * via /actuator/health.
 */
@Component("automationEngineHealth")
@RequiredArgsConstructor
@Slf4j
public class AutomationHealthIndicator implements HealthIndicator {

    private final AutomationNodeRegistry nodeRegistry;
    private final AutomationExecutionRepository executionRepository;

    private static final int STUCK_THRESHOLD_SECONDS = 300; // 5 minutes
    private static final int STUCK_ALERT_COUNT_THRESHOLD = 5;

    @Override
    public Health health() {
        try {
            int registeredNodes = nodeRegistry.getRegisteredNodeTypes().size();

            // Query active running executions
            Page<AutomationExecution> runningPage = executionRepository.searchExecutions(
                    null, null, AutomationExecutionStatus.RUNNING, PageRequest.of(0, 50));

            long activeRunningCount = runningPage.getTotalElements();
            LocalDateTime stuckCutoff = LocalDateTime.now().minusSeconds(STUCK_THRESHOLD_SECONDS);

            long stuckCount = runningPage.getContent().stream()
                    .filter(e -> e.getStartedAt() != null && e.getStartedAt().isBefore(stuckCutoff))
                    .count();

            boolean alertActive = stuckCount >= STUCK_ALERT_COUNT_THRESHOLD;

            Health.Builder builder;
            if (registeredNodes == 0) {
                builder = Health.down().withDetail("reason", "No automation node handlers registered");
            } else if (alertActive) {
                builder = Health.status("DEGRADED").withDetail("warning", "High count of stalled executions detected");
            } else {
                builder = Health.up();
            }

            return builder
                    .withDetail("engine", "Nexmool CloudERP Automation Engine")
                    .withDetail("registeredNodeTypesCount", registeredNodes)
                    .withDetail("activeRunningExecutions", activeRunningCount)
                    .withDetail("stalledExecutionsCount", stuckCount)
                    .withDetail("stuckAlertActive", alertActive)
                    .withDetail("stuckThresholdSeconds", STUCK_THRESHOLD_SECONDS)
                    .build();
        } catch (Exception ex) {
            log.error("Error inspecting automation engine health: {}", ex.getMessage());
            return Health.down(ex)
                    .withDetail("engine", "Nexmool CloudERP Automation Engine")
                    .withDetail("error", ex.getMessage())
                    .build();
        }
    }
}
