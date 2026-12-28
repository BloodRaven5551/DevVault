import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  getSyncStatus,
  queueSubmitHandoff,
  runSyncAll,
  type SyncStatusSnapshot,
  type SyncSubmissionItem,
} from "../api/sync";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(iso: string | null): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SyncPage() {
  const navigate = useNavigate();

  const [data, setData] = useState<SyncStatusSnapshot | null>(null);
  const [handleInput, setHandleInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const snapshot = await getSyncStatus();
        if (!active) return;
        setData(snapshot);
        setHandleInput(snapshot.handleSync.handle ?? "");
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load sync status."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSyncAll(e: FormEvent) {
    e.preventDefault();
    if (syncing) return;
    setSyncing(true);
    setMessage("");
    setWarnings([]);
    setError("");
    try {
      const result = await runSyncAll(handleInput.trim() || undefined);
      setData(result.status);
      setHandleInput(result.status.handleSync.handle ?? handleInput);
      setMessage(result.message);
      setWarnings(result.warnings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleCopyAndSubmit(item: SyncSubmissionItem) {
    try {
      const payload = await queueSubmitHandoff(item.id);
      await navigator.clipboard.writeText(payload.code).catch(() => {});
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 3000);
      window.open(payload.submitUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to prepare submission."
      );
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-panel">Loading sync center...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page-container">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <div
          className="status-panel status-panel-error"
          style={{ marginTop: "1rem" }}
        >
          {error || "Unable to load sync status."}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <nav className="details-nav">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <div className="problem-meta-left">
          <Link to="/queue" className="back-link">
            Queue ({data.queue.pending})
          </Link>
          <Link to="/analytics" className="back-link">
            Analytics →
          </Link>
        </div>
      </nav>

      <header className="analytics-header">
        <div>
          <h1 className="app-title">Sync Center</h1>
          <p className="app-subtitle">
            Reconcile offline solves, refresh catalogs, pull official verdicts,
            and inspect local disk usage.
          </p>
        </div>

        <form className="sync-form" onSubmit={(e) => void handleSyncAll(e)}>
          <input
            className="sync-input"
            type="text"
            placeholder="CF handle (optional)"
            value={handleInput}
            onChange={(e) => setHandleInput(e.target.value)}
          />
          <button type="submit" className="btn-sync" disabled={syncing}>
            {syncing ? "Syncing..." : "Sync Everything"}
          </button>
        </form>
      </header>

      {message && <div className="analytics-notice notice-ok">{message}</div>}
      {error && <div className="analytics-notice notice-err">{error}</div>}
      {warnings.map((w, i) => (
        <div key={i} className="analytics-notice notice-err">
          {w}
        </div>
      ))}

      <section className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Catalog</span>
          <strong className="kpi-value">
            {data.catalog.totalProblems.toLocaleString()}
          </strong>
          <span className="kpi-sub">
            synced {formatTime(data.catalog.lastCatalogSyncAt)}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Offline Ready</span>
          <strong className="kpi-value">
            {data.catalog.offlineProblems.toLocaleString()}
          </strong>
          <span className="kpi-sub">
            {data.queue.pending} queued · {data.catalog.bookmarkedProblems} saved
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">CF Verdicts</span>
          <strong className="kpi-value">
            {data.handleSync.handle || "Not set"}
          </strong>
          <span className="kpi-sub">
            synced {formatTime(data.handleSync.lastHandleSyncAt)}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Local Storage</span>
          <strong className="kpi-value">
            {formatBytes(data.storage.totalBytes)}
          </strong>
          <span className="kpi-sub">
            {formatBytes(data.storage.databaseBytes)} DB ·{" "}
            {formatBytes(data.storage.workspaceBytes)} workspaces
          </span>
        </div>
      </section>

      <section className="section-card">
        <h2 className="section-title">
          Pending Submit ({data.submissions.pendingSubmit.length})
        </h2>
        {data.submissions.pendingSubmit.length === 0 ? (
          <p className="app-subtitle">
            No unsubmitted local solves! Pass all samples on a problem offline
            and it will appear here ready to paste & submit when you reconnect.
          </p>
        ) : (
          <div className="queue-list">
            {data.submissions.pendingSubmit.map((item) => (
              <div key={item.id} className="queue-row">
                <div className="queue-row-main">
                  <span className="badge badge-attempted">Local AC</span>
                  <span className="provider-id">
                    {item.provider} · {item.providerProblemId}
                  </span>
                  <button
                    type="button"
                    className="queue-title-btn"
                    onClick={() =>
                      navigate(`/problems/${encodeURIComponent(item.id)}`)
                    }
                  >
                    {item.title}
                  </button>
                </div>
                <div className="queue-row-right">
                  <span className="muted-sm">
                    {formatTime(item.lastLocalAcAt)}
                  </span>
                  <button
                    type="button"
                    className="btn-sync"
                    style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
                    onClick={() => void handleCopyAndSubmit(item)}
                  >
                    {copiedId === item.id
                      ? "Sent! Auto-filling in Chrome..."
                      : "Send to Submit ↗"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section-card">
        <h2 className="section-title">
          Verified on Official Site ({data.submissions.verified.length})
        </h2>
        {data.submissions.verified.length === 0 ? (
          <p className="app-subtitle">
            No verified matches yet. Submit your pending solutions, then click{" "}
            <strong>Sync Everything</strong> with your Codeforces handle to
            verify them automatically.
          </p>
        ) : (
          <div className="queue-list">
            {data.submissions.verified.map((item) => (
              <div key={item.id} className="queue-row">
                <div className="queue-row-main">
                  <span className="badge badge-solved">Verified AC</span>
                  <span className="provider-id">
                    {item.provider} · {item.providerProblemId}
                  </span>
                  <button
                    type="button"
                    className="queue-title-btn"
                    onClick={() =>
                      navigate(`/problems/${encodeURIComponent(item.id)}`)
                    }
                  >
                    {item.title}
                  </button>
                </div>
                <div className="queue-row-right">
                  <span className="muted-sm">
                    Verified {formatTime(item.verifiedAt ?? null)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
