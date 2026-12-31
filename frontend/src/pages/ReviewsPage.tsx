import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  getReviews,
  gradeReview,
  removeReview,
  type ReviewGrade,
  type ReviewStateResponse,
} from "../api/reviews";

function formatDueRelative(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Due now";
  if (days === 1) return "In 1 day";
  return `In ${days} days`;
}

export default function ReviewsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ReviewStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    try {
      setData(await getReviews());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleGrade(problemId: string, title: string, grade: ReviewGrade) {
    setNotice("");
    setError("");
    try {
      const res = await gradeReview(problemId, grade);
      setData(res.state);
      setNotice(
        `Scheduled "${title}" for review in ${res.updated.intervalDays} day${res.updated.intervalDays === 1 ? "" : "s"}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to grade review.");
    }
  }

  async function handleRemove(problemId: string) {
    try {
      setData(await removeReview(problemId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove review.");
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-panel">Loading review queue...</div>
      </div>
    );
  }

  const stats = data?.stats ?? {
    dueCount: 0,
    scheduledCount: 0,
    masteredCount: 0,
  };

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
          <h1 className="app-title">Spaced Repetition Reviews (SM-2)</h1>
          <p className="app-subtitle">
            Problems you solve locally are auto-enrolled so concepts actually
            stick over 3d → 7d → 14d+ intervals.
          </p>
        </div>
      </header>

      {notice && <div className="analytics-notice notice-ok">{notice}</div>}
      {error && <div className="analytics-notice notice-err">{error}</div>}

      <section className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Due Now</span>
          <strong className="kpi-value">{stats.dueCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Scheduled</span>
          <strong className="kpi-value">{stats.scheduledCount}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Mastered (21d+)</span>
          <strong className="kpi-value">{stats.masteredCount}</strong>
        </div>
      </section>

      <section className="section-card">
        <h2 className="section-title">Due for Review ({data?.due.length ?? 0})</h2>
        {!data || data.due.length === 0 ? (
          <p className="app-subtitle">
            All caught up! Solve a problem locally or grade it from its problem
            page to schedule future reviews.
          </p>
        ) : (
          <div className="queue-list">
            {data.due.map((item) => (
              <div key={item.problemId} className="queue-row">
                <div className="queue-row-main">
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
                  {item.rating !== undefined && (
                    <span className="badge badge-rating">{item.rating}</span>
                  )}
                </div>
                <div className="queue-row-right">
                  {(["again", "hard", "good", "easy"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`review-grade-btn grade-${g}`}
                      onClick={() =>
                        void handleGrade(item.problemId, item.title, g)
                      }
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section-card">
        <h2 className="section-title">
          Upcoming Reviews ({data?.upcoming.length ?? 0})
        </h2>
        {!data || data.upcoming.length === 0 ? (
          <p className="app-subtitle">No upcoming reviews scheduled yet.</p>
        ) : (
          <div className="queue-list">
            {data.upcoming.map((item) => (
              <div key={item.problemId} className="queue-row">
                <div className="queue-row-main">
                  <span className="badge badge-rating">
                    {formatDueRelative(item.dueAt)}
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
                  <span className="muted-sm">
                    interval {item.intervalDays}d · ease {item.easeFactor}
                  </span>
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => void handleRemove(item.problemId)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
