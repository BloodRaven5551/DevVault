export type LintSeverity = "error" | "warn" | "info";

export interface LintFinding {
  id: string;
  severity: LintSeverity;
  line: number;
  title: string;
  suggestion: string;
}

export interface LintReport {
  language: string;
  estimatedComplexity: string;
  maxLoopDepth: number;
  hasSorting: boolean;
  lineCount: number;
  findings: LintFinding[];
}

function stripLineComments(line: string, isPython: boolean): string {
  if (isPython) {
    const hashIdx = line.indexOf("#");
    return hashIdx >= 0 ? line.slice(0, hashIdx) : line;
  }
  const slashIdx = line.indexOf("//");
  return slashIdx >= 0 ? line.slice(0, slashIdx) : line;
}

function estimateComplexity(
  maxDepth: number,
  hasSorting: boolean
): string {
  if (maxDepth >= 3) return `O(n^${maxDepth})`;
  if (maxDepth === 2) return "O(n²)";
  if (maxDepth === 1) return hasSorting ? "O(n log n)" : "O(n)";
  return hasSorting ? "O(n log n)" : "O(1)";
}

function analyzeCppFamily(lines: string[], isCpp: boolean): LintReport {
  const findings: LintFinding[] = [];
  const fullClean = lines.map((l) => stripLineComments(l, false)).join("\n");

  let usesCin = false;
  let hasFastIo = false;
  let hasLongLong = /\blong\s+long\b|\bint64_t\b|#define\s+int\s+long\s+long/.test(
    fullClean
  );
  let hasSorting = /\bsort\s*\(|\bstable_sort\s*\(/.test(fullClean);

  let braceDepth = 0;
  let maxLoopDepth = 0;
  const loopBraceStack: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = stripLineComments(lines[i], false);
    if (!raw.trim()) continue;

    if (/\bcin\s*>>/.test(raw)) usesCin = true;
    if (/sync_with_stdio\s*\(\s*false\s*\)/.test(raw)) hasFastIo = true;

    const isLoopLine = /\b(for|while)\s*\(/.test(raw);
    if (isLoopLine) {
      loopBraceStack.push(braceDepth);
      if (loopBraceStack.length > maxLoopDepth) {
        maxLoopDepth = loopBraceStack.length;
      }
    }

    if (isCpp && /\bendl\b/.test(raw)) {
      findings.push({
        id: `endl-${lineNum}`,
        severity: loopBraceStack.length > 0 ? "warn" : "info",
        line: lineNum,
        title: "Use '\\n' instead of std::endl",
        suggestion:
          "std::endl flushes stdout every time and can cause TLE in heavy output loops.",
      });
    }

    if (isCpp && /\bunordered_(map|set)\b/.test(raw)) {
      findings.push({
        id: `umap-${lineNum}`,
        severity: "warn",
        line: lineNum,
        title: "unordered_map/set is hackable on Codeforces",
        suggestion:
          "Add a custom splitmix64 hash or use std::map / std::set to avoid O(n²) hash collisions.",
      });
    }

    if (/\bpow\s*\(/.test(raw)) {
      findings.push({
        id: `pow-${lineNum}`,
        severity: "info",
        line: lineNum,
        title: "Floating-point pow() precision risk",
        suggestion:
          "For integer powers (e.g. squares or binary exponentiation), multiply directly instead of using std::pow().",
      });
    }

    const arrMatch = raw.match(/\b(int|long\s+long|double)\s+\w+\s*\[\s*(\d{6,})\s*\]/);
    if (arrMatch && braceDepth > 0) {
      findings.push({
        id: `stack-${lineNum}`,
        severity: "error",
        line: lineNum,
        title: "Large local array may overflow stack",
        suggestion:
          "Move arrays of size ≥ 10⁶ to global/static scope or use std::vector on the heap.",
      });
    }

    if (
      !hasLongLong &&
      /\bint\b/.test(raw) &&
      /\*/.test(raw) &&
      !/\bint\s*\*/.test(raw) &&
      !/\/\*/.test(raw)
    ) {
      findings.push({
        id: `overflow-${lineNum}`,
        severity: "info",
        line: lineNum,
        title: "Possible 32-bit int overflow in multiplication",
        suggestion:
          "If values can exceed ~4.6×10⁴, cast operands to long long (e.g. 1LL * a * b).",
      });
    }

    // Track braces to estimate loop nesting depth
    for (const ch of raw) {
      if (ch === "{") braceDepth += 1;
      else if (ch === "}") {
        braceDepth = Math.max(0, braceDepth - 1);
        while (
          loopBraceStack.length > 0 &&
          loopBraceStack[loopBraceStack.length - 1] >= braceDepth
        ) {
          loopBraceStack.pop();
        }
      }
    }
  }

  if (isCpp && usesCin && !hasFastIo) {
    findings.push({
      id: "fast-io",
      severity: "warn",
      line: 1,
      title: "Fast I/O not enabled",
      suggestion:
        "Add `ios::sync_with_stdio(false); cin.tie(nullptr);` at the start of main() for faster cin/cout.",
    });
  }

  if (maxLoopDepth >= 3) {
    findings.push({
      id: "loop-depth",
      severity: "warn",
      line: 1,
      title: `Deep loop nesting (depth ${maxLoopDepth})`,
      suggestion:
        "Verify constraints allow O(n³+) time; consider hashing, prefix sums, two pointers, or DP.",
    });
  }

  return {
    language: isCpp ? "cpp" : "c",
    estimatedComplexity: estimateComplexity(maxLoopDepth, hasSorting),
    maxLoopDepth,
    hasSorting,
    lineCount: lines.length,
    findings,
  };
}

function analyzePython(lines: string[]): LintReport {
  const findings: LintFinding[] = [];
  const fullClean = lines.map((l) => stripLineComments(l, true)).join("\n");
  const hasSorting = /\.sort\s*\(|\bsorted\s*\(/.test(fullClean);
  const hasFastInput = /sys\.stdin/.test(fullClean);
  const hasRecLimit = /setrecursionlimit/.test(fullClean);

  const indentStack: number[] = [];
  let maxLoopDepth = 0;
  let usesInputInLoop = false;

  const funcNames = new Set<string>();
  for (const line of lines) {
    const fnMatch = stripLineComments(line, true).match(/^\s*def\s+(\w+)\s*\(/);
    if (fnMatch) funcNames.add(fnMatch[1]);
  }

  let currentFunc: string | null = null;
  let hasRecursion = false;

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = stripLineComments(lines[i], true);
    if (!raw.trim()) continue;

    const indent = raw.match(/^\s*/)?.[0].length ?? 0;
    while (
      indentStack.length > 0 &&
      indentStack[indentStack.length - 1] >= indent
    ) {
      indentStack.pop();
    }

    const fnMatch = raw.match(/^\s*def\s+(\w+)\s*\(/);
    if (fnMatch) {
      currentFunc = fnMatch[1];
    } else if (currentFunc && new RegExp(`\\b${currentFunc}\\s*\\(`).test(raw)) {
      hasRecursion = true;
    }

    if (/^\s*(for|while)\b/.test(raw)) {
      indentStack.push(indent);
      if (indentStack.length > maxLoopDepth) {
        maxLoopDepth = indentStack.length;
      }
    }

    if (indentStack.length > 0 && /\binput\s*\(/.test(raw) && !hasFastInput) {
      usesInputInLoop = true;
      findings.push({
        id: `py-input-${lineNum}`,
        severity: "warn",
        line: lineNum,
        title: "Slow input() inside loop",
        suggestion:
          "Use `sys.stdin.read().split()` or `sys.stdin.readline` to avoid TLE on large inputs.",
      });
    }

    if (indentStack.length > 0 && /\.pop\s*\(\s*0\s*\)/.test(raw)) {
      findings.push({
        id: `py-pop0-${lineNum}`,
        severity: "warn",
        line: lineNum,
        title: "list.pop(0) is O(n) inside loop",
        suggestion: "Switch to `collections.deque` and use `popleft()` for O(1).",
      });
    }
  }

  if (hasRecursion && !hasRecLimit) {
    findings.push({
      id: "py-rec-limit",
      severity: "warn",
      line: 1,
      title: "Recursion without sys.setrecursionlimit()",
      suggestion:
        "Python defaults to 1000 recursion depth. Call `sys.setrecursionlimit(200000)` or use an iterative stack for deep trees/DFS.",
    });
  }

  if (!usesInputInLoop && /\binput\s*\(/.test(fullClean) && !hasFastInput) {
    findings.push({
      id: "py-fastio",
      severity: "info",
      line: 1,
      title: "Standard input() used",
      suggestion:
        "For large CP test files (n ≥ 10⁵), `sys.stdin.buffer.read()` is significantly faster.",
    });
  }

  return {
    language: "python",
    estimatedComplexity: estimateComplexity(maxLoopDepth, hasSorting),
    maxLoopDepth,
    hasSorting,
    lineCount: lines.length,
    findings,
  };
}

function analyzeGeneric(lines: string[], language: string): LintReport {
  const fullClean = lines.map((l) => stripLineComments(l, false)).join("\n");
  const hasSorting = /\.sort\s*\(|Arrays\.sort|Collections\.sort|sort\./.test(
    fullClean
  );
  let braceDepth = 0;
  let maxLoopDepth = 0;
  const loopStack: number[] = [];

  for (const line of lines) {
    const raw = stripLineComments(line, false);
    if (/\b(for|while)\b/.test(raw)) {
      loopStack.push(braceDepth);
      if (loopStack.length > maxLoopDepth) maxLoopDepth = loopStack.length;
    }
    for (const ch of raw) {
      if (ch === "{") braceDepth += 1;
      else if (ch === "}") {
        braceDepth = Math.max(0, braceDepth - 1);
        while (loopStack.length > 0 && loopStack[loopStack.length - 1] >= braceDepth) {
          loopStack.pop();
        }
      }
    }
  }

  const findings: LintFinding[] = [];
  if (maxLoopDepth >= 3) {
    findings.push({
      id: "generic-depth",
      severity: "warn",
      line: 1,
      title: `Deep loop nesting (depth ${maxLoopDepth})`,
      suggestion:
        "Verify constraints allow O(n³+) time; consider optimizing inner loops.",
    });
  }

  return {
    language,
    estimatedComplexity: estimateComplexity(maxLoopDepth, hasSorting),
    maxLoopDepth,
    hasSorting,
    lineCount: lines.length,
    findings,
  };
}

export class CodeLintService {
  analyze(code: string, language = "cpp"): LintReport {
    const lines = code.replace(/\r\n/g, "\n").split("\n");
    const lang = language.toLowerCase();

    if (lang === "cpp" || lang === "c") {
      return analyzeCppFamily(lines, lang === "cpp");
    }

    if (lang === "python" || lang === "pypy3") {
      return analyzePython(lines);
    }

    return analyzeGeneric(lines, lang);
  }
}
