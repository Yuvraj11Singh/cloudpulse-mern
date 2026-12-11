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
    backendError,
    notifications,
    pingingIds,
    deletingIds,
    updatingIncidentIds,
    dismissNotification,
    refreshAll,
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        services={services}
        backendError={backendError}
        refreshing={refreshing}
        onRefresh={refreshAll}
        onOpenAddService={() => setIsAddServiceOpen(true)}
        onOpenReportIncident={() => setIsReportIncidentOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-7 sm:px-6 lg:px-8">
        {backendError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-300 bg-rose-50 px-5 py-4 text-rose-900 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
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

        <MetricsBar services={services} incidents={incidents} loading={loading} />

        {/* Service Health Grid */}
        <section aria-labelledby="service-health-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="service-health-heading"
                className="text-base font-bold tracking-tight text-slate-900"
              >
                Service Health Grid
              </h2>
              <p className="text-xs text-slate-500">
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
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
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
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Register Service
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-4 w-24 rounded bg-slate-200" />
                  <div className="mt-3 h-5 w-48 rounded bg-slate-200" />
                  <div className="mt-2 h-3 w-56 rounded bg-slate-100" />
                  <div className="mt-6 h-14 rounded-lg bg-slate-100" />
                </div>
              ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Server className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {services.length === 0
                  ? 'No services registered yet'
                  : `No ${envFilter} services found`}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {services.length === 0
                  ? 'Register your first microservice endpoint to begin tracking uptime and latency.'
                  : 'Switch environment filters or register a new service in this environment.'}
              </p>
              <button
                type="button"
                onClick={() => setIsAddServiceOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Register Service
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((service) => (
                <ServiceCard
                  key={service._id}
                  service={service}
                  isPinging={pingingIds.has(service._id)}
                  isDeleting={deletingIds.has(service._id)}
                  onPing={runHealthCheck}
                  onDelete={removeService}
                />
              ))}
            </div>
          )}
        </section>

        {/* Incident Management Board */}
        <section aria-labelledby="incident-board-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="incident-board-heading"
                className="text-base font-bold tracking-tight text-slate-900"
              >
                Incident Management Board
              </h2>
              <p className="text-xs text-slate-500">
                Track active disruptions; resolving all open incidents automatically restores service health
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter incidents by status"
                className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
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
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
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
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Report Incident
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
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
              <div className="px-6 py-12 text-center">
                <ShieldAlert className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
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
              <div className="divide-y divide-slate-200">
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
              className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${
                note.type === 'error'
                  ? 'border-rose-300 bg-rose-950 text-rose-100'
                  : 'border-slate-700 bg-slate-900 text-slate-100'
              }`}
            >
              <div className="flex items-start gap-2">
                {note.type === 'error' ? (
                  <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                )}
                <span>{note.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissNotification(note.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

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
