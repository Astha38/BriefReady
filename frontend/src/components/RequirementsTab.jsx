import { useMemo, useState } from "react";
import { Quote, Search, ShieldAlert, ShieldCheck } from "lucide-react";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "confirmed", label: "Confirmed" },
  { id: "unclear", label: "Unclear" },
  { id: "missing", label: "Missing" },
];

export function RequirementsTab({
  requirements,
  activeQuote,
  onSelectQuote,
}) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requirements.filter((req) => {
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      if (!q) return true;
      return (
        req.requirement.toLowerCase().includes(q) ||
        req.explanation.toLowerCase().includes(q) ||
        req.category.toLowerCase().includes(q) ||
        (req.evidence && req.evidence.toLowerCase().includes(q))
      );
    });
  }, [requirements, statusFilter, query]);

  return (
    <div className="tab-body">
      <div className="filter-bar">
        <div className="filter-pills" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.id === "all"
                ? requirements.length
                : requirements.filter((r) => r.status === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                className={`filter-pill ${statusFilter === f.id ? "active" : ""}`}
                onClick={() => setStatusFilter(f.id)}
              >
                <span>{f.label}</span>
                <span className="pill-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="search-box">
          <Search size={14} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter requirements..."
            aria-label="Filter requirements"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          No requirements match the current filter.
        </div>
      ) : (
        <div className="req-list">
          {filtered.map((req, idx) => {
            const isSelected = activeQuote && req.evidence === activeQuote;
            return (
              <article
                key={`${req.requirement}-${idx}`}
                className={`req-card status-border-${req.status} ${
                  isSelected ? "req-selected" : ""
                }`}
              >
                <div className="req-header">
                  <div className="req-badges">
                    <span className={`badge badge-status-${req.status}`}>
                      {req.status}
                    </span>
                    <span className="badge badge-category">
                      {req.category.replace("_", " ")}
                    </span>
                    {req.confidence && (
                      <span className="badge badge-confidence">
                        {req.confidence} confidence
                      </span>
                    )}
                  </div>

                  {req.status !== "missing" && (
                    <span
                      className={`verified-badge ${
                        req.evidence_verified ? "verified-yes" : "verified-no"
                      }`}
                    >
                      {req.evidence_verified ? (
                        <>
                          <ShieldCheck size={13} />
                          <span>Verified Quote</span>
                        </>
                      ) : (
                        <>
                          <ShieldAlert size={13} />
                          <span>Unverified</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <h3 className="req-title">{req.requirement}</h3>
                <p className="req-explanation">{req.explanation}</p>

                {req.evidence && (
                  <button
                    type="button"
                    className={`evidence-quote ${isSelected ? "active" : ""}`}
                    onClick={() => onSelectQuote(req.evidence)}
                    title="Click to highlight this quote in the client message"
                  >
                    <Quote size={13} />
                    <span>“{req.evidence}”</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
