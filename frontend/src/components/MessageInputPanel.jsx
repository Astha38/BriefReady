import { useMemo } from "react";
import { Eye, FileText, Loader2, Sparkles, X } from "lucide-react";
import { SAMPLE_MESSAGES } from "../services/sampleData";

const CATEGORIES = [
  "Web App",
  "E-Commerce",
  "SaaS",
  "Mobile App",
  "Design & Brand",
  "API / Integration",
  "Other",
];

function renderHighlightedMessage(message, activeQuote) {
  if (!activeQuote || !message) return message;
  const cleaned = activeQuote.trim();
  if (!cleaned) return message;

  const segments = cleaned
    .split(/\s*(?:\.\.\.|…)\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  const targets = segments.length >= 2 ? segments : [cleaned];
  const escaped = targets
    .map((t) =>
      t
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/\s+/g, "\\s+")
    )
    .join("|");

  if (!escaped) return message;
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = message.split(regex);

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="evidence-highlight">
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function MessageInputPanel({
  projectName,
  category,
  message,
  onProjectNameChange,
  onCategoryChange,
  onMessageChange,
  onSubmit,
  onLoadSample,
  loading,
  activeQuote,
  onClearHighlight,
  inspectMode,
  onToggleInspectMode,
}) {
  const charCount = message.trim().length;
  const isValid = projectName.trim().length > 0 && charCount >= 20;

  const highlighted = useMemo(
    () => renderHighlightedMessage(message, activeQuote),
    [message, activeQuote]
  );

  return (
    <section className="panel input-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Client Message</h2>
          <p className="panel-hint">
            Paste an email, Slack thread, or discovery note (min 20 characters)
          </p>
        </div>

        <div className="sample-pills">
          {SAMPLE_MESSAGES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className="btn-chip"
              onClick={() => onLoadSample(sample)}
              title={`Load sample: ${sample.label}`}
            >
              <FileText size={13} />
              <span>{sample.label}</span>
            </button>
          ))}
        </div>
      </div>

      <form
        className="input-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (isValid && !loading) onSubmit();
        }}
      >
        <div className="form-row">
          <label className="field">
            <span className="field-label">Project Name</span>
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              placeholder="e.g., Artisan Roasters Storefront"
              maxLength={200}
              required
            />
          </label>

          <label className="field field-compact">
            <span className="field-label">Category</span>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
            >
              <option value="">Auto / Optional</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="field message-field">
          <div className="message-label-row">
            <span className="field-label">Raw Client Message</span>
            <div className="message-tools">
              {activeQuote && (
                <button
                  type="button"
                  className="btn-inline-clear"
                  onClick={onClearHighlight}
                >
                  <X size={13} />
                  <span>Clear highlight</span>
                </button>
              )}
              {message.trim().length > 0 && (
                <button
                  type="button"
                  className={`btn-inline-toggle ${inspectMode ? "active" : ""}`}
                  onClick={onToggleInspectMode}
                >
                  <Eye size={13} />
                  <span>{inspectMode ? "Edit Text" : "Inspect Quotes"}</span>
                </button>
              )}
              <span
                className={`char-count ${charCount < 20 ? "char-low" : ""}`}
              >
                {charCount.toLocaleString()} / 20,000
              </span>
            </div>
          </div>

          {inspectMode ? (
            <div className="message-inspector" aria-label="Evidence inspector">
              {highlighted}
            </div>
          ) : (
            <textarea
              rows={11}
              value={message}
              onChange={(e) => onMessageChange(e.target.value)}
              placeholder="Paste the raw client email, chat log, or RFP summary here..."
              maxLength={20000}
              required
            />
          )}
        </div>

        <div className="form-footer">
          <p className="rule-note">
            Every confirmed or unclear requirement is verified verbatim against this text.
          </p>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!isValid || loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <Sparkles size={16} />
                <span>Analyze Message</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
