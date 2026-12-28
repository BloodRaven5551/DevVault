import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  getCatalog,
  refreshCatalog,
  type CatalogStats,
} from "../api/problems";
import { enqueueProblems } from "../api/queue";
import type { Difficulty, Problem } from "../types/Problem";

type FilterMode = "all" | "offline" | "saved";
const PAGE_SIZE = 40;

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
  const [stats, setStats] = useState<CatalogStats>({
    totalProblems: 0,
    offlineCount: 0,
    bookmarkedCount: 0,
    solvedCount: 0,
    providers: [],
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState("all");
  const [minRating, setMinRating] = useState("");
  const [maxRating, setMaxRating] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [queueing, setQueueing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    setPage(1);
  }, [query, provider, minRating, maxRating, filter]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const parsedMin = minRating.trim() ? Number(minRating) : undefined;
        const parsedMax = maxRating.trim() ? Number(maxRating) : undefined;

        const data = await getCatalog({
          q: query,
          provider,
          minRating: Number.isFinite(parsedMin) ? parsedMin : undefined,
          maxRating: Number.isFinite(parsedMax) ? parsedMax : undefined,
          offlineOnly: filter === "offline",
          savedOnly: filter === "saved",
          page,
          limit: PAGE_SIZE,
        });

        if (!active) return;
        setProblems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setStats(data.stats);
        setError("");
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
    }, query || minRating || maxRating ? 220 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, provider, minRating, maxRating, filter, page, reloadToken]);

  async function handleSyncCatalog() {
    if (syncing) return;
    setSyncing(true);
    setNotice("");
    setError("");
    try {
      const result = await refreshCatalog();
      setNotice(result.message);
      setPage(1);
      setReloadToken((t) => t + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to sync full catalog."
      );
    } finally {
      setSyncing(false);
    }
  }

  async function handleQueueFiltered() {
    if (queueing) return;
    setQueueing(true);
    setNotice("");
    setError("");
    try {
      const parsedMin = minRating.trim() ? Number(minRating) : undefined;
      const parsedMax = maxRating.trim() ? Number(maxRating) : undefined;
      const result = await enqueueProblems({
        filter: {
          q: query,
          provider: provider === "all" ? undefined : provider,
          minRating: Number.isFinite(parsedMin) ? parsedMin : undefined,
          maxRating: Number.isFinite(parsedMax) ? parsedMax : undefined,
          limit: 20,
        },
      });
      setNotice(
        `${result.message} Open DevVault Companion and click Start Batch Download.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to queue problems."
      );
    } finally {
      setQueueing(false);
    }
  }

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
            <strong>{stats.totalProblems.toLocaleString()}</strong> cached
          </span>
          <span className="stat-pill">
            <strong>{stats.offlineCount.toLocaleString()}</strong> offline
          </span>
          <span className="stat-pill">
            <strong>{stats.solvedCount}</strong> solved
          </span>
          <button
            type="button"
            className="sync-catalog-btn"
            onClick={() => void handleSyncCatalog()}
            disabled={syncing}
          >
            {syncing ? "Syncing..." : "Sync Catalog"}
          </button>
          <button
            type="button"
            className="sync-catalog-btn"
            onClick={() => void handleQueueFiltered()}
            disabled={queueing}
          >
            {queueing ? "Queueing..." : "Queue 20"}
          </button>
          <Link to="/packs" className="sync-catalog-btn nav-link-pill">
            Packs
          </Link>
          <Link to="/queue" className="sync-catalog-btn nav-link-pill">
            Queue
          </Link>
          <Link to="/sync" className="sync-catalog-btn nav-link-pill">
            Sync
          </Link>
          <Link to="/analytics" className="analytics-nav-btn">
            Analytics
          </Link>
        </div>
      </header>

      {notice && <div className="analytics-notice notice-ok">{notice}</div>}

      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search title, tag, or ID (e.g. 1900A, dp, abc086)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="filter-select"
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
        >
          <option value="all">All providers</option>
          {stats.providers.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          className="rating-input"
          type="number"
          placeholder="Min"
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
        />
        <input
          className="rating-input"
          type="number"
          placeholder="Max"
          value={maxRating}
          onChange={(e) => setMaxRating(e.target.value)}
        />
        <div className="filter-group">
          {(
            [
              ["all", "All"],
              ["offline", "Offline"],
              ["saved", "Saved"],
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

      {error && <div className="status-panel status-panel-error">{error}</div>}

      {!loading && !error && problems.length === 0 && (
        <div className="status-panel">
          {filter === "offline"
            ? "No offline statements yet. Open a Codeforces or AtCoder problem and import it with DevVault Companion."
            : filter === "saved"
              ? "No bookmarked problems yet. Open a problem and click ☆ Save."
              : "No matching problems found."}
        </div>
      )}

      {!loading && !error && problems.length > 0 && (
        <>
          <div className="catalog-meta">
            Showing {problems.length} of {total.toLocaleString()} matching
            problems (page {page} of {totalPages})
          </div>

          <div className="problem-list">
            {problems.map((problem) => {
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

          {totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="filter-btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Prev
              </button>
              <span className="muted-sm">
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              </span>
              <button
                type="button"
                className="filter-btn"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
