import { useState } from 'react';
import { Loader2, Server, X } from 'lucide-react';
import { isValidHttpUrl } from '../utils/formatters';

const ENVIRONMENTS = ['Production', 'Staging', 'Development'];

export function AddServiceModal({ isOpen, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [environment, setEnvironment] = useState('Production');
  const [validationError, setValidationError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const resetAndClose = () => {
    if (submitting) return;
    setName('');
    setEndpointUrl('');
    setEnvironment('Production');
    setValidationError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const trimmedName = name.trim();
    const trimmedUrl = endpointUrl.trim();

    if (!trimmedName) {
      setValidationError('Service name is required.');
      return;
    }

    if (!trimmedUrl || !isValidHttpUrl(trimmedUrl)) {
      setValidationError(
        'Please enter a valid HTTP or HTTPS endpoint URL (e.g. https://api.example.com/health).'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: trimmedName,
        endpointUrl: trimmedUrl,
        environment,
      });
      setName('');
      setEndpointUrl('');
      setEnvironment('Production');
      onClose();
    } catch (err) {
      setValidationError(err.message || 'Failed to register service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-service-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200/70 bg-white/90 shadow-soft backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-slate-200/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-emerald-50/80 p-2 text-emerald-600">
              <Server className="h-4 w-4" />
            </div>
            <h2
              id="add-service-title"
              className="text-base font-semibold text-slate-800"
            >
              Register Microservice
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
              htmlFor="service-name"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Service Name
            </label>
            <input
              id="service-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Billing Webhook Worker"
              className="mt-1.5 w-full rounded-lg border border-slate-200/70 px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="service-url"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Health Check URL
            </label>
            <input
              id="service-url"
              type="url"
              value={endpointUrl}
              onChange={(e) => setEndpointUrl(e.target.value)}
              placeholder="https://billing.cloudpulse.internal/health"
              className="mt-1.5 w-full rounded-lg border border-slate-200/70 px-3.5 py-2 font-mono text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="service-env"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Environment
            </label>
            <select
              id="service-env"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200/70 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/90 px-4 py-2 text-xs font-semibold text-white shadow-soft transition duration-200 hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Register Service
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddServiceModal;
