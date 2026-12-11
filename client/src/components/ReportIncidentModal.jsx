import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const INITIAL_STATUSES = ['Investigating', 'Identified', 'Monitoring'];

export function ReportIncidentModal({
  isOpen,
  services,
  onClose,
  onSubmit,
}) {
  const [serviceId, setServiceId] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('High');
  const [status, setStatus] = useState('Investigating');
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && services.length > 0 && !serviceId) {
      setServiceId(services[0]._id);
    }
  }, [isOpen, services, serviceId]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (submitting) return;
    setTitle('');
    setSeverity('High');
    setStatus('Investigating');
    setDescription('');
    setValidationError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (!serviceId) {
      setValidationError('Please select the affected service.');
      return;
    }

    if (!title.trim()) {
      setValidationError('Incident title is required.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        serviceId,
        title: title.trim(),
        severity,
        status,
        description: description.trim(),
      });
      setTitle('');
      setDescription('');
      setSeverity('High');
      setStatus('Investigating');
      onClose();
    } catch (err) {
      setValidationError(err.message || 'Failed to report incident.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-incident-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200/70 bg-white/90 shadow-soft backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-200/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-rose-50/80 p-2 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2
              id="report-incident-title"
              className="text-base font-semibold text-slate-800"
            >
              Report Incident
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {validationError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {validationError}
            </div>
          )}

          <div>
            <label
              htmlFor="incident-service"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Affected Service
            </label>
            <select
              id="incident-service"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200/70 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
            >
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name} ({svc.environment})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="incident-title"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Incident Title
            </label>
            <input
              id="incident-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Elevated 502 responses from upstream gateway"
              className="mt-1.5 w-full rounded-lg border border-slate-200/70 px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="incident-severity"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Severity
              </label>
              <select
                id="incident-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200/70 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-500">
                High/Critical marks service Outage; Low/Medium marks Degraded.
              </p>
            </div>

            <div>
              <label
                htmlFor="incident-status"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Initial Status
              </label>
              <select
                id="incident-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200/70 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              >
                {INITIAL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="incident-description"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Description
            </label>
            <textarea
              id="incident-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Impact scope, failing regions, error rates, or mitigation steps..."
              className="mt-1.5 w-full rounded-lg border border-slate-200/70 px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/60 pt-4">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200/70 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white/80"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/90 px-4 py-2 text-xs font-semibold text-white shadow-soft transition duration-200 hover:bg-rose-500 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Submit Incident
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReportIncidentModal;
