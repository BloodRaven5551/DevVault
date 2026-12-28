import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ProblemService } from "../services/ProblemService";
import type { Difficulty, Problem } from "../types/Problem";

const service = new ProblemService();

type FilterMode = "all" | "offline" | "saved" | "solved";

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
  const [filter, setFilter] = useState<FilterMode>("all");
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
  const solvedCount = problems.filter((p) => Boolean(p.solved)).length;

  const visibleProblems = problems.filter((problem) => {
    if (filter === "offline") return Boolean(problem.statement?.trim());
    if (filter === "saved") return Boolean(problem.bookmarked);
    if (filter === "solved") return Boolean(problem.solved);
    return true;
  });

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
            <strong>{offlineCount}</strong> offline
          </span>
          <span className="stat-pill">
            <strong>{solvedCount}</strong> solved
          </span>
          <Link to="/analytics" className="analytics-nav-btn">
            Analytics
          </Link>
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
          {(
            [
              ["all", "All"],
              ["offline", "Offline"],
              ["saved", "Saved"],
              ["solved", "Solved"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`filter-btn ${filter === key ? "active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="status-panel">Loading problems...</div>}

      {error && (
        <div className="status-panel status-panel-error">{error}</div>
      )}

      {!loading && !error && visibleProblems.length === 0 && (
        <div className="status-panel">
          {filter === "offline"
            ? "No offline statements yet. Open a Codeforces problem and import it with DevVault Companion."
            : filter === "saved"
              ? "No bookmarked problems yet. Open a problem and click ☆ Save."
              : filter === "solved"
                ? "No solved problems yet. Pass all samples on a problem to mark it Solved."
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
                onClick={() =>
                  navigate(`/problems/${encodeURIComponent(problem.id)}`)
                }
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
                  <div className="problem-meta-left">
                    {problem.bookmarked && (
                      <span className="badge badge-saved">★ Saved</span>
                    )}
                    {problem.solved && (
                      <span className="badge badge-solved">Solved</span>
                    )}
                    {!problem.solved && problem.attempted && (
                      <span className="badge badge-attempted">Attempted</span>
                    )}
                    {hasStatement && (
                      <span className="badge badge-offline">Offline</span>
                    )}
                  </div>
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
