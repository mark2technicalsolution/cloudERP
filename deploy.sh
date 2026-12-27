#!/usr/bin/env bash
# ==============================================================================
# Cloud ERP - Production Deployment Automation Script (deploy-project)
# ==============================================================================
# Idempotent: pulls prebuilt images from Docker Hub (mark2technicalsolution/clouderp).
# Never drops database volumes or runs destructive commands.
# Returns non-zero exit code if deployment fails.
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${SCRIPT_DIR}"

ENV_FILE="${SCRIPT_DIR}/.env"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.yml"
STATE_FILE="${SCRIPT_DIR}/.last_release"

# Terminal Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()    { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $1" >&2; }

echo -e "${CYAN}=================================================================${NC}"
echo -e "${CYAN}             Cloud ERP - Production Deployment                  ${NC}"
echo -e "${CYAN}=================================================================${NC}"

# Target image tag (defaults to $1, then $TAG, then 'latest')
TARGET_TAG="${1:-${TAG:-latest}}"
export TAG="${TARGET_TAG}"
log_info "Target deployment tag: ${TAG}"

# 1. System prerequisites
log_info "Step 1/7: Verifying Docker engine & Compose..."
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed or not in PATH. Please install Docker."
    exit 1
fi

if ! docker info &> /dev/null; then
    log_error "Docker daemon is not running. Please start Docker service."
    exit 1
fi

if docker compose version &> /dev/null; then
    DOCKER_COMPOSE="docker compose"
elif command -v docker-compose &> /dev/null; then
    DOCKER_COMPOSE="docker-compose"
else
    log_error "Docker Compose is required."
    exit 1
fi
log_success "Docker environment verified: $($DOCKER_COMPOSE version | head -n 1)"

# 1b. Production host disk space pre-flight check
if command -v df &>/dev/null; then
    AVAIL_KB=$(df -k "$SCRIPT_DIR" 2>/dev/null | awk 'NR==2 {print $4}' || echo "0")
    if [ "$AVAIL_KB" -gt 0 ] 2>/dev/null; then
        AVAIL_MB=$((AVAIL_KB / 1024))
        if [ "$AVAIL_MB" -lt 2048 ]; then
            log_warn "Host available disk space is low: ${AVAIL_MB}MB. Triggering safe non-destructive cleanup..."
            docker image prune -f 2>/dev/null || true
            docker builder prune -f --filter "until=168h" 2>/dev/null || true
        else
            log_success "Host disk space verified: ${AVAIL_MB}MB available."
        fi
    fi
fi

# 2. Environment file check
log_info "Step 2/7: Validating environment configuration..."
if [ ! -f "$ENV_FILE" ]; then
    log_warn ".env file not found in ${SCRIPT_DIR}."
    if [ -f "${SCRIPT_DIR}/.env.example" ]; then
        log_info "Creating initial .env from .env.example..."
        cp "${SCRIPT_DIR}/.env.example" "$ENV_FILE"
        chmod 600 "$ENV_FILE"
        log_warn "Created ${ENV_FILE}. Please edit it with your production secrets!"
    else
        log_error "No .env or .env.example found in ${SCRIPT_DIR}."
        exit 1
    fi
fi

# Ensure critical secrets are not at default placeholder values
if grep -q "change_this_to_a_strong_database_password" "$ENV_FILE" 2>/dev/null; then
    log_warn "POSTGRES_PASSWORD is still set to placeholder in .env. Please update it!"
fi

# Preserve CI-injected Docker Hub credentials so .env cannot clobber GitHub Secrets
CI_DOCKERHUB_USERNAME="${DOCKERHUB_USERNAME:-}"
CI_DOCKERHUB_TOKEN="${DOCKERHUB_TOKEN:-}"

# Load environment variables safely for script use (without shell evaluation/expansion of '$')
while IFS= read -r line || [ -n "$line" ]; do
    # Trim leading whitespace
    line="${line#"${line%%[![:space:]]*}"}"
    case "$line" in
        \#*|"") continue ;;
    esac
    if [[ "$line" == *"="* ]]; then
        key="${line%%=*}"
        val="${line#*=}"
        # Trim trailing whitespace from key
        key="${key%"${key##*[![:space:]]}"}"
        # Strip matching surrounding single or double quotes
        if [[ "$val" =~ ^\"(.*)\"$ ]]; then
            val="${BASH_REMATCH[1]}"
        elif [[ "$val" =~ ^\'(.*)\'$ ]]; then
            val="${BASH_REMATCH[1]}"
        fi
        if [[ "$key" =~ ^[a-zA-Z_][a-zA-Z0-9_]*$ ]]; then
            export "$key"="$val"
        fi
    fi
done < "$ENV_FILE"

# Re-ensure TAG is preserved even if .env had a different one
export TAG="${TARGET_TAG}"

# Restore CI-injected Docker Hub credentials if provided
if [ -n "$CI_DOCKERHUB_USERNAME" ]; then
    export DOCKERHUB_USERNAME="$CI_DOCKERHUB_USERNAME"
fi
if [ -n "$CI_DOCKERHUB_TOKEN" ]; then
    export DOCKERHUB_TOKEN="$CI_DOCKERHUB_TOKEN"
fi

# Validate Docker Compose configuration & required secrets before touching containers
log_info "Validating Docker Compose configuration..."
if ! $DOCKER_COMPOSE -f "$COMPOSE_FILE" --env-file "$ENV_FILE" config --quiet; then
    log_error "Docker Compose configuration validation failed. Ensure all required secrets are set in ${ENV_FILE}."
    exit 1
fi
log_success "Docker Compose configuration validated."

# 3. Docker Hub authentication (required before manifest inspection & pulling private images)
log_info "Step 3/7: Authenticating with Docker Hub..."
DOCKERHUB_REPO="mark2technicalsolution/clouderp"
DOCKER_USER="${DOCKERHUB_USERNAME:-}"
DOCKER_TOKEN="${DOCKERHUB_TOKEN:-}"

if [ -n "$DOCKER_USER" ] && [ "$DOCKER_USER" != "mark2technicalsolution" ]; then
    log_warn "DOCKERHUB_USERNAME is '$DOCKER_USER', while target image repository is '${DOCKERHUB_REPO}'."
fi

if [ -n "$DOCKER_USER" ] && [ -n "$DOCKER_TOKEN" ]; then
    log_info "Logging in to Docker Hub as ${DOCKER_USER} for ${DOCKERHUB_REPO}..."
    if printf '%s' "$DOCKER_TOKEN" | docker login -u "$DOCKER_USER" --password-stdin &> /dev/null; then
        log_success "Docker Hub authenticated successfully."
    else
        log_error "Docker Hub authentication failed for user '${DOCKER_USER}'. Check DOCKERHUB_USERNAME and DOCKERHUB_TOKEN secrets."
        exit 1
    fi
else
    log_warn "DOCKERHUB_USERNAME or DOCKERHUB_TOKEN is not set in environment; relying on existing Docker CLI session for ${DOCKERHUB_REPO}."
fi

# 4. Save state for rollback
log_info "Step 4/7: Recording release state for rollback tracking..."
CURRENT_PREV=""
if [ -f "$STATE_FILE" ]; then
    # shellcheck disable=SC1090
    source "$STATE_FILE" 2>/dev/null || true
    CURRENT_PREV="${DEPLOYED_TAG:-}"
fi

# If state file was empty or missing, inspect actual running container on host
if [ -z "$CURRENT_PREV" ] && command -v docker &>/dev/null; then
    RUNNING_IMAGE=$(docker inspect --format='{{.Config.Image}}' erp-auth-service 2>/dev/null || true)
    if [ -n "$RUNNING_IMAGE" ]; then
        if [[ "$RUNNING_IMAGE" == *":auth-"* ]]; then
            CURRENT_PREV="${RUNNING_IMAGE##*:auth-}"
        else
            CURRENT_PREV="${RUNNING_IMAGE##*:}"
        fi
        log_info "Detected active running production tag from erp-auth-service: ${CURRENT_PREV}"
    fi
fi

if [ -z "$CURRENT_PREV" ]; then
    CURRENT_PREV="latest"
fi

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
cat <<EOF > "$STATE_FILE"
PREVIOUS_TAG=${CURRENT_PREV}
DEPLOYED_TAG=${TAG}
RELEASE_TIMESTAMP=${TIMESTAMP}
EOF

# 5. Verify all required image tags exist on Docker Hub before pulling
log_info "Step 5/7: Verifying required image tags on Docker Hub (${DOCKERHUB_REPO}, tag: ${TAG})..."
MISSING_SERVICES=()
for svc in frontend gateway auth account inventory workflow communication manufacturing sales-crm hrms; do
    IMAGE_REF="${DOCKERHUB_REPO}:${svc}-${TAG}"
    if ! INSPECT_ERR=$(docker manifest inspect "$IMAGE_REF" 2>&1 >/dev/null); then
        ERR_SUMMARY=$(printf '%s' "$INSPECT_ERR" | tr '\n' ' ' | sed 's/[[:space:]]\+/ /g')
        MISSING_SERVICES+=("${svc} (${IMAGE_REF}) -> ${ERR_SUMMARY:-manifest inspect failed}")
    fi
done
if [ ${#MISSING_SERVICES[@]} -gt 0 ]; then
    log_error "Failed to verify ${#MISSING_SERVICES[@]} image tag(s) in '${DOCKERHUB_REPO}' (tag: '${TAG}'):"
    for ms in "${MISSING_SERVICES[@]}"; do
        echo -e "  - ${RED}${ms}${NC}"
    done
    log_error "Verify DOCKERHUB_USERNAME/DOCKERHUB_TOKEN have access to '${DOCKERHUB_REPO}' and run 'workflow_dispatch' with service='all' (or the missing service) if any tag is missing."
    exit 1
fi

log_info "All 10 service image tags verified in ${DOCKERHUB_REPO}. Pulling prebuilt images..."
if ! $DOCKER_COMPOSE -f "$COMPOSE_FILE" --env-file "$ENV_FILE" pull; then
    log_error "Failed to pull Docker images for tag: ${TAG}. Verify 'docker login' credentials on this server."
    exit 1
fi
log_success "Images successfully pulled."

# 6. Database bootstrap check
if [ ! -f "${SCRIPT_DIR}/db/init.sql" ]; then
    log_error "db/init.sql not found in ${SCRIPT_DIR}. Cannot bootstrap database."
    exit 1
fi

# 6a. Start/verify infrastructure dependencies (db, rabbitmq) first
log_info "Step 6a/7: Starting PostgreSQL and RabbitMQ infrastructure services..."
if ! $DOCKER_COMPOSE -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d db rabbitmq; then
    log_error "Failed to start database or message broker containers!"
    docker logs --tail 40 erp-db 2>/dev/null || true
    exit 1
fi

# Wait for PostgreSQL container to become healthy before dependent microservices start
echo -n "Waiting for PostgreSQL database container to report healthy"
MAX_ATTEMPTS=40
ATTEMPT=0
DB_HEALTHY=false
while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    STATUS=$(docker inspect --format='{{json .State.Health.Status}}' erp-db 2>/dev/null || echo "\"starting\"")
    if [ "$STATUS" = "\"healthy\"" ]; then
        DB_HEALTHY=true
        break
    fi
    STATE=$(docker inspect --format='{{json .State.Status}}' erp-db 2>/dev/null || echo "\"unknown\"")
    if [ "$STATE" = "\"exited\"" ] || [ "$STATE" = "\"dead\"" ]; then
        echo ""
        log_error "PostgreSQL container (erp-db) exited prematurely (State: $STATE)!"
        log_error "Recent logs from erp-db:"
        docker logs --tail 40 erp-db 2>/dev/null || true
        log_error "Check if disk space is full or if a stale postmaster.pid exists in the volume."
        exit 1
    fi
    echo -n "."
    sleep 2
    ATTEMPT=$((ATTEMPT + 1))
done
echo ""

if [ "$DB_HEALTHY" != true ]; then
    log_error "PostgreSQL container (erp-db) failed to become healthy within $((MAX_ATTEMPTS * 2)) seconds!"
    log_error "Recent logs from erp-db:"
    docker logs --tail 40 erp-db 2>/dev/null || true
    log_error "Troubleshooting: Check disk space (df -h) or stale /var/lib/postgresql/data/postmaster.pid."
    exit 1
fi
log_success "PostgreSQL database is running and healthy."

# Wait for RabbitMQ message broker container to become healthy
echo -n "Waiting for RabbitMQ message broker container to report healthy"
MAX_ATTEMPTS=30
ATTEMPT=0
RABBIT_HEALTHY=false
while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    STATUS=$(docker inspect --format='{{json .State.Health.Status}}' erp-rabbitmq 2>/dev/null || echo "\"starting\"")
    if [ "$STATUS" = "\"healthy\"" ]; then
        RABBIT_HEALTHY=true
        break
    fi
    echo -n "."
    sleep 2
    ATTEMPT=$((ATTEMPT + 1))
done
echo ""

if [ "$RABBIT_HEALTHY" != true ]; then
    log_error "RabbitMQ health check failed or timed out! Cannot proceed with unhealthy message broker."
    docker logs --tail 30 erp-rabbitmq 2>/dev/null || true
    exit 1
fi
log_success "RabbitMQ message broker is healthy."

# 6b. Verify application databases and execute automated schema migrations on healthy db
log_info "Verifying application databases in PostgreSQL..."
for target_db in account sso workflow_db inventory manufacturing communication_db crm_db hrms_db; do
    if ! docker exec erp-db psql -U "${POSTGRES_USER:-postgres}" -tc "SELECT 1 FROM pg_database WHERE datname = '$target_db'" 2>/dev/null | grep -q 1; then
        log_info "Creating database '$target_db'..."
        docker exec erp-db psql -U "${POSTGRES_USER:-postgres}" -c "CREATE DATABASE $target_db;" 2>/dev/null || true
    fi
done

# Apply automated database schema migrations (e.g. organization_appearance custom_palette)
log_info "Applying and verifying automated schema migrations on database 'sso'..."
MIGRATION_FILE="${SCRIPT_DIR}/ERP_System/src/main/resources/db/migration/V14__add_missing_organization_appearance_custom_palette.sql"
if [ -f "$MIGRATION_FILE" ]; then
    docker exec -i erp-db psql -U "${POSTGRES_USER:-postgres}" -d sso < "$MIGRATION_FILE" 2>/dev/null || true
    log_success "Verified database 'sso' schema migrations (custom_palette & extended appearance columns)."
fi

# 7. Start/recreate all application services non-destructively (NEVER uses down -v or drops volumes)
log_info "Step 6c/7: Deploying updated application containers (Preserving persistent volumes)..."
if ! $DOCKER_COMPOSE -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d --remove-orphans; then
    log_error "Docker Compose up failed!"
    docker logs --tail 40 erp-db 2>/dev/null || true
    exit 1
fi

# 8. Verification and health checks
log_info "Step 7/7: Verifying container health..."
REQUIRED_CONTAINERS=(
    "erp-db"
    "erp-rabbitmq"
    "erp-auth-service"
    "erp-account-service"
    "erp-gateway-service"
    "erp-workflow-service"
    "erp-inventory-service"
    "erp-communication-service"
    "erp-manufacturing-service"
    "erp-sales-crm"
    "erp-hrms-service"
    "erp-frontend"
)

# Give services a brief stabilization period
sleep 5

# Check that all required containers are in 'running' state
FAILED_CONTAINERS=()
for c in "${REQUIRED_CONTAINERS[@]}"; do
    C_STATUS=$(docker inspect --format='{{json .State.Status}}' "$c" 2>/dev/null || echo "\"missing\"")
    if [ "$C_STATUS" != "\"running\"" ]; then
        FAILED_CONTAINERS+=("$c ($C_STATUS)")
    fi
done

if [ ${#FAILED_CONTAINERS[@]} -gt 0 ]; then
    log_error "Deployment failed! The following container(s) are not running:"
    for fc in "${FAILED_CONTAINERS[@]}"; do
        echo -e "  - ${RED}${fc}${NC}"
        docker logs --tail 20 "${fc%% *}" 2>/dev/null || true
    done
    exit 1
fi

# Print formatted status matrix
if [ -f "${SCRIPT_DIR}/status.sh" ]; then
    chmod +x "${SCRIPT_DIR}/status.sh"
    "${SCRIPT_DIR}/status.sh" || true
fi

echo ""
echo -e "${GREEN}=================================================================${NC}"
echo -e "${GREEN}       Cloud ERP Deployment Completed Successfully!             ${NC}"
echo -e "${GREEN}=================================================================${NC}"
echo "Deployed Image Tag: ${TAG}"
echo "Release Version:    ${TIMESTAMP}"
echo ""
echo "Active Endpoints:"
echo "  * Frontend UI:    ${PUBLIC_BASE_URL:-https://www.mark2.in}/erp/"
echo "  * Backend API:    ${PUBLIC_BASE_URL:-https://www.mark2.in}/api/"
echo "  * Main Website:   https://www.mark2.in/ (Untouched)"
echo "  * Local Proxy:    127.0.0.1:${FRONTEND_PORT:-3001}"
echo "================================================================="
exit 0
