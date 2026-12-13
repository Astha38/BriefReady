import { Clock, Trash2, X } from "lucide-react";

function formatTimestamp(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function HistoryDrawer({
  open,
  items,
  activeId,
  onClose,
  onSelect,
  onDelete,
}) {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        aria-label="Saved Briefs"
      >
        <div className="drawer-header">
          <div>
            <h2>Saved Briefs</h2>
            <p>Stored locally in SQLite</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div className="empty-state">
              No saved analyses yet. Analyze a client message to save it automatically.
            </div>
          ) : (
            <ul className="history-list">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`history-item ${activeId === item.id ? "active" : ""}`}
                >
                  <button
                    type="button"
                    className="history-select"
                    onClick={() => onSelect(item.id)}
                  >
                    <div className="history-title-row">
                      <strong>{item.project_name}</strong>
                      {item.category && (
                        <span className="badge badge-category">{item.category}</span>
                      )}
                    </div>
                    <div className="history-stats">
                      <span>{item.confirmed_count} confirmed</span>
                      <span>·</span>
                      <span>{item.open_count} open</span>
                      <span>·</span>
                      <span>{item.question_count} questions</span>
                    </div>
                    <div className="history-time">
                      <Clock size={12} />
                      <span>{formatTimestamp(item.created_at)}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => onDelete(item.id)}
                    title="Delete saved brief"
                    aria-label={`Delete ${item.project_name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
