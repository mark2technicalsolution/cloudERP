const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

/**
 * Resolves the human-readable actor (username/email/name) for an audit action
 * without falling back to raw UUID strings when a username is available (or at all).
 *
 * Resolution order:
 *   audit.<type>.by.username -> auditInformation.<type>ByUsername -> <type>ByUsername
 *   -> audit.<type>.by.email -> audit.<type>.by.name
 *   -> non-UUID <type>By / auditInformation.<type>By -> fallback
 */
export function resolveAuditActor(record, type = 'created', fallback = 'System') {
  if (!record || typeof record !== 'object') return fallback;

  const isUpdated = type === 'updated';
  const usernameKey = isUpdated ? 'updatedByUsername' : 'createdByUsername';
  const idKey = isUpdated ? 'updatedBy' : 'createdBy';

  const nestedActor = record.audit?.[type]?.by;
  const auditInfo = record.auditInformation || {};

  const candidates = [
    nestedActor?.username,
    auditInfo[usernameKey],
    record[usernameKey],
    nestedActor?.email,
    nestedActor?.name,
  ];

  for (const candidate of candidates) {
    if (isNonEmptyString(candidate) && !isUuid(candidate)) {
      return candidate.trim();
    }
  }

  // Only accept flat createdBy/updatedBy if it's already a non-UUID label (e.g. "System" or username)
  const flatCandidates = [auditInfo[idKey], record[idKey]];
  for (const candidate of flatCandidates) {
    if (isNonEmptyString(candidate) && !isUuid(candidate)) {
      return candidate.trim();
    }
  }

  return fallback;
}

/**
 * Resolves and formats the audit timestamp cleanly.
 */
export function resolveAuditTimestamp(record, type = 'created', fallback = 'N/A') {
  if (!record || typeof record !== 'object') return fallback;

  const atKey = type === 'updated' ? 'updatedAt' : 'createdAt';
  const raw =
    record.audit?.[type]?.at ??
    record.audit?.[type]?.on ??
    record.auditInformation?.[atKey] ??
    record[atKey];

  if (!raw) return fallback;

  try {
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return String(raw);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return String(raw);
  }
}
