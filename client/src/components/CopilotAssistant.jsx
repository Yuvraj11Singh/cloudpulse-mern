import { Fragment, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Compass,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { buildCopilotPlan, TOUR_STEPS } from '../utils/copilotEngine';

const COMPACT_CHIPS = [
  { label: 'Start 4-Step Tour', action: 'tour' },
  { label: 'Fleet health', query: 'Summarize current fleet health' },
  { label: 'How SRE Agent works', query: 'How does the AI SRE Agent work?' },
  { label: 'Run Autopilot', query: 'Run a live Autopilot sweep' },
];

const INITIAL_WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  kind: 'welcome',
  text:
    'Hi! I am the **CloudPulse AI Guide**. Ask about live fleet health, inspect a service by name, trigger an SRE sweep, or take a quick guided tour.',
};

function renderInlineFormatting(line) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function FormattedMessage({ text }) {
  const lines = (text || '').split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, idx) => (
        <p key={idx} className="leading-relaxed">
          {renderInlineFormatting(line)}
        </p>
      ))}
    </div>
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function CopilotAssistant({
  services = [],
  incidents = [],
  agentLogs = [],
  metrics,
  onSelectTab,
  onSelectService,
  onPingAll,
  onRunAutopilot,
  onTourStepChange,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [executingAction, setExecutingAction] = useState(false);
  const [activeTourIndex, setActiveTourIndex] = useState(null);
  const [messages, setMessages] = useState(() => [INITIAL_WELCOME_MESSAGE]);

  const scrollEndRef = useRef(null);
  const inputRef = useRef(null);
  const msgCounterRef = useRef(1);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Sync spotlight highlight with active in-chat tour step while panel is open.
  useEffect(() => {
    if (!isOpen || activeTourIndex === null) {
      onTourStepChange?.(null);
      return;
    }
    const step = TOUR_STEPS[activeTourIndex];
    onTourStepChange?.(step ? step.tab : null);
  }, [isOpen, activeTourIndex, onTourStepChange]);

  // Cmd/Ctrl + / shortcut to toggle Copilot; Escape to close.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking, isOpen]);

  const nextId = () => `msg-${++msgCounterRef.current}`;

  const appendTextMessage = (role, text) => {
    setMessages((prev) => [...prev, { id: nextId(), role, kind: 'text', text }]);
  };

  const pushTourStepIntoChat = (stepIdx) => {
    const step = TOUR_STEPS[stepIdx];
    if (!step) return;
    setActiveTourIndex(stepIdx);
    onSelectTab?.(step.tab);
    setMessages((prev) => [
      ...prev,
      {
        id: nextId(),
        role: 'assistant',
        kind: 'tour',
        stepIndex: stepIdx,
      },
    ]);
  };

  const handleStartTour = () => {
    if (thinking || executingAction) return;
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: 'user', kind: 'text', text: 'Start 4-Step Tour' },
    ]);
    pushTourStepIntoChat(0);
  };

  const handleFinishTour = () => {
    setActiveTourIndex(null);
    onTourStepChange?.(null);
    appendTextMessage(
      'assistant',
      'Tour complete! You can ask about any service, run **Ping All Services**, or trigger **Run SRE Autopilot** anytime.'
    );
  };

  const handleResetChat = () => {
    if (thinking || executingAction) return;
    setActiveTourIndex(null);
    onTourStepChange?.(null);
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setInput('');
  };

  const handleQuery = async (rawQuery) => {
    const trimmed = rawQuery.trim();
    if (!trimmed || thinking || executingAction) return;

    appendTextMessage('user', trimmed);
    setInput('');
    setThinking(true);

    const plan = buildCopilotPlan(trimmed, {
      services,
      incidents,
      agentLogs,
      metrics,
    });

    await sleep(350);
    if (!isMountedRef.current) return;

    setThinking(false);

    if (plan.asyncCommand === 'startTour') {
      pushTourStepIntoChat(0);
      return;
    }

    // Exiting tour spotlight when user shifts to a non-tour query
    setActiveTourIndex(null);

    if (plan.navigateTab) {
      onSelectTab?.(plan.navigateTab);
    }
    if (plan.openServiceId) {
      onSelectService?.(plan.openServiceId);
    }

    appendTextMessage('assistant', plan.reply);

    if (plan.asyncCommand === 'autopilot') {
      setExecutingAction(true);
      try {
        const res = await onRunAutopilot?.();
        if (!isMountedRef.current) return;
        const count = res?.remediatedCount ?? 0;
        const summary =
          res?.summary || `Autopilot sweep completed (${count} action(s)).`;
        const runs =
          Array.isArray(res?.actions) && res.actions.length > 0
            ? '\n• ' +
              res.actions
                .map(
                  (a) =>
                    `**${a.serviceId?.name || 'Service'}**: \`${a.runbookExecuted}\` (${a.beforeLatencyMs}ms → ${a.afterLatencyMs}ms)`
                )
                .join('\n• ')
            : '';
        appendTextMessage('assistant', `**Autopilot Result:** ${summary}${runs}`);
      } catch (err) {
        if (!isMountedRef.current) return;
        appendTextMessage(
          'assistant',
          `Autopilot sweep failed: ${err.message || 'Check backend connection.'}`
        );
      } finally {
        if (isMountedRef.current) setExecutingAction(false);
      }
    } else if (plan.asyncCommand === 'pingAll') {
      setExecutingAction(true);
      try {
        const res = await onPingAll?.();
        if (!isMountedRef.current) return;
        const list = res?.data || [];
        const op = list.filter((s) => s.status === 'Operational').length;
        const deg = list.filter((s) => s.status === 'Degraded').length;
        const out = list.filter((s) => s.status === 'Outage').length;
        appendTextMessage(
          'assistant',
          `Probed **${list.length}** endpoints: **${op} Operational**, **${deg} Degraded**, **${out} Outage**.`
        );
      } catch (err) {
        if (!isMountedRef.current) return;
        appendTextMessage(
          'assistant',
          `Health probe failed: ${err.message || 'Check backend connection.'}`
        );
      } finally {
        if (isMountedRef.current) setExecutingAction(false);
      }
    }
  };

  const isBusy = thinking || executingAction;

  return (
    <>
      {/* Floating Copilot Trigger Pill */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Ask CloudPulse AI"
        aria-hidden={isOpen}
        tabIndex={isOpen ? -1 : 0}
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
          isOpen
            ? 'pointer-events-none translate-y-2 scale-95 opacity-0'
            : 'translate-y-0 scale-100 opacity-100'
        }`}
      >
        <Sparkles className="h-4 w-4 text-emerald-400" />
        <span className="whitespace-nowrap">Ask CloudPulse AI</span>
        <kbd className="hidden rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 sm:inline-block">
          ⌘/
        </kbd>
      </button>

      {/* Spacious Copilot Panel */}
      <aside
        role="dialog"
        aria-modal="false"
        aria-hidden={!isOpen}
        aria-label="CloudPulse AI Guide"
        className={`fixed bottom-5 right-5 z-50 flex w-[460px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl transition-all duration-200 ease-out ${
          isOpen
            ? 'translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-3 scale-95 opacity-0'
        }`}
      >
        {/* Ultra-Clean Dark-Slate Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-3 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <Bot className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate whitespace-nowrap text-xs font-bold tracking-tight">
                CloudPulse AI Guide
              </h2>
              <p className="whitespace-nowrap font-mono text-[10px] text-slate-400">
                Live telemetry · ⌘/
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleResetChat}
              disabled={isBusy}
              title="Reset conversation"
              aria-label="Reset conversation"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close CloudPulse AI Guide"
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Generous Scrollable Message Area */}
        <div className="h-[460px] max-h-[72vh] space-y-3.5 overflow-y-auto px-4 py-4 text-xs">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isLatestMessage = idx === messages.length - 1;

            if (msg.kind === 'tour') {
              const step = TOUR_STEPS[msg.stepIndex];
              if (!step) return null;
              const isLastStep = msg.stepIndex === TOUR_STEPS.length - 1;
              const isCurrentTourCard =
                activeTourIndex === msg.stepIndex && isLatestMessage;

              return (
                <div key={msg.id} className="flex flex-col items-start">
                  <div className="w-full max-w-[95%] rounded-xl border border-emerald-200 bg-emerald-50/45 p-4 shadow-soft">
                    {/* Step Badge + 4-Dot Progress Bar */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                        STEP {step.id} OF {TOUR_STEPS.length}
                      </span>
                      <div
                        className="flex items-center gap-1.5"
                        aria-hidden="true"
                      >
                        {TOUR_STEPS.map((s, dotIdx) => (
                          <span
                            key={s.id}
                            className={`h-2 w-2 rounded-full transition-colors duration-300 ${
                              dotIdx === msg.stepIndex
                                ? 'bg-emerald-500 ring-2 ring-emerald-500/30'
                                : dotIdx < msg.stepIndex
                                  ? 'bg-emerald-400'
                                  : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <h3 className="mt-2.5 text-sm font-bold tracking-tight text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {step.description}
                    </p>

                    <ul className="mt-2.5 space-y-1.5">
                      {step.lookFor.map((tip, tipIdx) => (
                        <li
                          key={tipIdx}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>

                    {isCurrentTourCard && (
                      <div className="mt-3.5 flex items-center justify-between border-t border-emerald-200/70 pt-3">
                        <button
                          type="button"
                          onClick={() => pushTourStepIntoChat(msg.stepIndex - 1)}
                          disabled={msg.stepIndex === 0 || isBusy}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowLeft className="h-3 w-3" />
                          Previous
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isLastStep
                              ? handleFinishTour()
                              : pushTourStepIntoChat(msg.stepIndex + 1)
                          }
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                          {isLastStep ? (
                            <>
                              Finish Tour
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            </>
                          ) : (
                            <>
                              Next Step
                              <ArrowRight className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 ${
                    isUser
                      ? 'bg-slate-900 text-white'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-700'
                  }`}
                >
                  {isUser ? (
                    <p className="leading-relaxed">{msg.text}</p>
                  ) : (
                    <FormattedMessage text={msg.text} />
                  )}

                  {msg.kind === 'welcome' && (
                    <div className="mt-3 pt-2 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={handleStartTour}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Compass className="h-3.5 w-3.5 text-emerald-400" />
                        Start 4-Step Tour
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {thinking && (
            <div className="flex items-start">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-slate-500">
                <span className="flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:240ms]" />
                </span>
                <span className="font-mono text-[11px]">Thinking...</span>
              </div>
            </div>
          )}

          {executingAction && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              <span className="font-mono text-[11px]">
                Running live action...
              </span>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Compact Single-Line Horizontal Suggestion Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {COMPACT_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isBusy}
              onClick={() =>
                chip.action === 'tour'
                  ? handleStartTour()
                  : handleQuery(chip.query)
              }
              className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                chip.action === 'tour'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80'
                  : 'border-[#E2E8F0] bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleQuery(input);
          }}
          className="flex items-center gap-2 border-t border-[#E2E8F0] bg-white px-3 py-2.5"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about services, incidents, or actions..."
            disabled={isBusy}
            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-300 focus:bg-white focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isBusy}
            aria-label="Send message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </aside>
    </>
  );
}

export default CopilotAssistant;
