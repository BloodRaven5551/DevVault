import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  clearAllQueue,
  clearCompletedQueue,
  enqueueProblems,
  getQueue,
  removeQueueItem,
  resetStuckQueue,
  retryFailedQueue,
  type QueueItem,
  type QueueSummary,
} from "../api/queue";

function statusBadgeClass(status: QueueItem["status"]): string {
  switch (status) {
    case "done":
      return "badge badge-solved";
    case "downloading":
      return "badge badge-rating";
    case "failed":
      return "badge badge-hard";
    default:
      return "badge badge-unrated";
  }
}

export default function QueuePage() {
  const navigate = useNavigate();

  const [items, setItems] = useState<QueueItem[]>([]);
  const [summary, setSummary] = useState<QueueSummary>({
    pending: 0,
    downloading: 0,
    done: 0,
    failed: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    try {
      const data = await getQueue();
      setItems(data.items);
      setSummary(data.summary);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load queue.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  async function handleEnqueueSaved() {
    setNotice("");
    setError("");
    try {
      const res = await enqueueProblems({ savedOnly: true });
      setNotice(res.message);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enqueue saved.");
    }
  }

  async function handleAction(action: () => Promise<unknown>, msg: string) {
    setNotice("");
    setError("");
    try {
      await action();
      setNotice(msg);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    }
  }

  const pct =
    summary.total > 0 ? Math.round((summary.done / summary.total) * 100) : 0;

  return (
    <div className="page-container">
      <nav className="details-nav">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <Link to="/analytics" className="back-link">
          Analytics →
        </Link>
      </nav>

      <header className="analytics-header">
        <div>
          <h1 className="app-title">Offline Download Queue</h1>
          <p className="app-subtitle">
            Queue problems here, then open <strong>DevVault Companion</strong> in
            Chrome and click <strong>Start Batch Download</strong> to fetch full
            statements & examples automatically.
          </p>
        </div>

        <div className="queue-actions">
          <button
            type="button"
            className="btn-sync"
            onClick={() => void handleEnqueueSaved()}
          >
            + Queue Bookmarks
          </button>
          {summary.failed > 0 && (
            <button
              type="button"
              className="filter-btn"
              onClick={() =>
                void handleAction(retryFailedQueue, "Failed items re-queued.")
              }
            >
              Retry Failed ({summary.failed})
            </button>
          )}
          {summary.downloading > 0 && (
            <button
              type="button"
              className="filter-btn"
              onClick={() =>
                void handleAction(
                  resetStuckQueue,
                  "Reset stuck downloading items to pending."
                )
              }
            >
              Reset Stuck
            </button>
          )}
          {summary.done > 0 && (
            <button
              type="button"
              className="filter-btn"
              onClick={() =>
                void handleAction(clearCompletedQueue, "Cleared completed items.")
              }
            >
              Clear Done
            </button>
          )}
          {summary.total > 0 && (
            <button
              type="button"
              className="filter-btn"
              onClick={() => void handleAction(clearAllQueue, "Queue cleared.")}
            >
              Clear All
            </button>
          )}
        </div>
      </header>

      {notice && <div className="analytics-notice notice-ok">{notice}</div>}
      {error && <div className="analytics-notice notice-err">{error}</div>}

      <section className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Pending</span>
          <strong className="kpi-value">{summary.pending}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Downloading</span>
          <strong className="kpi-value">{summary.downloading}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Done</span>
          <strong className="kpi-value">{summary.done}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Failed</span>
          <strong className="kpi-value">{summary.failed}</strong>
        </div>
      </section>

      {summary.total > 0 && (
        <div className="section-card" style={{ padding: "0.9rem 1.25rem" }}>
          <div className="section-head-row" style={{ border: "none", padding: 0, marginBottom: "0.5rem" }}>
            <span className="muted-sm">
              Batch progress: <strong>{summary.done}/{summary.total}</strong>{" "}
              offline ready ({pct}%)
            </span>
          </div>
          <div className="h-bar-track" style={{ height: "10px" }}>
            <div
              className="h-bar-fill"
              style={{ width: `${pct}%`, background: "#22c55e" }}
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="status-panel">Loading queue...</div>
      ) : items.length === 0 ? (
        <div className="status-panel">
          Your download queue is empty. Go to the{" "}
          <Link to="/">problem catalog</Link>, pick a provider or rating range
          (e.g. 800–1200), and click <strong>Queue Filtered (20)</strong>!
        </div>
      ) : (
        <section className="section-card">
          <div className="queue-list">
            {items.map((item) => (
              <div key={item.id} className="queue-row">
                <div className="queue-row-main">
                  <span className={statusBadgeClass(item.status)}>
                    {item.status}
                  </span>
                  <span className="provider-id">
                    {item.provider} · {item.providerProblemId}
                  </span>
                  <button
                    type="button"
                    className="queue-title-btn"
                    onClick={() =>
                      navigate(`/problems/${encodeURIComponent(item.problemId)}`)
                    }
                  >
                    {item.title}
                  </button>
                </div>
                <div className="queue-row-right">
                  {item.error && (
                    <span className="queue-error" title={item.error}>
                      {item.error}
                    </span>
                  )}
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() =>
                      void handleAction(
                        () => removeQueueItem(item.id),
                        `Removed ${item.providerProblemId}.`
                      )
                    }
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
