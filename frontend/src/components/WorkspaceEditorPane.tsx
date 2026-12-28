import { useCallback, useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";

import {
  getWorkspace,
  runSolution,
  saveSolution,
  type RunCodeResponse,
  type TestVerdict,
} from "../api/workspaces";

interface WorkspaceEditorPaneProps {
  problemId: string;
  sampleCount: number;
}

type SaveState = "loading" | "saved" | "unsaved" | "saving" | "error";

function verdictClass(verdict: TestVerdict): string {
  switch (verdict) {
    case "AC":
      return "verdict verdict-ac";
    case "WA":
    case "RE":
      return "verdict verdict-fail";
    case "TLE":
      return "verdict verdict-tle";
    default:
      return "verdict verdict-done";
  }
}

export function WorkspaceEditorPane({
  problemId,
  sampleCount,
}: WorkspaceEditorPaneProps) {
  const [code, setCode] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [saveError, setSaveError] = useState("");
  const [activeTab, setActiveTab] = useState<"samples" | "custom">(
    sampleCount > 0 ? "samples" : "custom"
  );
  const [customInput, setCustomInput] = useState("");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");
  const [runResult, setRunResult] = useState<RunCodeResponse | null>(null);

  const codeRef = useRef(code);
  codeRef.current = code;
  const loadedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setActiveTab(sampleCount > 0 ? "samples" : "custom");
  }, [sampleCount, problemId]);

  useEffect(() => {
    let active = true;
    loadedRef.current = false;
    setSaveState("loading");
    setRunResult(null);
    setRunError("");

    async function load() {
      try {
        const workspace = await getWorkspace(problemId);
        if (!active) return;
        setCode(workspace.code);
        loadedRef.current = true;
        setSaveState("saved");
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
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [problemId]);

  const persistCode = useCallback(
    async (value: string) => {
      if (!loadedRef.current) return;
      setSaveState("saving");
      try {
        await saveSolution(problemId, value, "cpp");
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

  function handleCodeChange(nextValue: string | undefined) {
    const value = nextValue ?? "";
    setCode(value);
    if (!loadedRef.current) return;

    setSaveState("unsaved");
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      void persistCode(value);
    }, 900);
  }

  async function handleManualSave() {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    await persistCode(codeRef.current);
  }

  async function handleRun(mode: "samples" | "custom") {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    setActiveTab(mode);
    setRunning(true);
    setRunError("");
    setRunResult(null);

    try {
      const result = await runSolution(problemId, {
        code: codeRef.current,
        mode,
        customInput: mode === "custom" ? customInput : undefined,
      });
      setSaveState("saved");
      setRunResult(result);
    } catch (err) {
      setRunError(
        err instanceof Error ? err.message : "Failed to execute solution."
      );
    } finally {
      setRunning(false);
    }
  }

  const passedCount =
    runResult?.results.filter((r) => r.verdict === "AC").length ?? 0;

  return (
    <aside className="editor-pane">
      <div className="editor-toolbar">
        <div className="editor-file-info">
          <span className="file-badge">solution.cpp</span>
          <span className="lang-pill">C++20</span>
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
            onClick={() =>
              void handleRun(activeTab === "samples" && sampleCount > 0 ? "samples" : "custom")
            }
            disabled={running || saveState === "loading"}
          >
            {running
              ? "Running..."
              : activeTab === "samples" && sampleCount > 0
                ? "Run Samples"
                : "Run Custom"}
          </button>
        </div>
      </div>

      {saveError && <div className="inline-error">{saveError}</div>}

      <div className="monaco-wrapper">
        <Editor
          height="100%"
          defaultLanguage="cpp"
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

          {runResult?.status === "OK" &&
            activeTab === "samples" &&
            runResult.results.length > 0 && (
              <span className="runner-summary">
                {passedCount}/{runResult.results.length} passed
              </span>
            )}
        </div>

        <div className="runner-body">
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
                  ? "Click Run Samples to compile with g++ (-std=c++20) and test all imported examples locally."
                  : "No imported examples yet. Switch to Custom Input or import the problem from Companion."
                : "Enter stdin above and click Run Custom to execute locally."}
            </p>
          )}

          {runResult?.status === "COMPILER_NOT_FOUND" && (
            <div className="compile-error-box">
              <strong>Compiler not found:</strong> {runResult.compileError}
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
        </div>
      </div>
    </aside>
  );
}
