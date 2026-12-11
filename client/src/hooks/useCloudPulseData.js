import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createIncident,
  createService,
  deleteService,
  fetchHealth,
  fetchIncidents,
  fetchServices,
  getAgentLogs,
  pingAllServices as pingAllServicesRequest,
  pingService,
  remediateIncident,
  runAgentAutopilot,
  setApiErrorListener,
  updateIncidentStatus,
} from '../api/client';

/**
 * Custom hook managing CloudPulse services, incidents, SRE agent runs, and live refresh.
 * Auto-sync polls every `autoSyncMs` while `autoSync` is enabled (default 15s),
 * pausing while the tab is hidden so a quiet background tab makes no requests.
 */
export function useCloudPulseData(autoSyncMs = 15000) {
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [agentLogs, setAgentLogs] = useState([]);
  const [databaseMode, setDatabaseMode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [backendError, setBackendError] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [autoSync, setAutoSync] = useState(true);
  const [autoHealMode, setAutoHealMode] = useState(false);
  const [pingingAll, setPingingAll] = useState(false);
  const [runningAutopilot, setRunningAutopilot] = useState(false);
  const [remediatingId, setRemediatingId] = useState(null);
  const [pingingIds, setPingingIds] = useState(() => new Set());
  const [deletingIds, setDeletingIds] = useState(() => new Set());
  const [updatingIncidentIds, setUpdatingIncidentIds] = useState(() => new Set());
  const notificationIdRef = useRef(0);
  const autopilotLockRef = useRef(false);

  const pushNotification = useCallback((type, message) => {
    const id = ++notificationIdRef.current;
    setNotifications((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
    }, 5000);
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    setApiErrorListener(({ message, isNetworkError }) => {
      if (isNetworkError) {
        setBackendError(message);
      }
      pushNotification('error', message);
    });
    return () => setApiErrorListener(null);
  }, [pushNotification]);

  const loadData = useCallback(async ({ isInitial = false } = {}) => {
    if (isInitial) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const [servicesData, incidentsData, logsData, healthData] = await Promise.all([
        fetchServices(),
        fetchIncidents(),
        getAgentLogs(),
        fetchHealth().catch(() => null),
      ]);
      setServices(servicesData);
      setIncidents(incidentsData);
      setAgentLogs(logsData);
      if (healthData?.databaseMode) {
        setDatabaseMode(healthData.databaseMode);
      }
      setBackendError(null);
    } catch (err) {
      if (err.isNetworkError) {
        setBackendError(err.message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData({ isInitial: true });
  }, [loadData]);

  // Live polling: gentle 15s auto-sync, skipped while the tab is hidden.
  useEffect(() => {
    if (!autoSync) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      loadData({ isInitial: false });
    }, autoSyncMs);
    return () => clearInterval(id);
  }, [autoSync, autoSyncMs, loadData]);

  const triggerAutopilot = useCallback(async () => {
    if (autopilotLockRef.current) return null;
    autopilotLockRef.current = true;
    setRunningAutopilot(true);

    try {
      const result = await runAgentAutopilot();
      await loadData();
      pushNotification(
        'success',
        result?.summary ||
          `SRE Autopilot completed (${result?.remediatedCount ?? 0} action(s)).`
      );
      return result;
    } finally {
      autopilotLockRef.current = false;
      setRunningAutopilot(false);
    }
  }, [loadData, pushNotification]);

  const triggerIncidentRemediation = useCallback(
    async (incidentId) => {
      setRemediatingId(incidentId);
      try {
        const result = await remediateIncident(incidentId);
        await loadData();
        const action = result?.action;
        const latencyDelta = action
          ? ` (${action.beforeLatencyMs}ms → ${action.afterLatencyMs}ms)`
          : '';
        pushNotification(
          'success',
          `SRE Agent resolved incident${latencyDelta}. Service status: ${result?.serviceStatus || 'Operational'}.`
        );
        return result;
      } finally {
        setRemediatingId(null);
      }
    },
    [loadData, pushNotification]
  );

  // Auto-Heal Mode: automatically runs SRE Autopilot whenever unhealthy services are detected.
  useEffect(() => {
    if (!autoHealMode || loading || backendError || autopilotLockRef.current) {
      return;
    }

    const hasUnhealthyService = services.some(
      (svc) => svc.status === 'Outage' || svc.status === 'Degraded'
    );
    const hasOpenIncident = incidents.some((inc) => inc.status !== 'Resolved');

    if (hasUnhealthyService || hasOpenIncident) {
      triggerAutopilot().catch(() => {});
    }
  }, [
    autoHealMode,
    loading,
    backendError,
    services,
    incidents,
    triggerAutopilot,
  ]);

  const pingAll = useCallback(async () => {
    setPingingAll(true);
    try {
      const result = await pingAllServicesRequest();
      await loadData();
      const updated = result?.data || [];
      const operational = updated.filter((s) => s.status === 'Operational').length;
      const degraded = updated.filter((s) => s.status === 'Degraded').length;
      const outage = updated.filter((s) => s.status === 'Outage').length;
      pushNotification(
        outage > 0 ? 'error' : 'success',
        updated.length === 0
          ? 'No services to check yet.'
          : `Checked ${updated.length} service${updated.length === 1 ? '' : 's'}: ${operational} operational, ${degraded} degraded, ${outage} outage.`
      );
      return result;
    } finally {
      setPingingAll(false);
    }
  }, [loadData, pushNotification]);

  const registerService = useCallback(
    async (payload) => {
      const created = await createService(payload);
      await loadData();
      pushNotification('success', `Registered "${created.name}" for monitoring.`);
      return created;
    },
    [loadData, pushNotification]
  );

  const runHealthCheck = useCallback(
    async (serviceId) => {
      setPingingIds((prev) => new Set(prev).add(serviceId));
      try {
        const result = await pingService(serviceId);
        await loadData();
        const pingStatus = result?.ping?.status || 'Checked';
        const latency = result?.ping?.latencyMs;
        pushNotification(
          pingStatus === 'Outage' ? 'error' : 'success',
          `Health check completed: ${pingStatus} (${latency} ms)`
        );
        return result;
      } finally {
        setPingingIds((prev) => {
          const next = new Set(prev);
          next.delete(serviceId);
          return next;
        });
      }
    },
    [loadData, pushNotification]
  );

  const removeService = useCallback(
    async (serviceId) => {
      setDeletingIds((prev) => new Set(prev).add(serviceId));
      try {
        const result = await deleteService(serviceId);
        await loadData();
        const deletedCount = result?.deletedIncidentsCount ?? 0;
        pushNotification(
          'success',
          deletedCount > 0
            ? `Deleted service and ${deletedCount} linked incident(s).`
            : 'Service deleted.'
        );
      } finally {
        setDeletingIds((prev) => {
          const next = new Set(prev);
          next.delete(serviceId);
          return next;
        });
      }
    },
    [loadData, pushNotification]
  );

  const reportIncident = useCallback(
    async (payload) => {
      const result = await createIncident(payload);
      await loadData();
      pushNotification(
        'success',
        `Incident reported. Service status: ${result?.serviceStatus || 'Updated'}.`
      );
      return result;
    },
    [loadData, pushNotification]
  );

  const changeIncidentStatus = useCallback(
    async (incidentId, status) => {
      setUpdatingIncidentIds((prev) => new Set(prev).add(incidentId));
      try {
        const result = await updateIncidentStatus(incidentId, status);
        await loadData();
        pushNotification(
          'success',
          status === 'Resolved'
            ? `Incident resolved. Linked service is now ${result?.serviceStatus || 'updated'}.`
            : `Incident status updated to ${status}.`
        );
        return result;
      } finally {
        setUpdatingIncidentIds((prev) => {
          const next = new Set(prev);
          next.delete(incidentId);
          return next;
        });
      }
    },
    [loadData, pushNotification]
  );

  return {
    services,
    incidents,
    agentLogs,
    databaseMode,
    loading,
    refreshing,
    autoSync,
    setAutoSync,
    autoHealMode,
    setAutoHealMode,
    pingingAll,
    runningAutopilot,
    remediatingId,
    backendError,
    notifications,
    pingingIds,
    deletingIds,
    updatingIncidentIds,
    dismissNotification,
    refreshAll: () => loadData({ isInitial: false }),
    pingAll,
    triggerAutopilot,
    triggerIncidentRemediation,
    registerService,
    runHealthCheck,
    removeService,
    reportIncident,
    changeIncidentStatus,
  };
}
