import { useMemo, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { buildGraph, type GraphNode } from "../domain/graph.js";
import { hostOf } from "../domain/citations.js";
import { formatDate, STANCE_LABEL } from "../domain/format.js";
import { VERDICT_LABEL, type Evidence, type Investigation, type Verdict } from "../domain/schema.js";
import { EvidenceCard } from "./EvidenceCard";
import { Icon } from "./Icon";
import { STANCE_STYLE, VERDICT_STYLE } from "./verdict-ui";

type ClaimData = { text: string; verdict: Verdict; [k: string]: unknown };
type SubData = { text: string; verdict: Verdict; core: boolean; subclaimId: string; [k: string]: unknown };
type EvData = { evidence: Evidence; [k: string]: unknown };

const hidden = { width: 6, height: 6, background: "#32406a", border: 0 } as const;

function ClaimNode({ data, selected }: NodeProps<Node<ClaimData, "claim">>) {
  const v = VERDICT_STYLE[data.verdict];
  return (
    <div className={`h-full w-full overflow-hidden rounded-lg border bg-ink-800 p-4 ${selected ? "border-signal-400" : v.border}`}>
      <p className={`mb-2 flex items-center gap-1.5 text-xs font-semibold ${v.text}`}>
        <Icon name={v.icon} size={14} />
        Claim: {VERDICT_LABEL[data.verdict]}
      </p>
      <p className="line-clamp-5 font-display text-[0.98rem] leading-snug text-fog-50">{data.text}</p>
      <Handle type="source" position={Position.Right} style={hidden} />
    </div>
  );
}

function SubNode({ data, selected }: NodeProps<Node<SubData, "subclaim">>) {
  const v = VERDICT_STYLE[data.verdict];
  return (
    <div className={`h-full w-full overflow-hidden rounded-lg border border-l-4 bg-ink-850 p-3.5 ${selected ? "border-signal-400" : "border-ink-600"} ${v.rail}`}>
      <p className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold ${v.text}`}>
        <Icon name={v.icon} size={14} />
        {VERDICT_LABEL[data.verdict]}
      </p>
      <p className="line-clamp-3 text-[0.9rem] leading-snug text-fog-100">{data.text}</p>
      <p className="mt-1.5 text-xs text-fog-500">{data.core ? "Central part" : "Supporting detail"}</p>
      <Handle type="target" position={Position.Left} style={hidden} />
      <Handle type="source" position={Position.Right} style={hidden} />
    </div>
  );
}

function EvNode({ data, selected }: NodeProps<Node<EvData, "evidence">>) {
  const e = data.evidence;
  const st = STANCE_STYLE[e.stance];
  return (
    <div
      className={`h-full w-full overflow-hidden rounded-lg border border-l-4 bg-ink-850 p-3 ${selected ? "border-signal-400" : "border-ink-600"}`}
      style={{ borderLeftColor: st.hex }}
    >
      <p className={`mb-1 flex items-center gap-1.5 text-xs font-semibold ${st.text}`}>
        <Icon name={st.icon} size={13} />
        {STANCE_LABEL[e.stance]}
        {e.quoteStatus === "not_rechecked" && <span className="font-medium text-v-mixed">, not re-checked</span>}
      </p>
      <p className="line-clamp-2 text-[0.85rem] font-medium leading-snug text-fog-50">{e.sourceTitle}</p>
      <p className="mt-1 truncate text-xs text-fog-500">
        {hostOf(e.sourceUrl)} · {formatDate(e.date)}
      </p>
      <Handle type="target" position={Position.Left} style={hidden} />
    </div>
  );
}

const nodeTypes = { claim: ClaimNode, subclaim: SubNode, evidence: EvNode };

function toFlow(g: GraphNode, selectedId: string | null): Node {
  const common = { id: g.id, position: { x: g.x, y: g.y }, width: g.width, height: g.height, draggable: false, selected: selectedId === g.id };
  if (g.kind === "claim") return { ...common, type: "claim", data: { text: g.text, verdict: g.verdict } };
  if (g.kind === "subclaim") return { ...common, type: "subclaim", data: { text: g.text, verdict: g.verdict, core: g.core, subclaimId: g.subclaimId } };
  return { ...common, type: "evidence", data: { evidence: g.evidence } };
}

export default function EvidenceGraph({ inv }: { inv: Investigation }) {
  const graph = useMemo(() => buildGraph(inv), [inv]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const nodes = useMemo(() => graph.nodes.map((n) => toFlow(n, selectedId)), [graph, selectedId]);
  const edges = useMemo<Edge[]>(
    () =>
      graph.edges.map((e) => {
        const color = e.stance === "decompose" ? "#5d6b94" : STANCE_STYLE[e.stance].hex;
        const active = selectedId !== null && (e.source === selectedId || e.target === selectedId);
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: "smoothstep",
          animated: active,
          style: {
            stroke: color,
            strokeWidth: active ? 2.6 : 1.6,
            strokeDasharray: e.stance === "contradicts" ? "6 4" : e.stance === "neutral" ? "2 4" : undefined,
            opacity: selectedId === null || active ? 1 : 0.35,
          },
          markerEnd: { type: MarkerType.ArrowClosed, color, width: 14, height: 14 },
        };
      }),
    [graph, selectedId],
  );

  const selected = graph.nodes.find((n) => n.id === selectedId) ?? null;

  return (
    <div>
      <div
        className="h-[480px] overflow-hidden rounded-xl border border-ink-700 bg-ink-950/60 md:h-[620px]"
        role="group"
        aria-label="Evidence graph. Drag to pan, scroll or pinch to zoom, select a node to read it below."
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          colorMode="dark"
          fitView
          fitViewOptions={{ padding: 0.1 }}
          minZoom={0.15}
          maxZoom={1.6}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          onNodeClick={(_, n) => setSelectedId(n.id)}
          onPaneClick={() => setSelectedId(null)}
        >
          <Background gap={26} color="#222d4b" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-fog-300" aria-label="Legend">
        <li className="flex items-center gap-2"><span className="h-0.5 w-6 bg-v-supported" />Supports</li>
        <li className="flex items-center gap-2"><span className="h-0 w-6 border-t-2 border-dashed border-v-contradicted" />Contradicts</li>
        <li className="flex items-center gap-2"><span className="h-0 w-6 border-t-2 border-dotted border-fog-500" />Neutral</li>
        <li className="flex items-center gap-2"><span className="h-0.5 w-6 bg-[#5d6b94]" />Claim split into parts</li>
      </ul>

      <div className="mt-5 min-h-24" aria-live="polite">
        {selected === null && <p className="rounded-lg border border-dashed border-ink-600 p-4 text-sm text-fog-500">Select a node to read its evidence here. Source nodes show the quotation and the link.</p>}
        {selected?.kind === "evidence" && <EvidenceCard evidence={selected.evidence} selected />}
        {selected?.kind === "subclaim" && (
          <div className="rounded-lg border border-ink-700 bg-ink-850 p-4">
            <p className="font-display text-lg text-fog-50">{selected.text}</p>
            <p className="mt-2 text-sm text-fog-300">{inv.results.find((r) => r.subclaimId === selected.subclaimId)?.reason}</p>
          </div>
        )}
        {selected?.kind === "claim" && (
          <div className="rounded-lg border border-ink-700 bg-ink-850 p-4">
            <p className="font-display text-lg text-fog-50">{selected.text}</p>
            <p className="mt-2 text-sm text-fog-300">{inv.overall.rationale}</p>
          </div>
        )}
      </div>
    </div>
  );
}
