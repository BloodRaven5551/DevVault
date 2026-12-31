import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { addBookmark, removeBookmark } from "../api/bookmarks";
import {
  addProblemsToCollection,
  getCollections,
  type CollectionSummary,
} from "../api/collections";
import { gradeReview, type ReviewGrade } from "../api/reviews";
import type { WorkspaceStatus } from "../api/workspaces";
import { ProblemMarkdown } from "../components/ProblemMarkdown";
import { WorkspaceEditorPane } from "../components/WorkspaceEditorPane";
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

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className="copy-btn" onClick={handleCopy}>
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

export default function ProblemDetailsPage() {
  const { id } = useParams();

  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [packAddedMsg, setPackAddedMsg] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [status, setStatus] = useState<WorkspaceStatus>({
    solved: false,
    attempted: false,
  });
  const [splitPct, setSplitPct] = useState<number>(() => {
    const saved = Number(localStorage.getItem("devvault_split_pct"));
    return Number.isFinite(saved) && saved >= 30 && saved <= 70 ? saved : 50;
  });
  const [dragging, setDragging] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!dragging) return;

    const handleMove = (event: MouseEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(70, Math.max(30, rawPct));
      setSplitPct(clamped);
    };

    const handleUp = () => {
      setDragging(false);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [dragging]);

  useEffect(() => {
    localStorage.setItem("devvault_split_pct", String(Math.round(splitPct)));
  }, [splitPct]);

  useEffect(() => {
    void getCollections()
      .then((list) => setCollections(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadProblem() {
      if (!id) return;

      setLoading(true);
      try {
        const data = await service.getProblem(id);
        setProblem(data);
        setBookmarked(Boolean(data.bookmarked));
        setStatus({
          solved: Boolean(data.solved),
          attempted: Boolean(data.attempted),
        });
        setError("");
      } catch (err) {
        console.error(err);
        setError("Unable to load problem.");
      } finally {
        setLoading(false);
      }
    }

    void loadProblem();
  }, [id]);

  const handleStatusChange = useCallback((next: WorkspaceStatus) => {
    setStatus(next);
  }, []);

  async function handleToggleBookmark() {
    if (!problem || bookmarkBusy) return;
    setBookmarkBusy(true);
    try {
      if (bookmarked) {
        await removeBookmark(problem.id);
        setBookmarked(false);
      } else {
        await addBookmark(problem.id);
        setBookmarked(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBookmarkBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-panel">Loading problem...</div>
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="page-container">
        <div className="details-nav">
          <Link to="/" className="back-link">
            ← Back to Problems
          </Link>
        </div>
        <div className="status-panel status-panel-error">
          {error || "Problem not found."}
        </div>
      </div>
    );
  }

  const hasStatement = Boolean(problem.statement?.trim());

  return (
    <div className="workspace-shell">
      <nav className="workspace-topbar">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <div className="workspace-topbar-center">
          <span className="provider-id">
            {problem.provider} · {problem.providerProblemId}
          </span>
          <span className="workspace-topbar-title">{problem.title}</span>
        </div>
        <div className="topbar-actions">
          {collections.length > 0 && (
            <select
              className="pack-add-select"
              defaultValue=""
              onChange={async (e) => {
                const packId = Number(e.target.value);
                e.target.value = "";
                if (!packId) return;
                try {
                  await addProblemsToCollection(packId, [problem.id]);
                  const pack = collections.find((c) => c.id === packId);
                  setPackAddedMsg(`Added to ${pack?.name ?? "pack"}`);
                  setTimeout(() => setPackAddedMsg(""), 2000);
                } catch {
                  setPackAddedMsg("Failed to add");
                  setTimeout(() => setPackAddedMsg(""), 2000);
                }
              }}
            >
              <option value="">
                {packAddedMsg || "+ Pack"}
              </option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className={`bookmark-btn ${bookmarked ? "active" : ""}`}
            onClick={() => void handleToggleBookmark()}
            disabled={bookmarkBusy}
          >
            {bookmarked ? "★ Saved" : "☆ Save"}
          </button>
          {problem.url && (
            <a
              href={problem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="back-link"
            >
              Open ↗
            </a>
          )}
        </div>
      </nav>

      <div
        ref={splitContainerRef}
        className="workspace-split"
        style={{
          ["--split-left" as string]: `${splitPct}%`,
        }}
      >
        <div className="statement-pane">
          <header className="details-header-card">
            <div className="problem-meta-left">
              <span className="provider-id">
                {problem.provider} · {problem.providerProblemId}
              </span>
              <span className={difficultyClass(problem.difficulty)}>
                {problem.difficulty}
              </span>
              {problem.rating !== undefined && (
                <span className="badge badge-rating">{problem.rating}</span>
              )}
              {hasStatement && (
                <span className="badge badge-offline">Offline</span>
              )}
              {status.solved && (
                <span className="badge badge-solved">Solved</span>
              )}
              {!status.solved && status.attempted && (
                <span className="badge badge-attempted">Attempted</span>
              )}
            </div>

            <h1 className="details-title">{problem.title}</h1>

            {(problem.timeLimit || problem.memoryLimit) && (
              <div className="limits-row">
                {problem.timeLimit && (
                  <span>
                    Time limit: <strong>{problem.timeLimit}</strong>
                  </span>
                )}
                {problem.memoryLimit && (
                  <span>
                    Memory limit: <strong>{problem.memoryLimit}</strong>
                  </span>
                )}
              </div>
            )}

            {problem.tags.length > 0 && (
              <div className="tag-list">
                {problem.tags.map((tag) => (
                  <span key={tag} className="tag-chip">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {status.solved && (
              <div className="review-inline-bar">
                <span className="muted-sm">Schedule SM-2 review:</span>
                <div className="review-inline-btns">
                  {(["again", "hard", "good", "easy"] as ReviewGrade[]).map(
                    (g) => (
                      <button
                        key={g}
                        type="button"
                        className={`review-grade-btn grade-${g}`}
                        onClick={async () => {
                          try {
                            const res = await gradeReview(problem.id, g);
                            setReviewMsg(`Next in ${res.updated.intervalDays}d`);
                            setTimeout(() => setReviewMsg(""), 2500);
                          } catch {
                            setReviewMsg("Failed");
                          }
                        }}
                      >
                        {g}
                      </button>
                    )
                  )}
                </div>
                {reviewMsg && <span className="muted-sm">{reviewMsg}</span>}
              </div>
            )}
          </header>

          {!hasStatement ? (
            <section className="section-card">
              <h2 className="section-title">Statement not imported yet</h2>
              <p className="app-subtitle">
                Only metadata is currently cached for this problem. Open it in
                Chrome and click <strong>Import to DevVault</strong> in DevVault
                Companion to save the full statement and examples offline.
              </p>
              {problem.url && (
                <a
                  href={problem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-link"
                >
                  Open on {problem.provider} ↗
                </a>
              )}
            </section>
          ) : (
            <>
              <section className="section-card">
                <h2 className="section-title">Problem Statement</h2>
                <ProblemMarkdown content={problem.statement} />
              </section>

              {problem.input && (
                <section className="section-card">
                  <h2 className="section-title">Input</h2>
                  <ProblemMarkdown content={problem.input} />
                </section>
              )}

              {problem.output && (
                <section className="section-card">
                  <h2 className="section-title">Output</h2>
                  <ProblemMarkdown content={problem.output} />
                </section>
              )}

              {problem.examples.length > 0 && (
                <section className="section-card">
                  <h2 className="section-title">Examples</h2>
                  <div className="examples-list">
                    {problem.examples.map((example, index) => (
                      <div key={index} className="example-card">
                        <div className="example-header">
                          Example {index + 1}
                        </div>
                        <div className="example-grid">
                          <div className="example-pane">
                            <div className="example-pane-header">
                              <span>Input</span>
                              <CopyButton value={example.input} />
                            </div>
                            <pre className="example-pre">{example.input}</pre>
                          </div>
                          <div className="example-pane">
                            <div className="example-pane-header">
                              <span>Output</span>
                              <CopyButton value={example.output} />
                            </div>
                            <pre className="example-pre">{example.output}</pre>
                          </div>
                        </div>
                        {example.explanation && (
                          <div className="example-explanation">
                            <ProblemMarkdown content={example.explanation} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {problem.constraints && (
                <section className="section-card">
                  <h2 className="section-title">Constraints</h2>
                  <ProblemMarkdown content={problem.constraints} />
                </section>
              )}

              {problem.note && (
                <section className="section-card">
                  <h2 className="section-title">Note</h2>
                  <ProblemMarkdown content={problem.note} />
                </section>
              )}
            </>
          )}
        </div>

        <div
          className={`split-divider ${dragging ? "active" : ""}`}
          role="separator"
          aria-orientation="vertical"
          title="Drag to resize panes"
          onMouseDown={() => setDragging(true)}
        />

        <WorkspaceEditorPane
          problemId={problem.id}
          sampleCount={problem.examples.length}
          onStatusChange={handleStatusChange}
        />
      </div>
    </div>
  );
}
