import { useCallback, useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";

import { GraphVisualizer } from "./GraphVisualizer";
import { ProblemMarkdown } from "./ProblemMarkdown";
import {
  getHintStatus,
  getLanguages,
  getStressFiles,
  getWorkspace,
  lintSolution,
  requestHint,
  runSolution,
  runStressTest,
  saveNotes,
  saveSolution,
  type HintEngineStatus,
  type HintLevel,
  type HintResponse,
  type LanguageInfo,
  type LintReport,
  type RunCodeResponse,
  type StressTestResponse,
  type SubmissionRecord,
  type SubmissionVerdict,
  type TestVerdict,
  type WorkspaceStatus,
} from "../api/workspaces";

interface WorkspaceEditorPaneProps {
  problemId: string;
  sampleCount: number;
  onStatusChange?: (status: WorkspaceStatus) => void;
}

type SaveState = "loading" | "saved" | "unsaved" | "saving" | "error";
type RunnerTab =
  | "samples"
  | "custom"
  | "stress"
  | "graph"
  | "lint"
  | "hints"
  | "notes"
  | "history";

function verdictClass(verdict: TestVerdict | SubmissionVerdict): string {
  switch (verdict) {
    case "AC":
      return "verdict verdict-ac";
    case "WA":
    case "RE":
    case "CE":
      return "verdict verdict-fail";
    case "TLE":
      return "verdict verdict-tle";
    default:
      return "verdict verdict-done";
  }
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WorkspaceEditorPane({
  problemId,
  sampleCount,
  onStatusChange,
}: WorkspaceEditorPaneProps) {
  const [languages, setLanguages] = useState<LanguageInfo[]>([]);
  const [language, setLanguage] = useState("cpp");
  const [filename, setFilename] = useState("solution.cpp");
  const [monacoLanguage, setMonacoLanguage] = useState("cpp");
  const [code, setCode] = useState("");
  const [notesText, setNotesText] = useState("");
  const [notesMode, setNotesMode] = useState<"write" | "preview">("write");
  const [insights, setInsights] = useState<string[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [notesSaveState, setNotesSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState("");
  const [activeTab, setActiveTab] = useState<RunnerTab>(
    sampleCount > 0 ? "samples" : "custom"
  );
  const [customInput, setCustomInput] = useState("");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");
  const [runResult, setRunResult] = useState<RunCodeResponse | null>(null);
  const [bruteCode, setBruteCode] = useState("");
  const [generatorCode, setGeneratorCode] = useState("");
  const [stressIterations, setStressIterations] = useState(50);
  const [stressRunning, setStressRunning] = useState(false);
  const [stressResult, setStressResult] = useState<StressTestResponse | null>(
    null
  );
  const [stressError, setStressError] = useState("");
  const [stressLoaded, setStressLoaded] = useState(false);
  const [lintReport, setLintReport] = useState<LintReport | null>(null);
  const [lintRunning, setLintRunning] = useState(false);
  const [lintError, setLintError] = useState("");
  const [hintStatus, setHintStatus] = useState<HintEngineStatus | null>(null);
  const [hints, setHints] = useState<Partial<Record<HintLevel, HintResponse>>>(
    {}
  );
  const [hintLoading, setHintLoading] = useState<HintLevel | null>(null);
  const [hintError, setHintError] = useState("");

  const codeRef = useRef(code);
  codeRef.current = code;
  const languageRef = useRef(language);
  languageRef.current = language;
  const insightsRef = useRef(insights);
  insightsRef.current = insights;
  const loadedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void getLanguages()
      .then((list) => setLanguages(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setActiveTab(sampleCount > 0 ? "samples" : "custom");
  }, [sampleCount, problemId]);

  useEffect(() => {
    let active = true;
    loadedRef.current = false;
    setSaveState("loading");
    setRunResult(null);
    setRunError("");
    setStressResult(null);
    setStressError("");
    setStressLoaded(false);
    setHints({});
    setHintError("");

    async function load() {
      try {
        const workspace = await getWorkspace(problemId);
        if (!active) return;
        setCode(workspace.code);
        setLanguage(workspace.language);
        setFilename(workspace.filename);
        setMonacoLanguage(workspace.monacoLanguage);
        setNotesText(workspace.notes?.user ?? "");
        setInsights(workspace.notes?.insights ?? []);
        setSubmissions(workspace.submissions ?? []);
        onStatusChange?.(workspace.status);
        loadedRef.current = true;
        setSaveState("saved");
        setNotesSaveState("saved");
        setSaveError("");
      } catch (err) {
        if (!active) return;
        setSaveState("error");
        setSaveError(
          err instanceof Error ? err.message : "Failed to load workspace."
        );
      }
    }

    void load();

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    };
  }, [problemId, onStatusChange]);

  const persistCode = useCallback(
    async (value: string, lang: string) => {
      if (!loadedRef.current) return;
      setSaveState("saving");
      try {
        await saveSolution(problemId, value, lang);
        setSaveState("saved");
        setSaveError("");
      } catch (err) {
        setSaveState("error");
        setSaveError(
          err instanceof Error ? err.message : "Failed to save solution."
        );
      }
    },
    [problemId]
  );

  const persistNotes = useCallback(
    async (user: string) => {
      if (!loadedRef.current) return;
      setNotesSaveState("saving");
      try {
        await saveNotes(problemId, { user, insights: insightsRef.current });
        setNotesSaveState("saved");
      } catch {
        setNotesSaveState("error");
      }
    },
    [problemId]
  );

  async function handleLanguageChange(nextLanguage: string) {
    if (nextLanguage === language) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    if (loadedRef.current) {
      await persistCode(codeRef.current, languageRef.current);
    }

    setSaveState("loading");
    setRunResult(null);
    setRunError("");
    setStressResult(null);
    setStressError("");
    setStressLoaded(false);
    setHints({});
    setHintError("");
    try {
      const workspace = await getWorkspace(problemId, nextLanguage);
      setLanguage(workspace.language);
      setFilename(workspace.filename);
      setMonacoLanguage(workspace.monacoLanguage);
      setCode(workspace.code);
      setSaveState("saved");
      setSaveError("");
    } catch (err) {
      setSaveState("error");
      setSaveError(
        err instanceof Error ? err.message : "Failed to switch language."
      );
    }
  }

  function handleCodeChange(nextValue: string | undefined) {
    const value = nextValue ?? "";
    setCode(value);
    if (!loadedRef.current) return;

    setSaveState("unsaved");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    const currentLang = languageRef.current;
    saveTimerRef.current = setTimeout(() => {
      void persistCode(value, currentLang);
    }, 900);
  }

  async function handleManualSave() {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await persistCode(codeRef.current, languageRef.current);
  }

  function handleNotesChange(value: string) {
    setNotesText(value);
    if (!loadedRef.current) return;

    setNotesSaveState("unsaved");
    if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    notesTimerRef.current = setTimeout(() => {
      void persistNotes(value);
    }, 700);
  }

  async function handleRun(mode: "samples" | "custom") {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setActiveTab(mode);
    setRunning(true);
    setRunError("");
    setRunResult(null);

    try {
      const result = await runSolution(problemId, {
        code: codeRef.current,
        language: languageRef.current,
        mode,
        customInput: mode === "custom" ? customInput : undefined,
      });
      setSaveState("saved");
      setRunResult(result);

      if (result.submissions) {
        setSubmissions(result.submissions);
        const solved = result.submissions.some((s) => s.verdict === "AC");
        onStatusChange?.({
          solved,
          attempted: result.submissions.length > 0,
        });
      }
    } catch (err) {
      setRunError(
        err instanceof Error ? err.message : "Failed to execute solution."
      );
    } finally {
      setRunning(false);
    }
  }

  useEffect(() => {
    if (activeTab !== "stress" || stressLoaded) return;
    let active = true;
    void getStressFiles(problemId)
      .then((files) => {
        if (!active) return;
        setBruteCode(files.bruteCode);
        setGeneratorCode(files.generatorCode);
        setStressLoaded(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeTab, stressLoaded, problemId]);

  async function handleRunStress() {
    if (stressRunning) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setStressRunning(true);
    setStressError("");
    setStressResult(null);
    try {
      const result = await runStressTest(problemId, {
        code: codeRef.current,
        language: languageRef.current,
        bruteCode,
        generatorCode,
        iterations: stressIterations,
      });
      setSaveState("saved");
      setStressResult(result);
    } catch (err) {
      setStressError(
        err instanceof Error ? err.message : "Failed to run stress test."
      );
    } finally {
      setStressRunning(false);
    }
  }

  async function handleRunLint() {
    setLintRunning(true);
    setLintError("");
    try {
      const report = await lintSolution(problemId, {
        code: codeRef.current,
        language: languageRef.current,
      });
      setLintReport(report);
    } catch (err) {
      setLintError(
        err instanceof Error ? err.message : "Failed to analyze code."
      );
    } finally {
      setLintRunning(false);
    }
  }

  useEffect(() => {
    if (activeTab !== "hints" || hintStatus) return;
    void getHintStatus()
      .then((status) => setHintStatus(status))
      .catch(() => {});
  }, [activeTab, hintStatus]);

  async function handleRequestHint(level: HintLevel) {
    setHintLoading(level);
    setHintError("");
    try {
      const response = await requestHint(problemId, {
        level,
        code: codeRef.current,
        language: languageRef.current,
      });
      setHints((prev) => ({ ...prev, [level]: response }));
    } catch (err) {
      setHintError(err instanceof Error ? err.message : "Failed to get hint.");
    } finally {
      setHintLoading(null);
    }
  }

  const installedLanguages = languages.filter((l) => l.installed);
  const missingLanguages = languages.filter((l) => !l.installed);
  const activeLangInfo = languages.find((l) => l.id === language);

  const passedCount =
    runResult?.results.filter((r) => r.verdict === "AC").length ?? 0;
  const runTargetMode: "samples" | "custom" =
    activeTab === "custom" || sampleCount === 0 ? "custom" : "samples";

  return (
    <aside className="editor-pane">
      <div className="editor-toolbar">
        <div className="editor-file-info">
          <span className="file-badge">{filename}</span>
          <select
            className="lang-select"
            value={language}
            onChange={(e) => void handleLanguageChange(e.target.value)}
            disabled={saveState === "loading"}
          >
            {languages.length === 0 && <option value="cpp">C++20</option>}
            {installedLanguages.length > 0 && (
              <optgroup label="Installed (ready to run)">
                {installedLanguages.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </optgroup>
            )}
            {missingLanguages.length > 0 && (
              <optgroup label="Other CP Languages (not installed)">
                {missingLanguages.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label} (missing)
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <span className={`save-status save-${saveState}`}>
            {saveState === "loading" && "Loading..."}
            {saveState === "saved" && "Saved"}
            {saveState === "unsaved" && "Unsaved"}
            {saveState === "saving" && "Saving..."}
            {saveState === "error" && "Save error"}
          </span>
        </div>

        <div className="editor-actions">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => void handleManualSave()}
            disabled={saveState === "loading" || saveState === "saving"}
          >
            Save
          </button>
          <button
            type="button"
            className="btn-run"
            onClick={() => void handleRun(runTargetMode)}
            disabled={running || saveState === "loading"}
          >
            {running
              ? "Running..."
              : runTargetMode === "samples"
                ? "Run Samples"
                : "Run Custom"}
          </button>
        </div>
      </div>

      {activeLangInfo && !activeLangInfo.installed && (
        <div className="inline-warn">
          {activeLangInfo.label} runtime is not installed locally.{" "}
          {activeLangInfo.installHint}
        </div>
      )}

      {saveError && <div className="inline-error">{saveError}</div>}

      <div className="monaco-wrapper">
        <Editor
          height="100%"
          language={monacoLanguage}
          theme="vs-dark"
          value={code}
          onChange={handleCodeChange}
          onMount={(editor, monaco) => {
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
              void handleManualSave();
            });
          }}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            automaticLayout: true,
            scrollBeyondLastLine: false,
            tabSize: 4,
            wordWrap: "off",
            padding: { top: 12 },
          }}
        />
      </div>

      <div className="runner-panel">
        <div className="runner-tabs">
          <button
            type="button"
            className={`runner-tab ${activeTab === "samples" ? "active" : ""}`}
            onClick={() => setActiveTab("samples")}
          >
            Samples ({sampleCount})
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "custom" ? "active" : ""}`}
            onClick={() => setActiveTab("custom")}
          >
            Custom Input
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "stress" ? "active" : ""}`}
            onClick={() => setActiveTab("stress")}
          >
            Stress
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "graph" ? "active" : ""}`}
            onClick={() => setActiveTab("graph")}
          >
            Graph
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "lint" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("lint");
              void handleRunLint();
            }}
          >
            Lint
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "hints" ? "active" : ""}`}
            onClick={() => setActiveTab("hints")}
          >
            Hints
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "notes" ? "active" : ""}`}
            onClick={() => setActiveTab("notes")}
          >
            Notes
          </button>
          <button
            type="button"
            className={`runner-tab ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            History ({submissions.length})
          </button>

          {activeTab === "samples" &&
            runResult?.status === "OK" &&
            runResult.results.length > 0 && (
              <span className="runner-summary">
                {passedCount}/{runResult.results.length} passed
              </span>
            )}

          {activeTab === "notes" && (
            <span className={`runner-summary save-${notesSaveState}`}>
              {notesSaveState === "saving" && "Saving..."}
              {notesSaveState === "unsaved" && "Unsaved"}
              {notesSaveState === "saved" && "Saved"}
              {notesSaveState === "error" && "Save failed"}
            </span>
          )}
        </div>

        <div className="runner-body">
          {activeTab === "hints" && (
            <div className="stress-panel">
              <div className="stress-controls">
                <div className="filter-group">
                  {(
                    [
                      ["nudge", "1. Nudge"],
                      ["approach", "2. Approach"],
                      ["edge_case", "3. Edge Case"],
                    ] as const
                  ).map(([level, label]) => (
                    <button
                      key={level}
                      type="button"
                      className={`notes-mode-btn ${hints[level] ? "active" : ""}`}
                      disabled={hintLoading !== null}
                      onClick={() => void handleRequestHint(level)}
                    >
                      {hintLoading === level ? "Thinking..." : label}
                    </button>
                  ))}
                </div>
                <span className="muted-sm">
                  {hintStatus?.available
                    ? `Ollama: ${hintStatus.model}`
                    : "Offline heuristics"}
                </span>
              </div>

              {hintError && <div className="inline-error">{hintError}</div>}

              {Object.keys(hints).length === 0 && !hintLoading && (
                <p className="runner-hint">
                  Unlock progressive hints step-by-step without spoiling the
                  full solution. Automatically uses local Ollama if running, or
                  built-in tag heuristics offline.
                </p>
              )}

              {(["nudge", "approach", "edge_case"] as const).map((level) => {
                const entry = hints[level];
                if (!entry) return null;
                return (
                  <div key={level} className="result-card">
                    <div className="result-header">
                      <span className="badge badge-rating">
                        {level === "edge_case" ? "Edge Case" : level}
                      </span>
                      <span className="muted-sm" style={{ marginLeft: "auto" }}>
                        {entry.source === "ollama"
                          ? `Ollama (${entry.model})`
                          : "Offline"}
                      </span>
                    </div>
                    <ProblemMarkdown content={entry.hint} />
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "lint" && (
            <div className="stress-panel">
              <div className="stress-controls">
                <div className="problem-meta-left">
                  {lintReport && (
                    <>
                      <span className="badge badge-rating">
                        Est. {lintReport.estimatedComplexity}
                      </span>
                      <span className="muted-sm">
                        {lintReport.lineCount} lines · max loop depth{" "}
                        {lintReport.maxLoopDepth}
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: "0.28rem 0.7rem", fontSize: "0.78rem" }}
                  disabled={lintRunning}
                  onClick={() => void handleRunLint()}
                >
                  {lintRunning ? "Checking..." : "Re-analyze"}
                </button>
              </div>

              {lintError && <div className="inline-error">{lintError}</div>}

              {lintReport && lintReport.findings.length === 0 && (
                <div
                  className="analytics-notice notice-ok"
                  style={{ marginBottom: 0 }}
                >
                  No common CP pitfalls detected!
                </div>
              )}

              {lintReport && lintReport.findings.length > 0 && (
                <div className="result-list">
                  {lintReport.findings.map((finding) => (
                    <div key={finding.id} className="result-card">
                      <div className="result-header">
                        <span
                          className={`verdict ${
                            finding.severity === "error"
                              ? "verdict-fail"
                              : finding.severity === "warn"
                                ? "verdict-tle"
                                : "verdict-done"
                          }`}
                        >
                          {finding.severity.toUpperCase()}
                        </span>
                        <span className="result-title">{finding.title}</span>
                        <span className="result-time">L{finding.line}</span>
                      </div>
                      <p className="runner-hint">{finding.suggestion}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "graph" && <GraphVisualizer />}

          {activeTab === "stress" && (
            <div className="stress-panel">
              <div className="stress-controls">
                <label className="muted-sm">
                  Runs:{" "}
                  <select
                    className="lang-select"
                    value={stressIterations}
                    onChange={(e) => setStressIterations(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={200}>200</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="btn-run"
                  style={{ padding: "0.32rem 0.75rem", fontSize: "0.78rem" }}
                  disabled={stressRunning || !stressLoaded}
                  onClick={() => void handleRunStress()}
                >
                  {stressRunning ? "Testing..." : "Run Stress Test"}
                </button>
              </div>

              <div className="stress-editors">
                <div>
                  <span className="result-label">brute.cpp (C++20)</span>
                  <textarea
                    className="stress-textarea"
                    value={bruteCode}
                    onChange={(e) => setBruteCode(e.target.value)}
                    spellCheck={false}
                  />
                </div>
                <div>
                  <span className="result-label">gen.py (Python 3)</span>
                  <textarea
                    className="stress-textarea"
                    value={generatorCode}
                    onChange={(e) => setGeneratorCode(e.target.value)}
                    spellCheck={false}
                  />
                </div>
              </div>

              {stressError && <div className="inline-error">{stressError}</div>}

              {stressResult?.status === "PASS" && (
                <div className="analytics-notice notice-ok" style={{ marginBottom: 0 }}>
                  Passed {stressResult.iterationsRun}/{stressResult.maxIterations}{" "}
                  random tests in {stressResult.timeMs} ms!
                </div>
              )}

              {(stressResult?.status === "CE" ||
                stressResult?.status === "ERROR") && (
                <div className="compile-error-box">
                  <strong>
                    {stressResult.status === "CE"
                      ? "Compilation Error"
                      : "Stress Test Error"}
                  </strong>
                  <pre>{stressResult.error}</pre>
                </div>
              )}

              {stressResult?.status === "FAIL" &&
                stressResult.counterexample && (
                  <div className="result-card">
                    <div className="result-header">
                      <span className="verdict verdict-fail">
                        COUNTEREXAMPLE #{stressResult.counterexample.iteration}
                      </span>
                      <button
                        type="button"
                        className="copy-btn"
                        style={{ marginLeft: "auto" }}
                        onClick={() => {
                          setCustomInput(stressResult.counterexample!.input);
                          setActiveTab("custom");
                        }}
                      >
                        Send to Custom Input
                      </button>
                    </div>
                    <div className="result-compare">
                      <div>
                        <span className="result-label">Input</span>
                        <pre>{stressResult.counterexample.input}</pre>
                      </div>
                      <div>
                        <span className="result-label">Expected (brute)</span>
                        <pre>{stressResult.counterexample.expected}</pre>
                      </div>
                    </div>
                    <div className="result-stderr">
                      <span className="result-label">Actual (yours)</span>
                      <pre>{stressResult.counterexample.actual}</pre>
                    </div>
                  </div>
                )}
            </div>
          )}

          {activeTab === "notes" && (
            <div className="notes-panel">
              <div className="notes-toolbar">
                <div className="filter-group">
                  <button
                    type="button"
                    className={`notes-mode-btn ${notesMode === "write" ? "active" : ""}`}
                    onClick={() => setNotesMode("write")}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    className={`notes-mode-btn ${notesMode === "preview" ? "active" : ""}`}
                    onClick={() => setNotesMode("preview")}
                  >
                    Preview
                  </button>
                </div>
                <span className="muted-sm">Markdown + KaTeX supported</span>
              </div>

              {notesMode === "write" ? (
                <textarea
                  className="notes-textarea"
                  placeholder="Write your approach, complexity (e.g. $O(n \log n)$), edge cases, and code snippets here (auto-saved to notes.json)..."
                  value={notesText}
                  onChange={(e) => handleNotesChange(e.target.value)}
                />
              ) : (
                <div className="notes-preview">
                  {notesText.trim() ? (
                    <ProblemMarkdown content={notesText} />
                  ) : (
                    <p className="runner-hint">
                      Nothing to preview yet. Switch to Write to add notes.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <>
              {submissions.length === 0 ? (
                <p className="runner-hint">
                  No runs recorded yet. Click Run Samples to log your first
                  attempt in submissions.json.
                </p>
              ) : (
                <div className="history-list">
                  {submissions.map((sub) => (
                    <div key={sub.id} className="history-row">
                      <span className={verdictClass(sub.verdict)}>
                        {sub.verdict}
                      </span>
                      <span className="history-score">
                        {sub.passedCount}/{sub.totalCount} samples
                      </span>
                      <span className="history-lang">{sub.language}</span>
                      <span className="result-time">{sub.maxTimeMs} ms</span>
                      <span className="history-time">
                        {formatTimestamp(sub.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {(activeTab === "samples" || activeTab === "custom") && (
            <>
              {activeTab === "custom" && (
                <textarea
                  className="custom-input"
                  placeholder="Enter custom stdin here..."
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                />
              )}

              {runError && <div className="inline-error">{runError}</div>}

              {!running && !runError && !runResult && (
                <p className="runner-hint">
                  {activeTab === "samples"
                    ? sampleCount > 0
                      ? `Click Run Samples to run ${filename} against all imported examples locally.`
                      : "No imported examples yet. Switch to Custom Input or import the problem from Companion."
                    : `Enter stdin above and click Run Custom to execute ${filename} locally.`}
                </p>
              )}

              {runResult?.status === "COMPILER_NOT_FOUND" && (
                <div className="compile-error-box">
                  <strong>Runtime not found:</strong> {runResult.compileError}
                </div>
              )}

              {runResult?.status === "CE" && (
                <div className="compile-error-box">
                  <strong>Compilation Error</strong>
                  <pre>{runResult.compileError}</pre>
                </div>
              )}

              {runResult?.status === "OK" && runResult.results.length > 0 && (
                <div className="result-list">
                  {runResult.results.map((result) => (
                    <div key={result.index} className="result-card">
                      <div className="result-header">
                        <span className={verdictClass(result.verdict)}>
                          {result.verdict}
                        </span>
                        <span className="result-title">
                          {result.expected !== undefined
                            ? `Sample ${result.index}`
                            : "Custom Output"}
                        </span>
                        <span className="result-time">{result.timeMs} ms</span>
                      </div>

                      {result.expected !== undefined ? (
                        <div className="result-compare">
                          <div>
                            <span className="result-label">Expected</span>
                            <pre>{result.expected}</pre>
                          </div>
                          <div>
                            <span className="result-label">Actual</span>
                            <pre>{result.output || "(empty)"}</pre>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <span className="result-label">Output</span>
                          <pre>{result.output || "(empty)"}</pre>
                        </div>
                      )}

                      {result.stderr && (
                        <div className="result-stderr">
                          <span className="result-label">Stderr</span>
                          <pre>{result.stderr}</pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
