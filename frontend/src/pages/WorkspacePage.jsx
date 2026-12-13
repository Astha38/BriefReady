import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckSquare, FileText, HelpCircle, Play } from "lucide-react";
import { BriefTab } from "../components/BriefTab";
import { Header } from "../components/Header";
import { HistoryDrawer } from "../components/HistoryDrawer";
import { MessageInputPanel } from "../components/MessageInputPanel";
import { QuestionsTab } from "../components/QuestionsTab";
import { RequirementsTab } from "../components/RequirementsTab";
import { SummaryBar } from "../components/SummaryBar";
import {
  analyzeBrief,
  deleteAnalysis,
  fetchHealth,
  getAnalysis,
  listAnalyses,
} from "../services/api";
import { SAMPLE_MESSAGES, SAMPLE_PREVIEW_RESULT } from "../services/sampleData";

const OUTPUT_TABS = [
  { id: "requirements", label: "Requirements", icon: CheckSquare },
  { id: "brief", label: "Project Brief", icon: FileText },
  { id: "questions", label: "Clarification Questions", icon: HelpCircle },
];

export function WorkspacePage() {
  const [projectName, setProjectName] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");

  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("requirements");
  const [activeQuote, setActiveQuote] = useState(null);
  const [inspectMode, setInspectMode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isSamplePreview, setIsSamplePreview] = useState(false);

  const [health, setHealth] = useState(null);
  const [history, setHistory] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshSidebarData = useCallback(async () => {
    try {
      const [h, items] = await Promise.all([fetchHealth(), listAnalyses()]);
      setHealth(h);
      setHistory(items);
    } catch {
      setHealth({ status: "offline", llm_configured: false });
    }
  }, []);

  useEffect(() => {
    refreshSidebarData();
  }, [refreshSidebarData]);

  useEffect(() => {
    if (health?.status === "ok") return undefined;
    const timer = setInterval(() => {
      refreshSidebarData();
    }, 3000);
    return () => clearInterval(timer);
  }, [health?.status, refreshSidebarData]);

  function handleLoadSample(sample) {
    setProjectName(sample.project_name);
    setCategory(sample.category);
    setMessage(sample.message);
    setInspectMode(false);
    setActiveQuote(null);
    setError(null);
  }

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    setIsSamplePreview(false);
    setActiveQuote(null);

    try {
      const data = await analyzeBrief({
        project_name: projectName.trim(),
        category: category || null,
        message: message.trim(),
      });
      setResult(data);
      setActiveTab("requirements");
      setInspectMode(true);
      await refreshSidebarData();
    } catch (err) {
      setError({
        message: err.message || "Failed to analyze message.",
        status: err.status,
      });
    } finally {
      setLoading(false);
    }
  }

  function handlePreviewSampleOutput() {
    const first = SAMPLE_MESSAGES[0];
    setProjectName(first.project_name);
    setCategory(first.category);
    setMessage(first.message);
    setResult(SAMPLE_PREVIEW_RESULT);
    setIsSamplePreview(true);
    setError(null);
    setActiveTab("requirements");
    setInspectMode(true);
    setActiveQuote(SAMPLE_PREVIEW_RESULT.requirements[0].evidence);
  }

  function handleSelectQuote(quote) {
    setActiveQuote((prev) => (prev === quote ? null : quote));
    setInspectMode(true);
  }

  async function handleLoadSaved(id) {
    try {
      const record = await getAnalysis(id);
      setProjectName(record.project_name);
      setCategory(record.category || "");
      setMessage(record.message);
      setResult(record.result);
      setIsSamplePreview(false);
      setError(null);
      setInspectMode(true);
      setActiveQuote(null);
      setDrawerOpen(false);
    } catch (err) {
      setError({ message: err.message || "Could not load saved brief." });
    }
  }

  async function handleDeleteSaved(id) {
    try {
      await deleteAnalysis(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (result?.id === id) {
        setResult(null);
      }
    } catch (err) {
      setError({ message: err.message || "Could not delete saved brief." });
    }
  }

  return (
    <div className="app-shell">
      <Header
        health={health}
        historyCount={history.length}
        onToggleHistory={() => setDrawerOpen(true)}
      />

      <main className="workspace-grid">
        <div className="workspace-left">
          <MessageInputPanel
            projectName={projectName}
            category={category}
            message={message}
            onProjectNameChange={setProjectName}
            onCategoryChange={setCategory}
            onMessageChange={(val) => {
              setMessage(val);
              setActiveQuote(null);
            }}
            onSubmit={handleAnalyze}
            onLoadSample={handleLoadSample}
            loading={loading}
            activeQuote={activeQuote}
            onClearHighlight={() => setActiveQuote(null)}
            inspectMode={inspectMode}
            onToggleInspectMode={() => setInspectMode((v) => !v)}
          />
        </div>

        <section className="panel workspace-right">
          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <div className="error-body">
                <strong>Analysis could not be completed</strong>
                <p>{error.message}</p>
                {error.status === 503 && (
                  <div className="error-actions">
                    <span className="error-hint">
                      Set <code>ANTHROPIC_API_KEY</code> in{" "}
                      <code>backend/.env</code> for live AI analysis, or preview
                      the interactive output below.
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handlePreviewSampleOutput}
                    >
                      <Play size={13} />
                      <span>Preview Sample Output</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {!result ? (
            <div className="empty-workspace">
              <div className="empty-illustration" aria-hidden="true">
                <FileText size={28} />
              </div>
              <h2>Ready to verify a client brief</h2>
              <p>
                Paste a client message on the left and run analysis to extract
                verbatim-verified requirements, spot contradictions and gaps,
                and generate a clean brief with follow-up questions.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePreviewSampleOutput}
              >
                <Play size={14} />
                <span>Explore Interactive Sample</span>
              </button>
            </div>
          ) : (
            <div className="results-stack">
              {isSamplePreview && (
                <div className="sample-banner">
                  <span>
                    Showing sample preview output (not generated by live AI).
                  </span>
                </div>
              )}

              <SummaryBar result={result} />

              <div className="tabs-header" role="tablist">
                {OUTPUT_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const count =
                    tab.id === "requirements"
                      ? result.requirements.length
                      : tab.id === "questions"
                        ? result.clarification_questions.length
                        : null;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      <Icon size={15} />
                      <span>{tab.label}</span>
                      {count !== null && <span className="tab-count">{count}</span>}
                    </button>
                  );
                })}
              </div>

              {activeTab === "requirements" && (
                <RequirementsTab
                  requirements={result.requirements}
                  activeQuote={activeQuote}
                  onSelectQuote={handleSelectQuote}
                />
              )}

              {activeTab === "brief" && <BriefTab result={result} />}

              {activeTab === "questions" && (
                <QuestionsTab
                  projectName={result.project_name}
                  questions={result.clarification_questions}
                />
              )}
            </div>
          )}
        </section>
      </main>

      <HistoryDrawer
        open={drawerOpen}
        items={history}
        activeId={result?.id}
        onClose={() => setDrawerOpen(false)}
        onSelect={handleLoadSaved}
        onDelete={handleDeleteSaved}
      />
    </div>
  );
}
