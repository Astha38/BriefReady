import { AlertTriangle, CheckCircle2, HelpCircle, Info, ShieldCheck } from "lucide-react";

export function SummaryBar({ result }) {
  const reqs = result.requirements || [];
  const confirmed = reqs.filter((r) => r.status === "confirmed").length;
  const unclear = reqs.filter((r) => r.status === "unclear").length;
  const missing = reqs.filter((r) => r.status === "missing").length;
  const quoted = reqs.filter((r) => r.status !== "missing");
  const verified = quoted.filter((r) => r.evidence_verified).length;
  const questions = (result.clarification_questions || []).length;
  const warnings = result.warnings || [];

  return (
    <div className="summary-stack">
      <div className="metrics-grid">
        <div className="metric-card metric-confirmed">
          <div className="metric-head">
            <CheckCircle2 size={15} />
            <span>Confirmed</span>
          </div>
          <div className="metric-value">{confirmed}</div>
        </div>

        <div className="metric-card metric-unclear">
          <div className="metric-head">
            <AlertTriangle size={15} />
            <span>Unclear</span>
          </div>
          <div className="metric-value">{unclear}</div>
        </div>

        <div className="metric-card metric-missing">
          <div className="metric-head">
            <HelpCircle size={15} />
            <span>Missing Gaps</span>
          </div>
          <div className="metric-value">{missing}</div>
        </div>

        <div className="metric-card metric-verified">
          <div className="metric-head">
            <ShieldCheck size={15} />
            <span>Verified Quotes</span>
          </div>
          <div className="metric-value">
            {verified}/{quoted.length}
          </div>
        </div>

        <div className="metric-card metric-questions">
          <div className="metric-head">
            <Info size={15} />
            <span>Questions</span>
          </div>
          <div className="metric-value">{questions}</div>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="warnings-banner" role="status">
          <AlertTriangle size={16} />
          <div>
            <strong>Pipeline Verification Notes</strong>
            <ul>
              {warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
