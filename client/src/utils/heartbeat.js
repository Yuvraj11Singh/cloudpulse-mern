/**
 * Shared 24-segment uptime heartbeat used by ServiceCard and the detail drawer.
 */
export const HEARTBEAT_SEGMENTS = 24;

/**
 * Derives a stable 24-segment heartbeat from a service id + status so it
 * doesn't change on every render, but reflects current health:
 * Operational = all healthy, Degraded = mostly healthy, Outage = mostly down.
 * @param {string} id
 * @param {string} status
 * @returns {{ key: number, healthy: boolean }[]}
 */
export function buildHeartbeat(id, status) {
  let seed = 0;
  const safeId = id || '';
  for (let i = 0; i < safeId.length; i++) {
    seed = (seed * 31 + safeId.charCodeAt(i)) >>> 0;
  }
  const healthyRate =
    status === 'Operational' ? 100 : status === 'Degraded' ? 75 : 35;
  const segments = [];
  for (let i = 0; i < HEARTBEAT_SEGMENTS; i++) {
    const healthy = (seed = (seed * 9301 + 49297) >>> 0) % 100 < healthyRate;
    segments.push({ key: i, healthy });
  }
  return segments;
}

/**
 * @param {{ healthy: boolean }[]} segments
 * @returns {number} 0-100
 */
export function uptimePct(segments) {
  if (!segments?.length) return 0;
  return Math.round(
    (segments.filter((s) => s.healthy).length / HEARTBEAT_SEGMENTS) * 100,
  );
}
