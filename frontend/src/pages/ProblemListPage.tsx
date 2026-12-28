import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ProblemService } from "../services/ProblemService";
import type { Difficulty, Problem } from "../types/Problem";

const service = new ProblemService();

function difficultyClass(difficulty: Difficulty): string {
  switch (difficulty) {
    case "Easy":
      return "badge badge-easy";
    case "Medium":
      return "badge badge-medium";
    case "Hard":
      return "badge badge-hard";
    default:
      return "badge badge-unrated";
  }
}

export default function ProblemListPage() {
  const navigate = useNavigate();

  const [problems, setProblems] = useState<Problem[]>([]);
  const [query, setQuery] = useState("");
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = query.trim()
          ? await service.search(query)
          : await service.getProblems();
        if (active) {
          setProblems(data);
          setError("");
        }
      } catch (err) {
        console.error(err);
        if (active) {
          setError("Unable to connect to the DevVault backend.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, query ? 200 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const offlineCount = problems.filter((p) => Boolean(p.statement?.trim())).length;
  const visibleProblems = offlineOnly
    ? problems.filter((p) => Boolean(p.statement?.trim()))
    : problems;

  return (
    <div className="page-container">
      <header className="app-header">
        <div className="brand-row">
          <span className="brand-logo">DV</span>
          <div>
            <h1 className="app-title">DevVault</h1>
            <p className="app-subtitle">
              Offline-first competitive programming workspace
            </p>
          </div>
        </div>

        <div className="stats-row">
          <span className="stat-pill">
            <strong>{problems.length}</strong> problems
          </span>
          <span className="stat-pill">
            <strong>{offlineCount}</strong> offline ready
          </span>
        </div>
      </header>

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search by title, tag, or ID (e.g. 1900A, greedy)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="filter-group">
          <button
            type="button"
            className={`filter-btn ${!offlineOnly ? "active" : ""}`}
            onClick={() => setOfflineOnly(false)}
          >
            All
          </button>
          <button
            type="button"
            className={`filter-btn ${offlineOnly ? "active" : ""}`}
            onClick={() => setOfflineOnly(true)}
          >
            Offline Ready
          </button>
        </div>
      </div>

      {loading && <div className="status-panel">Loading problems...</div>}

      {error && (
        <div className="status-panel status-panel-error">{error}</div>
      )}

      {!loading && !error && visibleProblems.length === 0 && (
        <div className="status-panel">
          {offlineOnly
            ? "No offline statements yet. Open a Codeforces problem and import it with DevVault Companion."
            : "No matching problems found."}
        </div>
      )}

      {!loading && !error && visibleProblems.length > 0 && (
        <div className="problem-list">
          {visibleProblems.map((problem) => {
            const hasStatement = Boolean(problem.statement?.trim());
            return (
              <article
                key={problem.id}
                className="problem-card"
                onClick={() => navigate(`/problems/${encodeURIComponent(problem.id)}`)}
              >
                <div className="problem-card-top">
                  <div className="problem-meta-left">
                    <span className="provider-id">
                      {problem.provider} · {problem.providerProblemId}
                    </span>
                    <span className={difficultyClass(problem.difficulty)}>
                      {problem.difficulty}
                    </span>
                    {problem.rating !== undefined && (
                      <span className="badge badge-rating">
                        {problem.rating}
                      </span>
                    )}
                  </div>
                  {hasStatement && (
                    <span className="badge badge-offline">Offline</span>
                  )}
                </div>

                <h2 className="problem-card-title">{problem.title}</h2>

                {problem.tags.length > 0 && (
                  <div className="tag-list">
                    {problem.tags.map((tag) => (
                      <span key={tag} className="tag-chip">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
