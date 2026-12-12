import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const STALE_ENDPOINT_MS = 2 * 60 * 1000;
const ROUTINE_MAINTENANCE_MS = 30 * 1000;

/**
 * Custom hook managing CloudPulse services, incidents, SRE agent runs,
 * 30s background routine auto-maintenance, and rich task-completion notifications.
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
  const [agentActivities, setAgentActivities] = useState([]);
  const [autoSync, setAutoSync] = useState(true);
  const [autoHealMode, setAutoHealMode] = useState(false);
  const [routineMaintenance, setRoutineMaintenance] = useState(true);
  const [pingingAll, setPingingAll] = useState(false);
  const [runningAutopilot, setRunningAutopilot] = useState(false);
  const [remediatingId, setRemediatingId] = useState(null);
  const [pingingIds, setPingingIds] = useState(() => new Set());
  const [deletingIds, setDeletingIds] = useState(() => new Set());
  const [updatingIncidentIds, setUpdatingIncidentIds] = useState(() => new Set());

  const notificationIdRef = useRef(0);
  const activityIdRef = useRef(0);
  const autopilotLockRef = useRef(false);
  const routineInFlightRef = useRef(false);
  const servicesRef = useRef([]);
  const incidentsRef = useRef([]);
  const backendErrorRef = useRef(null);

  servicesRef.current = services;
  incidentsRef.current = incidents;
  backendErrorRef.current = backendError;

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

  const recordAgentActivity = useCallback(
    ({
      status = 'completed',
      title,
      detail = '',
      serviceName = null,
      latencyDelta = null,
      source = 'background',
    }) => {
      const entry = {
        id: `act-${++activityIdRef.current}`,
        status,
        title,
        detail,
        serviceName,
        latencyDelta,
        source,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setAgentActivities((prev) => [entry, ...prev].slice(0, 40));
      return entry;
    },
    []
  );

  const markAllActivitiesRead = useCallback(() => {
    setAgentActivities((prev) =>
      prev.map((item) => (item.read ? item : { ...item, read: true }))
    );
  }, []);

  const unreadActivitiesCount = useMemo(
    () => agentActivities.filter((item) => !item.read).length,
    [agentActivities]
  );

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
      const [servicesData, incidentsData, logsData, healthData] =
        await Promise.all([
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

  const triggerAutopilot = useCallback(
    async ({ trigger = 'autopilot', source = 'manual' } = {}) => {
      if (autopilotLockRef.current) return null;
      autopilotLockRef.current = true;
      setRunningAutopilot(true);

      try {
        const result = await runAgentAutopilot(trigger);
        await loadData();

        const actions = result?.actions || [];
        if (actions.length > 0) {
          actions.forEach((act) => {
            const svcName = act.serviceId?.name || 'Service';
            const delta = `${act.beforeLatencyMs}ms → ${act.afterLatencyMs}ms`;
            recordAgentActivity({
              status: 'completed',
              title: `SRE Agent auto-healed ${svcName}`,
              detail: act.runbookExecuted,
              serviceName: svcName,
              latencyDelta: delta,
              source,
            });
          });
          if (actions.length === 1) {
            const single = actions[0];
            pushNotification(
              'success',
              `SRE Agent auto-healed ${single.serviceId?.name || 'Service'} (${single.beforeLatencyMs}ms → ${single.afterLatencyMs}ms)`
            );
          } else {
            pushNotification(
              'success',
              result?.summary ||
                `SRE Autopilot remediated ${actions.length} service(s).`
            );
          }
        } else {
          const total = servicesRef.current.length;
          recordAgentActivity({
            status: 'all_clear',
            title: 'Routine health sweep completed',
            detail: `${total}/${total} services operational`,
            source,
          });
          pushNotification(
            'success',
            `Routine health sweep completed: ${total}/${total} services operational`
          );
        }

        return result;
      } catch (err) {
        recordAgentActivity({
          status: 'action_needed',
          title: 'SRE Autopilot encountered an issue',
          detail: err.message || 'Unable to complete sweep',
          source,
        });
        throw err;
      } finally {
        autopilotLockRef.current = false;
        setRunningAutopilot(false);
      }
    },
    [loadData, pushNotification, recordAgentActivity]
  );

  const triggerIncidentRemediation = useCallback(
    async (incidentId) => {
      setRemediatingId(incidentId);
      try {
        const result = await remediateIncident(incidentId);
        await loadData();
        const action = result?.action;
        const svcName = action?.serviceId?.name || 'Service';
        const delta = action
          ? `${action.beforeLatencyMs}ms → ${action.afterLatencyMs}ms`
          : null;
        recordAgentActivity({
          status: 'completed',
          title: `AI Auto-Heal resolved ${svcName}`,
          detail: action?.runbookExecuted || 'Autonomous incident remediation',
          serviceName: svcName,
          latencyDelta: delta,
          source: 'manual',
        });
        pushNotification(
          'success',
          `SRE Agent resolved incident${delta ? ` (${delta})` : ''}. Service status: ${result?.serviceStatus || 'Operational'}.`
        );
        return result;
      } finally {
        setRemediatingId(null);
      }
    },
    [loadData, pushNotification, recordAgentActivity]
  );

  // Immediate Auto-Heal Mode: remediates as soon as unhealthy services or open incidents appear.
  useEffect(() => {
    if (!autoHealMode || loading || backendError || autopilotLockRef.current) {
      return;
    }

    const hasUnhealthyService = services.some(
      (svc) => svc.status === 'Outage' || svc.status === 'Degraded'
    );
    const hasOpenIncident = incidents.some((inc) => inc.status !== 'Resolved');

    if (hasUnhealthyService || hasOpenIncident) {
      triggerAutopilot({ trigger: 'autopilot', source: 'background' }).catch(
        () => {}
      );
    }
  }, [
    autoHealMode,
    loading,
    backendError,
    services,
    incidents,
    triggerAutopilot,
  ]);

  // Background Routine Auto-Maintenance Worker (every 30s):
  // 1) Auto-pings stale endpoints (lastCheckedAt > 2m old)
  // 2) Auto-remediates any Degraded/Outage services or open incidents
  useEffect(() => {
    if (!routineMaintenance) return undefined;

    const runCycle = async () => {
      if (
        document.visibilityState === 'hidden' ||
        backendErrorRef.current ||
        autopilotLockRef.current ||
        routineInFlightRef.current
      ) {
        return;
      }

      const currentServices = servicesRef.current;
      const currentIncidents = incidentsRef.current;
      if (currentServices.length === 0) return;

      routineInFlightRef.current = true;
      try {
        const now = Date.now();
        const hasStaleEndpoints = currentServices.some((svc) => {
          if (!svc.lastCheckedAt) return true;
          const checkedMs = new Date(svc.lastCheckedAt).getTime();
          return Number.isNaN(checkedMs) || now - checkedMs > STALE_ENDPOINT_MS;
        });

        let latestServices = currentServices;
        if (hasStaleEndpoints) {
          const pingRes = await pingAllServicesRequest();
          if (Array.isArray(pingRes?.data)) {
            latestServices = pingRes.data;
          }
        }

        const hasUnhealthy = latestServices.some(
          (svc) => svc.status === 'Outage' || svc.status === 'Degraded'
        );
        const hasOpenIncidents = currentIncidents.some(
          (inc) => inc.status !== 'Resolved'
        );

        if (hasUnhealthy || hasOpenIncidents) {
          await triggerAutopilot({ trigger: 'scheduled', source: 'background' });
        } else if (hasStaleEndpoints) {
          await loadData();
          const total = latestServices.length;
          recordAgentActivity({
            status: 'all_clear',
            title: 'Routine health sweep completed',
            detail: `${total}/${total} services operational`,
            source: 'background',
          });
          pushNotification(
            'success',
            `Routine health sweep completed: ${total}/${total} services operational`
          );
        }
      } catch (err) {
        recordAgentActivity({
          status: 'action_needed',
          title: 'Routine maintenance check failed',
          detail: err.message || 'Unable to complete scheduled sweep',
          source: 'background',
        });
      } finally {
        routineInFlightRef.current = false;
      }
    };

    const intervalId = setInterval(runCycle, ROUTINE_MAINTENANCE_MS);
    return () => clearInterval(intervalId);
  }, [routineMaintenance, loadData, pushNotification, recordAgentActivity, triggerAutopilot]);

  const pingAll = useCallback(async () => {
    setPingingAll(true);
    try {
      const result = await pingAllServicesRequest();
      await loadData();
      const updated = result?.data || [];
      const operational = updated.filter((s) => s.status === 'Operational').length;
      const degraded = updated.filter((s) => s.status === 'Degraded').length;
      const outage = updated.filter((s) => s.status === 'Outage').length;
      const summaryText =
        updated.length === 0
          ? 'No services to check yet.'
          : `${operational}/${updated.length} operational, ${degraded} degraded, ${outage} outage.`;

      recordAgentActivity({
        status: outage > 0 || degraded > 0 ? 'action_needed' : 'all_clear',
        title: 'Fleet health probe completed',
        detail: summaryText,
        source: 'manual',
      });

      pushNotification(
        outage > 0 ? 'error' : 'success',
        updated.length === 0
          ? 'No services to check yet.'
          : `Checked ${updated.length} service${updated.length === 1 ? '' : 's'}: ${summaryText}`
      );
      return result;
    } finally {
      setPingingAll(false);
    }
  }, [loadData, pushNotification, recordAgentActivity]);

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

  const resolveAllOpenIncidents = useCallback(async () => {
    const openList = incidentsRef.current.filter(
      (inc) => inc.status !== 'Resolved'
    );
    if (openList.length === 0) {
      return { resolvedCount: 0, resolvedTitles: [] };
    }

    await Promise.all(
      openList.map((inc) => updateIncidentStatus(inc._id, 'Resolved'))
    );
    await loadData();

    recordAgentActivity({
      status: 'completed',
      title: `Resolved ${openList.length} open incident(s)`,
      detail: 'Generated AI Post-Mortems & restored service health',
      source: 'manual',
    });

    pushNotification(
      'success',
      `Resolved ${openList.length} open incident(s) and generated AI Post-Mortems.`
    );

    return {
      resolvedCount: openList.length,
      resolvedTitles: openList.map((inc) => inc.title),
    };
  }, [loadData, pushNotification, recordAgentActivity]);

  return {
    services,
    incidents,
    agentLogs,
    agentActivities,
    unreadActivitiesCount,
    markAllActivitiesRead,
    databaseMode,
    loading,
    refreshing,
    autoSync,
    setAutoSync,
    autoHealMode,
    setAutoHealMode,
    routineMaintenance,
    setRoutineMaintenance,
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
    resolveAllOpenIncidents,
    registerService,
    runHealthCheck,
    removeService,
    reportIncident,
    changeIncidentStatus,
  };
}
