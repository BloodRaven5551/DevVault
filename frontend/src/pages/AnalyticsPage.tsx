import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  getAnalytics,
  syncCodeforcesHandle,
  type AnalyticsSnapshot,
} from "../api/analytics";

type TagSort = "weakest" | "solved" | "ac";

function verdictBarColor(verdict: string): string {
  switch (verdict) {
    case "AC":
      return "#22c55e";
    case "WA":
      return "#ef4444";
    case "TLE":
      return "#f59e0b";
    case "MLE":
      return "#f97316";
    case "RE":
      return "#ec4899";
    case "CE":
      return "#8b5cf6";
    default:
      return "#64748b";
  }
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return "Never synced";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `Last synced ${d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export default function AnalyticsPage() {
  const navigate = useNavigate();

  const [data, setData] = useState<AnalyticsSnapshot | null>(null);
  const [handleInput, setHandleInput] = useState("");
  const [tagSort, setTagSort] = useState<TagSort>("weakest");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const snapshot = await getAnalytics();
        if (!active) return;
        setData(snapshot);
        setHandleInput(snapshot.sync.handle ?? "");
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load analytics."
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

  async function handleSync(e: FormEvent) {
    e.preventDefault();
    const trimmed = handleInput.trim();
    if (!trimmed) return;

    setSyncing(true);
    setError("");
    setMessage("");
    try {
      const result = await syncCodeforcesHandle(trimmed);
      setData(result.analytics);
      setHandleInput(result.analytics.sync.handle ?? trimmed);
      setMessage(result.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sync Codeforces handle."
      );
    } finally {
      setSyncing(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-panel">Loading analytics...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page-container">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <div className="status-panel status-panel-error" style={{ marginTop: "1rem" }}>
          {error || "Unable to load analytics."}
        </div>
      </div>
    );
  }

  const maxRatingCount = Math.max(
    1,
    ...data.ratingDistribution.map((b) => b.count)
  );
  const maxVerdictCount = Math.max(1, ...data.verdicts.map((v) => v.count));
  const maxActivity = Math.max(
    1,
    ...data.activityLast30.map((d) => d.submissions)
  );

  const sortedTags = [...data.tagStats].sort((a, b) => {
    if (tagSort === "solved") return b.solved - a.solved;
    if (tagSort === "ac") return b.acceptanceRate - a.acceptanceRate;
    return b.weaknessScore - a.weaknessScore;
  });

  return (
    <div className="page-container">
      <nav className="details-nav">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <span className="muted-sm">{formatSyncTime(data.sync.lastSyncAt)}</span>
      </nav>

      <header className="analytics-header">
        <div>
          <h1 className="app-title">Progress & Weak-Tag Radar</h1>
          <p className="app-subtitle">
            Combines your local DevVault runs and synced Codeforces history
            offline.
          </p>
        </div>

        <form className="sync-form" onSubmit={(e) => void handleSync(e)}>
          <input
            className="sync-input"
            type="text"
            placeholder="Codeforces handle (e.g. tourist)"
            value={handleInput}
            onChange={(e) => setHandleInput(e.target.value)}
          />
          <button
            type="submit"
            className="btn-sync"
            disabled={syncing || !handleInput.trim()}
          >
            {syncing ? "Syncing..." : "Sync CF"}
          </button>
        </form>
      </header>

      {data.sync.profile && (
        <div className="profile-banner">
          <strong>{data.sync.profile.handle}</strong>
          {data.sync.profile.rank && (
            <span className="badge badge-rating">{data.sync.profile.rank}</span>
          )}
          {data.sync.profile.rating !== undefined && (
            <span className="muted-sm">
              Rating: <strong>{data.sync.profile.rating}</strong>
              {data.sync.profile.maxRating !== undefined
                ? ` (max ${data.sync.profile.maxRating})`
                : ""}
            </span>
          )}
          <span className="muted-sm">
            Target band: <strong>~{data.summary.targetRating}</strong>
          </span>
        </div>
      )}

      {message && <div className="analytics-notice notice-ok">{message}</div>}
      {error && <div className="analytics-notice notice-err">{error}</div>}

      {/* Summary KPIs */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Solved</span>
          <strong className="kpi-value">{data.summary.totalSolved}</strong>
          <span className="kpi-sub">
            {data.summary.localSolved} locally solved
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Attempted</span>
          <strong className="kpi-value">{data.summary.totalAttempted}</strong>
          <span className="kpi-sub">
            {data.summary.totalSubmissions} total runs
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Acceptance Rate</span>
          <strong className="kpi-value">{data.summary.acceptanceRate}%</strong>
          <span className="kpi-sub">across all submissions</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Streak</span>
          <strong className="kpi-value">
            {data.summary.currentStreakDays}d
          </strong>
          <span className="kpi-sub">
            {data.summary.activeDaysLast30}/30 active days
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Vault</span>
          <strong className="kpi-value">{data.summary.offlineProblems}</strong>
          <span className="kpi-sub">
            offline · {data.summary.bookmarked} saved
          </span>
        </div>
      </section>

      {/* Rating & Verdict Charts */}
      <section className="charts-grid">
        <div className="section-card">
          <h2 className="section-title">Solved by Rating</h2>
          <div className="bar-chart">
            {data.ratingDistribution.map((bucket) => (
              <div key={bucket.label} className="bar-col">
                <span className="bar-count">{bucket.count}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      height: `${(bucket.count / maxRatingCount) * 100}%`,
                    }}
                  />
                </div>
                <span className="bar-label">{bucket.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="section-card">
          <h2 className="section-title">Verdict Breakdown</h2>
          {data.verdicts.length === 0 ? (
            <p className="app-subtitle">
              No submissions yet. Run samples locally or sync a Codeforces
              handle.
            </p>
          ) : (
            <div className="h-bars">
              {data.verdicts.map((item) => (
                <div key={item.verdict} className="h-bar-row">
                  <span className="h-bar-label">{item.verdict}</span>
                  <div className="h-bar-track">
                    <div
                      className="h-bar-fill"
                      style={{
                        width: `${(item.count / maxVerdictCount) * 100}%`,
                        background: verdictBarColor(item.verdict),
                      }}
                    />
                  </div>
                  <span className="h-bar-count">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 30-day activity */}
      <section className="section-card">
        <h2 className="section-title">Last 30 Days Activity</h2>
        <div className="activity-strip">
          {data.activityLast30.map((day) => {
            const intensity =
              day.submissions === 0
                ? 0
                : Math.min(4, Math.ceil((day.submissions / maxActivity) * 4));
            return (
              <div
                key={day.date}
                className={`activity-cell level-${intensity}`}
                title={`${day.date}: ${day.submissions} submissions, ${day.solved} solved`}
              />
            );
          })}
        </div>
      </section>

      {/* Weak-Tag Recommendations */}
      <section className="section-card">
        <h2 className="section-title">Recommended Next Problems</h2>
        {data.recommendations.length === 0 ? (
          <p className="app-subtitle">
            All cached problems are already solved! Refresh or import more
            problems.
          </p>
        ) : (
          <div className="rec-list">
            {data.recommendations.map((rec) => (
              <div
                key={rec.id}
                className="rec-card"
                onClick={() => navigate(`/problems/${encodeURIComponent(rec.id)}`)}
              >
                <div className="problem-card-top">
                  <div className="problem-meta-left">
                    <span className="provider-id">
                      {rec.provider} · {rec.providerProblemId}
                    </span>
                    {rec.rating !== undefined && (
                      <span className="badge badge-rating">{rec.rating}</span>
                    )}
                    {rec.offlineReady && (
                      <span className="badge badge-offline">Offline</span>
                    )}
                  </div>
                  <span className="rec-reason">{rec.reason}</span>
                </div>
                <div className="rec-title">{rec.title}</div>
                {rec.tags.length > 0 && (
                  <div className="tag-list">
                    {rec.tags.map((tag) => (
                      <span key={tag} className="tag-chip">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tag Mastery Table */}
      <section className="section-card">
        <div className="section-head-row">
          <h2 className="section-title" style={{ border: "none", margin: 0, padding: 0 }}>
            Tag Mastery ({sortedTags.length})
          </h2>
          <div className="filter-group">
            {(
              [
                ["weakest", "Weakest First"],
                ["solved", "Most Solved"],
                ["ac", "Highest AC%"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`filter-btn ${tagSort === key ? "active" : ""}`}
                onClick={() => setTagSort(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {sortedTags.length === 0 ? (
          <p className="app-subtitle" style={{ marginTop: "0.75rem" }}>
            No tag data yet. Sync a Codeforces handle or solve problems locally
            to unlock your weak-tag radar.
          </p>
        ) : (
          <div className="tag-table-wrap">
            <table className="tag-table">
              <thead>
                <tr>
                  <th>Tag</th>
                  <th>Solved / Attempted</th>
                  <th>AC%</th>
                  <th>Avg Rating</th>
                  <th>Weakness Score</th>
                </tr>
              </thead>
              <tbody>
                {sortedTags.slice(0, 20).map((t) => (
                  <tr key={t.tag}>
                    <td>
                      <span className="tag-chip">{t.tag}</span>
                    </td>
                    <td>
                      {t.solved} / {t.attempted}
                    </td>
                    <td>{t.acceptanceRate}%</td>
                    <td>{t.avgSolvedRating ?? "—"}</td>
                    <td>
                      <div className="weak-meter">
                        <div className="h-bar-track">
                          <div
                            className="h-bar-fill"
                            style={{
                              width: `${t.weaknessScore}%`,
                              background:
                                t.weaknessScore >= 60
                                  ? "#ef4444"
                                  : t.weaknessScore >= 40
                                    ? "#f59e0b"
                                    : "#22c55e",
                            }}
                          />
                        </div>
                        <span className="weak-score-num">{t.weaknessScore}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
