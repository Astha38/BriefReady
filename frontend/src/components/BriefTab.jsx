import { useState } from "react";
import { Check, Copy, Download, FileJson } from "lucide-react";
import { briefToMarkdown, downloadFile } from "../services/exportUtils";

function BriefSection({ title, items, tone = "default" }) {
  if (!items || items.length === 0) return null;
  return (
    <section className={`brief-section brief-tone-${tone}`}>
      <h3>{title}</h3>
      <ul>
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function BriefTab({ result }) {
  const [copied, setCopied] = useState(false);
  const brief = result.project_brief;
  const slug = (result.project_name || "project-brief")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  async function handleCopyMarkdown() {
    const md = briefToMarkdown(result);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="tab-body">
      <div className="brief-toolbar">
        <div className="brief-heading-meta">
          <h3>{result.project_name}</h3>
          <span>Structured Project Brief</span>
        </div>

        <div className="brief-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopyMarkdown}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied!" : "Copy Markdown"}</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadFile(
                `${slug || "brief"}.md`,
                briefToMarkdown(result),
                "text/markdown;charset=utf-8"
              )
            }
          >
            <Download size={14} />
            <span>.MD</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadFile(
                `${slug || "brief"}.json`,
                JSON.stringify(result, null, 2),
                "application/json;charset=utf-8"
              )
            }
          >
            <FileJson size={14} />
            <span>.JSON</span>
          </button>
        </div>
      </div>

      <div className="brief-document">
        {brief.project_overview && (
          <section className="brief-section">
            <h3>Project Overview</h3>
            <p className="brief-overview">{brief.project_overview}</p>
          </section>
        )}

        <BriefSection title="Objectives" items={brief.objectives} />
        <BriefSection
          title="Functional Requirements"
          items={brief.functional_requirements}
        />
        <BriefSection title="Deliverables" items={brief.deliverables} />
        <BriefSection
          title="Technical Constraints & Integrations"
          items={brief.technical_constraints}
        />
        <BriefSection
          title="Timeline & Budget"
          items={brief.deadline_and_budget}
        />
        <BriefSection
          title="Unresolved Requirements (Needs Clarification)"
          items={brief.unresolved_requirements}
          tone="unclear"
        />
        <BriefSection
          title="To Be Confirmed (Missing Information)"
          items={brief.to_be_confirmed}
          tone="missing"
        />
      </div>
    </div>
  );
}
