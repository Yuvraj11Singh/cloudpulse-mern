import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Plus,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import TopHeader from '../components/TopHeader';
import MetricsBar from '../components/MetricsBar';
import SreAgentPanel, { SreAutopilotBanner } from '../components/SreAgentPanel';
import LatencyChart from '../components/LatencyChart';
import SystemBreakdownCard from '../components/SystemBreakdownCard';
import ServiceCard from '../components/ServiceCard';
import ServiceDetailDrawer from '../components/ServiceDetailDrawer';
import AddServiceModal from '../components/AddServiceModal';
import IncidentRow from '../components/IncidentRow';
import ReportIncidentModal from '../components/ReportIncidentModal';
import CopilotAssistant from '../components/CopilotAssistant';
import { useCloudPulseData } from '../hooks/useCloudPulseData';

const ENV_FILTERS = ['All', 'Production', 'Staging', 'Development'];
const INCIDENT_FILTERS = ['All', 'Open', 'Resolved'];

const STATUS_PRIORITY = { Outage: 0, Degraded: 1, Operational: 2 };

export function Dashboard() {
  const {
    services,
    incidents,
    agentLogs,
    agentActivities,
    unreadActivitiesCount,
    markAllActivitiesRead,
    databaseMode,
    loading,
    refreshing,
    pingingAll,
    autoSync,
    setAutoSync,
    autoHealMode,
    setAutoHealMode,
    routineMaintenance,
    setRoutineMaintenance,
    runningAutopilot,
    remediatingId,
    backendError,
    notifications,
    pingingIds,
    deletingIds,
    updatingIncidentIds,
    dismissNotification,
    refreshAll,
    pingAll,
    triggerAutopilot,
    triggerIncidentRemediation,
    resolveAllOpenIncidents,
    registerService,
    runHealthCheck,
    removeService,
    reportIncident,
    changeIncidentStatus,
  } = useCloudPulseData();

  const [activeTab, setActiveTab] = useState('overview');
  const [tourHighlightTab, setTourHighlightTab] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [envFilter, setEnvFilter] = useState('All');
  const [incidentFilter, setIncidentFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [isReportIncidentOpen, setIsReportIncidentOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  const selectedService = useMemo(
    () => services.find((s) => s._id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const unhealthyServices = useMemo(() => {
    return services
      .filter((svc) => svc.status === 'Outage' || svc.status === 'Degraded')
      .sort(
        (a, b) =>
          (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
      );
  }, [services]);

  const filteredServices = useMemo(() => {
    let result = services;
    if (envFilter !== 'All') {
      result = result.filter((svc) => svc.environment === envFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (svc) =>
          svc.name.toLowerCase().includes(q) ||
          svc.endpointUrl.toLowerCase().includes(q) ||
          svc.environment.toLowerCase().includes(q)
      );
    }
    return result;
  }, [services, envFilter, searchQuery]);

  const filteredIncidents = useMemo(() => {
    let result = incidents;
    if (incidentFilter === 'Open') {
      result = result.filter((inc) => inc.status !== 'Resolved');
    } else if (incidentFilter === 'Resolved') {
      result = result.filter((inc) => inc.status === 'Resolved');
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (inc) =>
          inc.title.toLowerCase().includes(q) ||
          (inc.description || '').toLowerCase().includes(q) ||
          (inc.serviceId?.name || '').toLowerCase().includes(q)
      );
    }
    return result;
  }, [incidents, incidentFilter, searchQuery]);

  const envCounts = useMemo(() => {
    return ENV_FILTERS.reduce((acc, env) => {
      acc[env] =
        env === 'All'
          ? services.length
          : services.filter((svc) => svc.environment === env).length;
      return acc;
    }, {});
  }, [services]);

  const incidentCounts = useMemo(() => {
    const openCount = incidents.filter((inc) => inc.status !== 'Resolved').length;
    return {
      All: incidents.length,
      Open: openCount,
      Resolved: incidents.length - openCount,
    };
  }, [incidents]);

  const metrics = useMemo(() => {
    const totalServices = services.length;
    const operationalCount = services.filter((s) => s.status === 'Operational').length;
    const degradedCount = services.filter((s) => s.status === 'Degraded').length;
    const outageCount = services.filter((s) => s.status === 'Outage').length;
    const uptimePct =
      totalServices > 0
        ? `${((operationalCount / totalServices) * 100).toFixed(1)}%`
        : '—';
    const avgLatency =
      totalServices > 0
        ? Math.round(
            services.reduce((sum, svc) => sum + (Number(svc.latencyMs) || 0), 0) /
              totalServices
          )
        : null;

    return {
      totalServices,
      operationalCount,
      degradedCount,
      outageCount,
      activeIncidents: incidentCounts.Open,
      resolvedIncidents: incidentCounts.Resolved,
      uptimePct,
      avgLatency,
    };
  }, [services, incidentCounts]);

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    if (val.trim() && activeTab === 'overview') {
      setActiveTab('services');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        tourHighlightTab={tourHighlightTab}
        services={services}
        incidents={incidents}
        agentLogs={agentLogs}
        autoSync={autoSync}
        onAutoSyncChange={setAutoSync}
        databaseMode={databaseMode}
        backendError={backendError}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-60">
        <TopHeader
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          servicesCount={services.length}
          refreshing={refreshing}
          pingingAll={pingingAll}
          onRefresh={refreshAll}
          onPingAll={pingAll}
          agentActivities={agentActivities}
          unreadActivitiesCount={unreadActivitiesCount}
          onMarkAllActivitiesRead={markAllActivitiesRead}
          onOpenReportIncident={() => setIsReportIncidentOpen(true)}
          onOpenAddService={() => setIsAddServiceOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {backendError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-900 shadow-soft"
            >
              <div className="flex items-start gap-3">
                <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                <div>
                  <h2 className="text-sm font-semibold">
                    Backend Connection Unavailable
                  </h2>
                  <p className="mt-0.5 text-xs text-rose-700">{backendError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={refreshAll}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                />
                Retry Connection
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div
              className={`space-y-6 rounded-2xl transition-all duration-500 ${
                tourHighlightTab === 'overview'
                  ? 'ring-2 ring-emerald-500/50 ring-offset-4 ring-offset-[#F8FAFC]'
                  : ''
              }`}
            >
              <MetricsBar
                services={services}
                incidents={incidents}
                loading={loading}
              />

              <SreAutopilotBanner
                services={services}
                incidents={incidents}
                agentLogs={agentLogs}
                runningAutopilot={runningAutopilot}
                autoHealMode={autoHealMode}
                routineMaintenance={routineMaintenance}
                backendError={backendError}
                onToggleAutoHeal={setAutoHealMode}
                onToggleRoutineMaintenance={setRoutineMaintenance}
                onRunAutopilot={() =>
                  triggerAutopilot({ trigger: 'autopilot', source: 'manual' })
                }
                onOpenAgentTab={() => setActiveTab('agent')}
              />

              {/* 2-Column Telemetry & Breakdown Row */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <LatencyChart
                  services={services}
                  loading={loading}
                  onSelectService={(svc) => setSelectedServiceId(svc._id)}
                />
                <SystemBreakdownCard
                  services={services}
                  incidents={incidents}
                  loading={loading}
                  onNavigateTab={setActiveTab}
                />
              </div>

              {/* Top Unhealthy Services */}
              <section aria-labelledby="unhealthy-services-heading" className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2
                      id="unhealthy-services-heading"
                      className="font-display text-sm font-bold tracking-tight text-slate-900"
                    >
                      Top Unhealthy Services
                    </h2>
                    <p className="text-xs text-slate-500">
                      Services currently experiencing Outage or Degraded latency
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('services')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
                  >
                    All Services ({services.length})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="h-48 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-soft"
                      />
                    ))}
                  </div>
                ) : unhealthyServices.length === 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-soft">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          All {services.length} monitored services are Operational
                        </p>
                        <p className="text-xs text-slate-500">
                          No degraded endpoints or active outages detected across environments.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('services')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      Inspect Fleet
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {unhealthyServices.slice(0, 3).map((service) => (
                      <ServiceCard
                        key={service._id}
                        service={service}
                        isPinging={pingingIds.has(service._id)}
                        isDeleting={deletingIds.has(service._id)}
                        onPing={runHealthCheck}
                        onDelete={removeService}
                        onSelect={(svc) => setSelectedServiceId(svc._id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* SERVICES TAB */}
          {activeTab === 'services' && (
            <section
              aria-labelledby="service-health-heading"
              className={`space-y-4 rounded-2xl transition-all duration-500 ${
                tourHighlightTab === 'services'
                  ? 'ring-2 ring-emerald-500/50 ring-offset-4 ring-offset-[#F8FAFC]'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Filter services by environment"
                  className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1 shadow-soft"
                >
                  {ENV_FILTERS.map((env) => {
                    const active = envFilter === env;
                    return (
                      <button
                        key={env}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setEnvFilter(env)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {env}
                        <span
                          className={`ml-1.5 font-mono text-[11px] ${
                            active ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {envCounts[env]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Showing {filteredServices.length} of {services.length} services
                </span>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-56 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-soft"
                    />
                  ))}
                </div>
              ) : filteredServices.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-6 py-14 text-center shadow-soft">
                  <Server className="mx-auto h-8 w-8 text-slate-300" />
                  <h3 className="mt-3 text-sm font-semibold text-slate-800">
                    {services.length === 0
                      ? 'No services registered yet'
                      : searchQuery.trim()
                        ? 'No services match your search'
                        : `No ${envFilter} services found`}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs text-slate-500">
                    {services.length === 0
                      ? 'Register your first microservice endpoint to begin tracking uptime and latency.'
                      : 'Adjust environment filters or clear your search query.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddServiceOpen(true)}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Register Service
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredServices.map((service) => (
                    <ServiceCard
                      key={service._id}
                      service={service}
                      isPinging={pingingIds.has(service._id)}
                      isDeleting={deletingIds.has(service._id)}
                      onPing={runHealthCheck}
                      onDelete={removeService}
                      onSelect={(svc) => setSelectedServiceId(svc._id)}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* INCIDENTS TAB */}
          {activeTab === 'incidents' && (
            <section
              aria-labelledby="incident-board-heading"
              className={`space-y-4 rounded-2xl transition-all duration-500 ${
                tourHighlightTab === 'incidents'
                  ? 'ring-2 ring-emerald-500/50 ring-offset-4 ring-offset-[#F8FAFC]'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Filter incidents by status"
                  className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1 shadow-soft"
                >
                  {INCIDENT_FILTERS.map((filter) => {
                    const active = incidentFilter === filter;
                    return (
                      <button
                        key={filter}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setIncidentFilter(filter)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        {filter}
                        <span
                          className={`ml-1.5 font-mono text-[11px] ${
                            active ? 'text-slate-300' : 'text-slate-400'
                          }`}
                        >
                          {incidentCounts[filter]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <span className="font-mono text-xs tabular-nums text-slate-500">
                  Showing {filteredIncidents.length} of {incidents.length} incidents
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-soft">
                {loading ? (
                  <div className="divide-y divide-slate-100">
                    {[1, 2, 3].map((idx) => (
                      <div key={idx} className="animate-pulse space-y-2 px-5 py-4">
                        <div className="h-4 w-40 rounded bg-slate-200" />
                        <div className="h-4 w-72 rounded bg-slate-100" />
                      </div>
                    ))}
                  </div>
                ) : filteredIncidents.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <ShieldAlert className="mx-auto h-8 w-8 text-slate-300" />
                    <h3 className="mt-3 text-sm font-semibold text-slate-800">
                      {incidentFilter === 'Open'
                        ? 'No open incidents'
                        : incidentFilter === 'Resolved'
                          ? 'No resolved incidents recorded'
                          : 'No incidents match your filter'}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {incidentFilter === 'Open'
                        ? 'All monitored services are clear of active incident reports.'
                        : 'Incidents logged for registered services will appear here.'}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2E8F0]">
                    {filteredIncidents.map((incident) => (
                      <IncidentRow
                        key={incident._id}
                        incident={incident}
                        isUpdating={updatingIncidentIds.has(incident._id)}
                        isRemediating={remediatingId === incident._id}
                        onStatusChange={changeIncidentStatus}
                        onAutoHeal={triggerIncidentRemediation}
                        onSelectService={(svc) =>
                          setSelectedServiceId(svc._id)
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* AI SRE AGENT TAB */}
          {activeTab === 'agent' && (
            <div
              className={`rounded-2xl transition-all duration-500 ${
                tourHighlightTab === 'agent'
                  ? 'ring-2 ring-emerald-500/50 ring-offset-4 ring-offset-[#F8FAFC]'
                  : ''
              }`}
            >
              <SreAgentPanel
                services={services}
                incidents={incidents}
                agentLogs={agentLogs}
                runningAutopilot={runningAutopilot}
                remediatingId={remediatingId}
                autoHealMode={autoHealMode}
                routineMaintenance={routineMaintenance}
                backendError={backendError}
                onToggleAutoHeal={setAutoHealMode}
                onToggleRoutineMaintenance={setRoutineMaintenance}
                onRunAutopilot={() =>
                  triggerAutopilot({ trigger: 'autopilot', source: 'manual' })
                }
              />
            </div>
          )}
        </main>
      </div>

      {/* Toast notifications */}
      {notifications.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 right-5 z-40 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
        >
          {notifications.map((note) => (
            <div
              key={note.id}
              className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-soft ${
                note.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-[#E2E8F0] bg-white text-slate-700'
              }`}
            >
              <div className="flex items-start gap-2">
                {note.type === 'error' ? (
                  <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                )}
                <span>{note.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(note.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ServiceDetailDrawer
        service={selectedService}
        incidents={incidents}
        isOpen={Boolean(selectedService)}
        onClose={() => setSelectedServiceId(null)}
        onPing={runHealthCheck}
        isPinging={
          selectedService ? pingingIds.has(selectedService._id) : false
        }
      />

      <AddServiceModal
        isOpen={isAddServiceOpen}
        onClose={() => setIsAddServiceOpen(false)}
        onSubmit={registerService}
      />

      <ReportIncidentModal
        isOpen={isReportIncidentOpen}
        services={services}
        onClose={() => setIsReportIncidentOpen(false)}
        onSubmit={reportIncident}
      />

      <CopilotAssistant
        services={services}
        incidents={incidents}
        agentLogs={agentLogs}
        agentActivities={agentActivities}
        metrics={metrics}
        onSelectTab={setActiveTab}
        onSelectService={setSelectedServiceId}
        onPingAll={pingAll}
        onPingService={runHealthCheck}
        onRunAutopilot={triggerAutopilot}
        onRegisterService={registerService}
        onReportIncident={reportIncident}
        onRemediateIncident={triggerIncidentRemediation}
        onResolveAllIncidents={resolveAllOpenIncidents}
        onTourStepChange={setTourHighlightTab}
      />
    </div>
  );
}

export default Dashboard;
