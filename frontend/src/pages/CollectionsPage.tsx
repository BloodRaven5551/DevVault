import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  createCollection,
  deleteCollection,
  getCollectionDetails,
  getCollections,
  queueCollectionMissing,
  removeProblemFromCollection,
  type CollectionSummary,
} from "../api/collections";
import type { Problem } from "../types/Problem";

export default function CollectionsPage() {
  const navigate = useNavigate();

  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedProblems, setSelectedProblems] = useState<Problem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function refreshList(keepSelection = true) {
    try {
      const list = await getCollections();
      setCollections(list);
      if (!keepSelection && list.length > 0) {
        setSelectedId(list[0].id);
      } else if (
        selectedId !== null &&
        !list.some((item) => item.id === selectedId)
      ) {
        setSelectedId(list[0]?.id ?? null);
      } else if (selectedId === null && list.length > 0) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load study packs."
      );
    }
  }

  async function refreshDetails(id: number) {
    try {
      const details = await getCollectionDetails(id);
      setSelectedProblems(details.problems);
    } catch {
      setSelectedProblems([]);
    }
  }

  useEffect(() => {
    void refreshList(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId !== null) {
      void refreshDetails(selectedId);
    } else {
      setSelectedProblems([]);
    }
  }, [selectedId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setNotice("");
    setError("");
    try {
      const created = await createCollection(name, description);
      setName("");
      setDescription("");
      setNotice(`Created pack "${created.name}".`);
      setSelectedId(created.id);
      await refreshList(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create pack.");
    }
  }

  async function handleQueuePack(id: number) {
    setNotice("");
    setError("");
    try {
      const res = await queueCollectionMissing(id);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to queue pack.");
    }
  }

  async function handleDeletePack(id: number) {
    setNotice("");
    setError("");
    try {
      await deleteCollection(id);
      setNotice("Pack deleted (problems and solutions are kept).");
      await refreshList(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete pack.");
    }
  }

  async function handleRemoveProblem(collectionId: number, problemId: string) {
    try {
      await removeProblemFromCollection(collectionId, problemId);
      await Promise.all([refreshList(true), refreshDetails(collectionId)]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove problem."
      );
    }
  }

  const selected = collections.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="page-container">
      <nav className="details-nav">
        <Link to="/" className="back-link">
          ← Back to Problems
        </Link>
        <div className="problem-meta-left">
          <Link to="/queue" className="back-link">
            Queue
          </Link>
          <Link to="/sync" className="back-link">
            Sync →
          </Link>
        </div>
      </nav>

      <header className="analytics-header">
        <div>
          <h1 className="app-title">Study Packs</h1>
          <p className="app-subtitle">
            Organize problems into named offline packs (e.g. "Train Trip DP")
            and queue missing statements in one click.
          </p>
        </div>
      </header>

      <form className="pack-create-form" onSubmit={(e) => void handleCreate(e)}>
        <input
          className="search-input"
          type="text"
          placeholder="Pack name (e.g. Train Trip DP)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="search-input"
          type="text"
          placeholder="Short description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button type="submit" className="btn-sync" disabled={!name.trim()}>
          Create Pack
        </button>
      </form>

      {notice && <div className="analytics-notice notice-ok">{notice}</div>}
      {error && <div className="analytics-notice notice-err">{error}</div>}

      <div className="packs-grid">
        <section className="section-card">
          <h2 className="section-title">Your Packs ({collections.length})</h2>
          {collections.length === 0 ? (
            <p className="app-subtitle">
              No packs yet. Create one above, then add problems from any problem
              page!
            </p>
          ) : (
            <div className="queue-list">
              {collections.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  className={`pack-list-item ${
                    pack.id === selectedId ? "active" : ""
                  }`}
                  onClick={() => setSelectedId(pack.id)}
                >
                  <div className="pack-item-top">
                    <strong>{pack.name}</strong>
                    <span className="muted-sm">
                      {pack.offlineCount}/{pack.totalCount} offline
                    </span>
                  </div>
                  {pack.description && (
                    <span className="muted-sm">{pack.description}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="section-card">
          {!selected ? (
            <p className="app-subtitle">
              Select a pack on the left to manage its problems.
            </p>
          ) : (
            <>
              <div
                className="section-head-row"
                style={{ marginBottom: "0.75rem" }}
              >
                <div>
                  <h2
                    className="section-title"
                    style={{ border: "none", padding: 0, margin: 0 }}
                  >
                    {selected.name}
                  </h2>
                  <span className="muted-sm">
                    {selected.offlineCount} of {selected.totalCount} offline
                    ready
                  </span>
                </div>
                <div className="queue-actions">
                  <button
                    type="button"
                    className="btn-sync"
                    onClick={() => void handleQueuePack(selected.id)}
                    disabled={selected.totalCount === 0}
                  >
                    Queue Missing
                  </button>
                  <button
                    type="button"
                    className="filter-btn"
                    onClick={() => void handleDeletePack(selected.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {selectedProblems.length === 0 ? (
                <p className="app-subtitle">
                  This pack is empty. Open any problem and pick{" "}
                  <strong>+ Pack</strong> in the top bar to add it here.
                </p>
              ) : (
                <div className="queue-list">
                  {selectedProblems.map((problem) => (
                    <div key={problem.id} className="queue-row">
                      <div className="queue-row-main">
                        <span className="provider-id">
                          {problem.provider} · {problem.providerProblemId}
                        </span>
                        <button
                          type="button"
                          className="queue-title-btn"
                          onClick={() =>
                            navigate(
                              `/problems/${encodeURIComponent(problem.id)}`
                            )
                          }
                        >
                          {problem.title}
                        </button>
                        {problem.statement?.trim() && (
                          <span className="badge badge-offline">Offline</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="copy-btn"
                        onClick={() =>
                          void handleRemoveProblem(selected.id, problem.id)
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
