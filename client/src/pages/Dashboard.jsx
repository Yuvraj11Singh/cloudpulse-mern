import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Plus,
  RefreshCw,
  Server,
  ShieldAlert,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import MetricsBar from '../components/MetricsBar';
import SearchInput from '../components/SearchInput';
import ServiceCard from '../components/ServiceCard';
import ServiceDetailDrawer from '../components/ServiceDetailDrawer';
import AddServiceModal from '../components/AddServiceModal';
import IncidentRow from '../components/IncidentRow';
import ReportIncidentModal from '../components/ReportIncidentModal';
import { useCloudPulseData } from '../hooks/useCloudPulseData';

const ENV_FILTERS = ['All', 'Production', 'Staging', 'Development'];
const INCIDENT_FILTERS = ['All', 'Open', 'Resolved'];

export function Dashboard() {
  const {
    services,
    incidents,
    loading,
    refreshing,
    pingingAll,
    autoSync,
    setAutoSync,
    backendError,
    notifications,
    pingingIds,
    deletingIds,
    updatingIncidentIds,
    dismissNotification,
    refreshAll,
    pingAll,
    registerService,
    runHealthCheck,
    removeService,
    reportIncident,
    changeIncidentStatus,
  } = useCloudPulseData();

  const [envFilter, setEnvFilter] = useState('All');
  const [incidentFilter, setIncidentFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [isReportIncidentOpen, setIsReportIncidentOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  // Derive from the live list so the drawer stays current after pings;
  // a deleted service simply resolves to null and the drawer closes.
  const selectedService = useMemo(
    () => services.find((s) => s._id === selectedServiceId) || null,
    [services, selectedServiceId],
  );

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
          svc.endpointUrl.toLowerCase().includes(q)
      );
    }
    return result;
  }, [services, envFilter, searchQuery]);

  const filteredIncidents = useMemo(() => {
    if (incidentFilter === 'Open') {
      return incidents.filter((inc) => inc.status !== 'Resolved');
    }
    if (incidentFilter === 'Resolved') {
      return incidents.filter((inc) => inc.status === 'Resolved');
    }
    return incidents;
  }, [incidents, incidentFilter]);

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
    const resolvedCount = incidents.length - openCount;
    return {
      All: incidents.length,
      Open: openCount,
      Resolved: resolvedCount,
    };
  }, [incidents]);

  return (
    <div className="min-h-screen text-slate-800">
      <Navbar
        services={services}
        backendError={backendError}
        refreshing={refreshing}
        pingingAll={pingingAll}
        autoSync={autoSync}
        onAutoSyncChange={setAutoSync}
        onRefresh={refreshAll}
        onPingAll={pingAll}
        onOpenAddService={() => setIsAddServiceOpen(true)}
        onOpenReportIncident={() => setIsReportIncidentOpen(true)}
      />

      <main className="relative mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {backendError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-200/70 bg-rose-50/80 px-5 py-4 text-rose-800 shadow-soft backdrop-blur-md"
          >
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <h2 className="text-sm font-semibold">
                  Backend Connection Unavailable
                </h2>
                <p className="mt-0.5 text-xs text-rose-600">{backendError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshAll}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/90 px-3.5 py-2 text-xs font-semibold text-white shadow-soft transition duration-200 hover:bg-rose-500 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              Retry Connection
            </button>
          </div>
        )}

        <MetricsBar services={services} incidents={incidents} loading={loading} />

        {/* Service Health Grid */}
        <section aria-labelledby="service-health-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2
                id="service-health-heading"
                className="font-display text-lg font-bold tracking-tight text-slate-800"
              >
                Service Health Grid
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Real-time microservice status, latency telemetry, and on-demand health probes
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={searchQuery}
                onSearch={setSearchQuery}
                onClear={() => setSearchQuery('')}
                placeholder="Search services, URLs..."
              />
              <div
                role="tablist"
                aria-label="Filter services by environment"
                className="inline-flex rounded-lg border border-slate-200/70 bg-white/85 backdrop-blur-md p-1 shadow-soft"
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
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition duration-200 ${
                        active
                          ? 'bg-slate-800/90 text-white shadow-soft'
                          : 'text-slate-500 hover:bg-white/70 hover:text-slate-700'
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

              <button
                type="button"
                onClick={() => setIsAddServiceOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200/70 bg-white/85 px-3 py-2 text-xs font-semibold text-slate-700 shadow-soft backdrop-blur-md transition duration-200 hover:bg-white/90 hover:text-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Register Service
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-52 animate-pulse rounded-xl border border-slate-200/70 bg-white/85 p-5 shadow-soft backdrop-blur-md"
                >
                  <div className="h-4 w-24 rounded bg-slate-200" />
                  <div className="mt-3 h-5 w-48 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-56 rounded bg-slate-100" />
                  <div className="mt-6 h-14 rounded-lg bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200/70 bg-white/85 px-6 py-14 text-center shadow-soft backdrop-blur-md">
              <Server className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="mt-3 text-sm font-semibold text-slate-700">
                {services.length === 0
                  ? 'No services registered yet'
                  : searchQuery.trim()
                    ? 'No services match your search'
                    : `No ${envFilter} services found`}
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                {services.length === 0
                  ? 'Register your first microservice endpoint to begin tracking uptime and latency.'
                  : searchQuery.trim()
                    ? 'Try a different name or URL, or clear the search to see every service.'
                    : 'Switch environment filters or register a new service in this environment.'}
              </p>
              <button
                type="button"
                onClick={() => setIsAddServiceOpen(true)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-slate-800/90 px-4 py-2 text-xs font-semibold text-white shadow-soft transition duration-200 hover:bg-slate-800"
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

        {/* Incident Management Board */}
        <section aria-labelledby="incident-board-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2
                id="incident-board-heading"
                className="font-display text-lg font-bold tracking-tight text-slate-800"
              >
                Incident Management Board
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Track active disruptions; resolving all open incidents automatically restores service health
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter incidents by status"
                className="inline-flex rounded-lg border border-slate-200/70 bg-white/85 p-1 shadow-soft backdrop-blur-md"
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
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition duration-200 ${
                        active
                          ? 'bg-slate-800/90 text-white shadow-soft'
                          : 'text-slate-500 hover:bg-white/70 hover:text-slate-700'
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

              <button
                type="button"
                onClick={() => setIsReportIncidentOpen(true)}
                disabled={services.length === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/90 px-3 py-2 text-xs font-semibold text-white shadow-soft transition duration-200 hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Report Incident
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white/85 shadow-soft backdrop-blur-md">
            {loading ? (
              <div className="divide-y divide-slate-100/70">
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
                <h3 className="mt-3 text-sm font-semibold text-slate-700">
                  {incidentFilter === 'Open'
                    ? 'No open incidents'
                    : incidentFilter === 'Resolved'
                      ? 'No resolved incidents recorded'
                      : 'No incidents logged yet'}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {incidentFilter === 'Open'
                    ? 'All monitored services are clear of active incident reports.'
                    : 'Incidents logged for registered services will appear here.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/60">
                {filteredIncidents.map((incident) => (
                  <IncidentRow
                    key={incident._id}
                    incident={incident}
                    isUpdating={updatingIncidentIds.has(incident._id)}
                    onStatusChange={changeIncidentStatus}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Toast notifications from Axios interceptor & actions */}
      {notifications.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
        >
          {notifications.map((note) => (
            <div
              key={note.id}
              className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-soft backdrop-blur-md ${
                note.type === 'error'
                  ? 'border-rose-200/70 bg-rose-50/90 text-rose-700'
                  : 'border-slate-200/70 bg-white/90 text-slate-700'
              }`}
            >
              <div className="flex items-start gap-2">
                {note.type === 'error' ? (
                  <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                )}
                <span>{note.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(note.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-slate-400 transition duration-200 hover:bg-slate-100/70 hover:text-slate-600"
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
    </div>
  );
}

export default Dashboard;
