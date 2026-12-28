import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  createCollection,
  deleteCollection,
  getBuiltInTemplates,
  getCollectionDetails,
  getCollections,
  installBuiltInTemplate,
  queueCollectionMissing,
  removeProblemFromCollection,
  type BuiltInPackTemplate,
  type CollectionSummary,
} from "../api/collections";
import type { Problem } from "../types/Problem";

export default function CollectionsPage() {
  const navigate = useNavigate();

  const [templates, setTemplates] = useState<BuiltInPackTemplate[]>([]);
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedProblems, setSelectedProblems] = useState<Problem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [installingId, setInstallingId] = useState<string | null>(null);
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
    void getBuiltInTemplates()
      .then((list) => setTemplates(list))
      .catch(() => {});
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

  async function handleInstallTemplate(
    templateId: string,
    autoQueue: boolean
  ) {
    setInstallingId(templateId);
    setNotice("");
    setError("");
    try {
      const res = await installBuiltInTemplate(templateId);
      let msg = res.message;
      if (autoQueue) {
        const queued = await queueCollectionMissing(res.collection.id);
        msg = `${msg} ${queued.message}`;
      }
      setNotice(msg);
      setSelectedId(res.collection.id);
      await refreshList(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to install pack.");
    } finally {
      setInstallingId(null);
    }
  }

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
            Install curated 40/50/75-problem roadmaps in one click, or build
            custom packs directly from catalog filters.
          </p>
        </div>
      </header>

      {notice && <div className="analytics-notice notice-ok">{notice}</div>}
      {error && <div className="analytics-notice notice-err">{error}</div>}

      {templates.length > 0 && (
        <section className="section-card">
          <h2 className="section-title">Curated Built-In Study Plans</h2>
          <div className="template-grid">
            {templates.map((tpl) => {
              const alreadyInstalled = collections.some(
                (c) => c.name === tpl.name
              );
              const busy = installingId === tpl.id;
              return (
                <article key={tpl.id} className="template-card">
                  <div className="problem-card-top">
                    <span className="badge badge-rating">{tpl.badge}</span>
                    <span className="muted-sm">{tpl.targetCount} problems</span>
                  </div>
                  <h3 className="template-title">{tpl.name}</h3>
                  <p className="muted-sm template-desc">{tpl.description}</p>
                  <div className="queue-actions">
                    <button
                      type="button"
                      className="btn-sync"
                      style={{ padding: "0.38rem 0.75rem", fontSize: "0.78rem" }}
                      disabled={busy}
                      onClick={() => void handleInstallTemplate(tpl.id, false)}
                    >
                      {busy
                        ? "Installing..."
                        : alreadyInstalled
                          ? "Refresh Pack"
                          : "Install Pack"}
                    </button>
                    <button
                      type="button"
                      className="filter-btn"
                      style={{ padding: "0.38rem 0.7rem", fontSize: "0.78rem" }}
                      disabled={busy}
                      onClick={() => void handleInstallTemplate(tpl.id, true)}
                    >
                      Install & Queue
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <form className="pack-create-form" onSubmit={(e) => void handleCreate(e)}>
        <input
          className="search-input"
          type="text"
          placeholder="Create custom pack (e.g. Train Trip DP)"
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

      <div className="packs-grid">
        <section className="section-card">
          <h2 className="section-title">Your Packs ({collections.length})</h2>
          {collections.length === 0 ? (
            <p className="app-subtitle">
              No packs yet. Install a curated plan above or create your own!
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
                  This pack is empty. Add problems straight from the catalog
                  list using <strong>+ Pack</strong> or{" "}
                  <strong>Save Filter as Pack</strong>.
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
