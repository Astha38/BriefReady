import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { questionsToEmail } from "../services/exportUtils";

export function QuestionsTab({ projectName, questions }) {
  const [selected, setSelected] = useState(() => new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelected(new Set(questions.map((_, idx) => idx)));
  }, [questions]);

  const emailDraft = useMemo(
    () => questionsToEmail(projectName, questions, selected),
    [projectName, questions, selected]
  );

  function toggleIndex(idx) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  }

  async function handleCopyEmail() {
    if (!emailDraft) return;
    await navigator.clipboard.writeText(emailDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (questions.length === 0) {
    return (
      <div className="empty-state">
        No clarification questions needed — all extracted requirements were confirmed.
      </div>
    );
  }

  return (
    <div className="tab-body">
      <div className="questions-list">
        {questions.map((q, idx) => {
          const checked = selected.has(idx);
          return (
            <label
              key={`${q.related_requirement}-${idx}`}
              className={`question-card ${checked ? "checked" : ""}`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleIndex(idx)}
              />
              <div className="question-content">
                <div className="question-meta">
                  <span className={`badge badge-priority-${q.priority}`}>
                    {q.priority} priority
                  </span>
                  <span className="question-rel">
                    Re: {q.related_requirement}
                  </span>
                </div>
                <p className="question-text">{q.question}</p>
              </div>
            </label>
          );
        })}
      </div>

      <div className="email-preview-card">
        <div className="email-preview-header">
          <div className="email-title">
            <Mail size={15} />
            <span>Client Follow-Up Draft ({selected.size} selected)</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!emailDraft}
            onClick={handleCopyEmail}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied Email!" : "Copy Follow-Up Email"}</span>
          </button>
        </div>

        {emailDraft ? (
          <pre className="email-draft">{emailDraft}</pre>
        ) : (
          <p className="email-empty">Select at least one question above to generate a client email.</p>
        )}
      </div>
    </div>
  );
}
