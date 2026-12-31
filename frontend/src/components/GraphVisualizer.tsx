import { useMemo, useRef, useState } from "react";

interface ParsedEdge {
  from: string;
  to: string;
  weight?: string;
}

interface NodePos {
  x: number;
  y: number;
}

const DEFAULT_SAMPLE = `1 2
1 3
2 4
2 5
3 6`;

const SVG_WIDTH = 520;
const SVG_HEIGHT = 240;

function parseEdges(
  text: string,
  skipHeader: boolean
): { nodes: string[]; edges: ParsedEdge[]; error?: string } {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const startIdx = skipHeader && lines.length > 0 ? 1 : 0;
  const nodeSet = new Set<string>();
  const edges: ParsedEdge[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const parts = lines[i].split(/\s+/);
    if (parts.length === 1) {
      nodeSet.add(parts[0]);
      continue;
    }
    if (parts.length < 2 || parts.length > 3) {
      return {
        nodes: [],
        edges: [],
        error: `Line ${i + 1}: expected "u v" or "u v w"`,
      };
    }
    const [from, to, weight] = parts;
    nodeSet.add(from);
    nodeSet.add(to);
    edges.push({ from, to, weight });
  }

  return { nodes: Array.from(nodeSet), edges };
}

function computeCircleLayout(nodes: string[]): Record<string, NodePos> {
  const positions: Record<string, NodePos> = {};
  const cx = SVG_WIDTH / 2;
  const cy = SVG_HEIGHT / 2;
  const rx = Math.max(40, SVG_WIDTH / 2 - 58);
  const ry = Math.max(40, SVG_HEIGHT / 2 - 42);

  if (nodes.length === 1) {
    positions[nodes[0]] = { x: cx, y: cy };
    return positions;
  }

  nodes.forEach((node, index) => {
    const angle = (2 * Math.PI * index) / nodes.length - Math.PI / 2;
    positions[node] = {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    };
  });

  return positions;
}

function computeTreeLayout(
  nodes: string[],
  edges: ParsedEdge[],
  directed: boolean
): Record<string, NodePos> {
  if (nodes.length === 0) return {};

  const adj = new Map<string, string[]>();
  for (const n of nodes) adj.set(n, []);
  for (const e of edges) {
    adj.get(e.from)?.push(e.to);
    if (!directed) adj.get(e.to)?.push(e.from);
  }

  const visited = new Set<string>();
  const layers: string[][] = [];

  for (const start of nodes) {
    if (visited.has(start)) continue;
    const queue: Array<{ id: string; depth: number }> = [
      { id: start, depth: 0 },
    ];
    visited.add(start);
    const baseDepth = layers.length;

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const layerIdx = baseDepth + curr.depth;
      if (!layers[layerIdx]) layers[layerIdx] = [];
      layers[layerIdx].push(curr.id);

      for (const next of adj.get(curr.id) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push({ id: next, depth: curr.depth + 1 });
        }
      }
    }
  }

  const positions: Record<string, NodePos> = {};
  const padX = 44;
  const padY = 34;
  const layerCount = Math.max(1, layers.length);

  layers.forEach((layer, depth) => {
    const y =
      layerCount === 1
        ? SVG_HEIGHT / 2
        : padY + (depth / (layerCount - 1)) * (SVG_HEIGHT - padY * 2);

    layer.forEach((nodeId, idx) => {
      const x =
        layer.length === 1
          ? SVG_WIDTH / 2
          : padX + (idx / (layer.length - 1)) * (SVG_WIDTH - padX * 2);
      positions[nodeId] = { x, y };
    });
  });

  return positions;
}

export function GraphVisualizer() {
  const [rawInput, setRawInput] = useState(DEFAULT_SAMPLE);
  const [directed, setDirected] = useState(false);
  const [layout, setLayout] = useState<"tree" | "circle">("tree");
  const [skipHeader, setSkipHeader] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, NodePos>>({});
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const parsed = useMemo(
    () => parseEdges(rawInput, skipHeader),
    [rawInput, skipHeader]
  );

  const autoPositions = useMemo(
    () =>
      layout === "tree"
        ? computeTreeLayout(parsed.nodes, parsed.edges, directed)
        : computeCircleLayout(parsed.nodes),
    [layout, parsed.nodes, parsed.edges, directed]
  );

  const positions = useMemo(() => {
    const merged: Record<string, NodePos> = { ...autoPositions };
    for (const [id, pos] of Object.entries(overrides)) {
      if (merged[id]) merged[id] = pos;
    }
    return merged;
  }, [autoPositions, overrides]);

  function handlePointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (!draggingNode || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * SVG_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * SVG_HEIGHT;
    setOverrides((prev) => ({
      ...prev,
      [draggingNode]: {
        x: Math.max(20, Math.min(SVG_WIDTH - 20, x)),
        y: Math.max(20, Math.min(SVG_HEIGHT - 20, y)),
      },
    }));
  }

  return (
    <div className="graph-panel">
      <div className="graph-controls">
        <div className="filter-group">
          <button
            type="button"
            className={`notes-mode-btn ${layout === "tree" ? "active" : ""}`}
            onClick={() => {
              setLayout("tree");
              setOverrides({});
            }}
          >
            Tree
          </button>
          <button
            type="button"
            className={`notes-mode-btn ${layout === "circle" ? "active" : ""}`}
            onClick={() => {
              setLayout("circle");
              setOverrides({});
            }}
          >
            Circle
          </button>
          <button
            type="button"
            className={`notes-mode-btn ${directed ? "active" : ""}`}
            onClick={() => setDirected((d) => !d)}
          >
            {directed ? "Directed" : "Undirected"}
          </button>
          <button
            type="button"
            className={`notes-mode-btn ${skipHeader ? "active" : ""}`}
            onClick={() => setSkipHeader((s) => !s)}
          >
            Skip 1st line
          </button>
        </div>
        <span className="muted-sm">
          {parsed.nodes.length} nodes · {parsed.edges.length} edges
        </span>
      </div>

      <div className="graph-grid">
        <textarea
          className="graph-textarea"
          value={rawInput}
          onChange={(e) => {
            setRawInput(e.target.value);
            setOverrides({});
          }}
          placeholder={"1 2\n2 3 5\n3 4"}
          spellCheck={false}
        />

        <div className="graph-canvas-wrap">
          {parsed.error ? (
            <p className="inline-error" style={{ margin: 0 }}>
              {parsed.error}
            </p>
          ) : parsed.nodes.length === 0 ? (
            <p className="runner-hint">Paste edge lines like `1 2` or `1 2 5`.</p>
          ) : (
            <svg
              ref={svgRef}
              className="graph-svg"
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setDraggingNode(null)}
              onPointerLeave={() => setDraggingNode(null)}
            >
              <defs>
                <marker
                  id="dv-arrow"
                  viewBox="0 0 10 10"
                  refX="23"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8" />
                </marker>
              </defs>

              {parsed.edges.map((edge, idx) => {
                const a = positions[edge.from];
                const b = positions[edge.to];
                if (!a || !b) return null;

                if (edge.from === edge.to) {
                  return (
                    <g key={idx}>
                      <circle
                        cx={a.x}
                        cy={a.y - 18}
                        r={14}
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth={2}
                      />
                      {edge.weight !== undefined && (
                        <text
                          x={a.x}
                          y={a.y - 36}
                          textAnchor="middle"
                          className="graph-weight"
                        >
                          {edge.weight}
                        </text>
                      )}
                    </g>
                  );
                }

                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;

                return (
                  <g key={idx}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#4f5b78"
                      strokeWidth={2}
                      markerEnd={directed ? "url(#dv-arrow)" : undefined}
                    />
                    {edge.weight !== undefined && (
                      <g>
                        <rect
                          x={mx - 12}
                          y={my - 9}
                          width={24}
                          height={16}
                          rx={4}
                          fill="#0f1117"
                          stroke="#343b4d"
                        />
                        <text
                          x={mx}
                          y={my + 3}
                          textAnchor="middle"
                          className="graph-weight"
                        >
                          {edge.weight}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {parsed.nodes.map((node) => {
                const pos = positions[node];
                if (!pos) return null;
                return (
                  <g
                    key={node}
                    className="graph-node"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDraggingNode(node);
                    }}
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={16}
                      fill="#171a23"
                      stroke="#818cf8"
                      strokeWidth={2}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 4}
                      textAnchor="middle"
                      className="graph-node-label"
                    >
                      {node}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
