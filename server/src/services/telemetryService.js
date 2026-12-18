import { query } from '../lib/db.js';

export function logUserActivity({
  userId = null,
  actorName,
  actorRole = 'UMKM_OWNER',
  actionType,
  actionDetail,
}) {
  if (!actorName || !actionType || !actionDetail) return;
  query(
    `INSERT INTO user_activity_logs (user_id, actor_name, actor_role, action_type, action_detail)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, String(actorName).slice(0, 140), String(actorRole).slice(0, 30), String(actionType).slice(0, 50), String(actionDetail)]
  ).catch((err) => {
    console.warn('[SiagaKur Telemetry] Failed to record user activity:', err.message);
  });
}

export function logAiInvocation({
  featureKey,
  source,
  fallbackReason = null,
  latencyMs = 0,
}) {
  if (!featureKey || !source) return;
  const normalizedSource = source === 'GROQ' ? 'GROQ' : 'RULE_FALLBACK';
  query(
    `INSERT INTO ai_invocation_logs (feature_key, source, fallback_reason, latency_ms)
     VALUES ($1, $2, $3, $4)`,
    [
      String(featureKey).slice(0, 60),
      normalizedSource,
      fallbackReason ? String(fallbackReason).slice(0, 80) : null,
      Math.max(0, Math.round(Number(latencyMs || 0))),
    ]
  ).catch((err) => {
    console.warn('[SiagaKur Telemetry] Failed to record AI invocation:', err.message);
  });
}

export function logSystemError({ routePath, statusCode = 500, errorMessage }) {
  if (!routePath || !errorMessage) return;
  query(
    `INSERT INTO system_error_logs (route_path, status_code, error_message)
     VALUES ($1, $2, $3)`,
    [String(routePath).slice(0, 200), Number(statusCode || 500), String(errorMessage).slice(0, 1000)]
  ).catch(() => {});
}
