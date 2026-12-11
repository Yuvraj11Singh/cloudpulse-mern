import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatTimestamp } from '../utils/formatters';

export function PostMortemCard({ postMortem, compact = false }) {
  const [expanded, setExpanded] = useState(false);

  if (!postMortem) return null;

  return (
    <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-50/40">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50/80"
      >
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
          View AI Post-Mortem
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-emerald-700">
          {postMortem.generatedAt && !compact
            ? formatTimestamp(postMortem.generatedAt)
            : null}
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-emerald-500/20 bg-white/80 px-3.5 py-3 text-xs text-slate-700">
          <div>
            <h5 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <FileText className="h-3 w-3 text-slate-400" />
              Root Cause
            </h5>
            <p className="mt-1 leading-relaxed text-slate-800">
              {postMortem.rootCause}
            </p>
          </div>

          <div>
            <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Impact Summary
            </h5>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-700">
              {postMortem.impactSummary}
            </p>
          </div>

          {Array.isArray(postMortem.remediationSteps) &&
            postMortem.remediationSteps.length > 0 && (
              <div>
                <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Remediation Steps
                </h5>
                <ul className="mt-1.5 space-y-1">
                  {postMortem.remediationSteps.map((step, idx) => (
                    <li
                      key={idx}
                      className="rounded border border-slate-200/70 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-slate-700"
                    >
                      {step}
                    </li>
                  ))}
                </ul>
              </div>
            )}

          <div>
            <h5 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              Prevention Action
            </h5>
            <p className="mt-1 leading-relaxed text-slate-800">
              {postMortem.preventionAction}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default PostMortemCard;
