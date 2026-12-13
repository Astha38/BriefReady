import { History, ShieldCheck, Sparkles } from "lucide-react";

export function Header({ health, historyCount, onToggleHistory }) {
  const isOnline = health?.status === "ok";
  const llmReady = health?.llm_configured;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand-mark" aria-hidden="true">
          <ShieldCheck size={20} />
        </div>
        <div>
          <div className="brand-title-row">
            <h1 className="brand-title">BriefReady</h1>
            <span className="brand-badge">Evidence-Verified</span>
          </div>
          <p className="brand-subtitle">
            Turn messy client messages into grounded briefs and clarification checklists
          </p>
        </div>
      </div>

      <div className="topbar-actions">
        <div
          className={`status-pill ${
            !isOnline ? "status-offline" : llmReady ? "status-ready" : "status-warn"
          }`}
          title={
            !isOnline
              ? "Backend unreachable"
              : llmReady
                ? "API connected & Anthropic key configured"
                : "API connected, set ANTHROPIC_API_KEY in backend/.env for live AI"
          }
        >
          <span className="status-dot" />
          <span>
            {!isOnline
              ? "API Offline"
              : llmReady
                ? "AI Ready"
                : "API Key Needed"}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onToggleHistory}
        >
          <History size={16} />
          <span>Saved Briefs</span>
          {historyCount > 0 && <span className="count-chip">{historyCount}</span>}
        </button>
      </div>
    </header>
  );
}
