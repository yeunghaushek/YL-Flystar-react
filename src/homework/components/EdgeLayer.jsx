import { HIGHLIGHT_COLORS, INK } from "../constants";
import { edgePath, strokePath } from "../helpers";

export default function EdgeLayer({
  canvasW,
  canvasH,
  nodes,
  edges,
  strokes,
  selectedEdges,
  selectedStrokes,
  draft,
  onEdgePointerDown,
}) {
  return (
    <>
      <svg className="edge-layer" width={canvasW} height={canvasH} aria-hidden="true">
        <defs>
          {Object.entries({ black: INK.black, red: INK.red, green: INK.green, blue: "#2863b5" }).map(([kind, fill]) => (
            <marker key={kind} id={`arrow-${kind}`} markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto" markerUnits="strokeWidth">
              <path d="M0,0 L0,6 L8,3 z" fill={fill} />
            </marker>
          ))}
        </defs>
        <g>
          {edges.map((edge) => {
            const d = edgePath(edge, nodes);
            if (!d) return null;
            const kind = edge.kind || "black";
            const selected = selectedEdges.has(edge.id);
            return (
              <g key={edge.id}>
                {selected ? <path d={d} className="edge-selected" /> : null}
                <path d={d} className={`edge-path ${kind}`} markerEnd={`url(#arrow-${kind})`} />
                <path
                  d={d}
                  className="edge-hit"
                  onPointerDown={(event) => onEdgePointerDown?.(event, edge)}
                />
              </g>
            );
          })}
        </g>
        {(Array.isArray(draft) ? draft : draft?.d ? [draft] : []).map((d, i) => (
          <path
            key={`draft-${i}`}
            className="draft-edge"
            d={d?.d || ""}
            hidden={!d?.d}
            markerEnd={d?.kind ? `url(#arrow-${d.kind})` : undefined}
            style={d?.kind ? { stroke: INK[d.kind] } : undefined}
          />
        ))}
      </svg>
      <svg className="stroke-layer" width={canvasW} height={canvasH} aria-hidden="true">
        <g>
          {(strokes || []).map((stroke) => (
            <path
              key={stroke.id}
              d={strokePath(stroke.points)}
              className={`hl-stroke${selectedStrokes.has(stroke.id) ? " selected" : ""}`}
              stroke={HIGHLIGHT_COLORS[stroke.type] || HIGHLIGHT_COLORS["highlight-yellow"]}
              strokeWidth={stroke.width || 18}
            />
          ))}
        </g>
      </svg>
    </>
  );
}
