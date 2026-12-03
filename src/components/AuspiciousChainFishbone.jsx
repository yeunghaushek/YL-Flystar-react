import { useEffect, useMemo, useRef, useState } from "react";
import { layoutGraphComponent } from "@/lib/auspiciousChainFishboneLayout";
import styles from "@/styles/AuspiciousChainSidebar.module.scss";

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;
const ZOOM_INTENSITY = 0.0018;

function clampScale(scale) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

function SideNode({ node }) {
  const cls =
    node.type === "green" ? styles.greenNode : node.type === "red" ? styles.redNode : styles.blueNode;
  return (
    <g>
      <rect
        x={node.x}
        y={node.y}
        width={node.w}
        height={node.h}
        rx={6}
        className={`${cls} ${node.self ? styles.selfNode : ""}`}
      />
      <text x={node.x + node.w / 2} y={node.y + node.h / 2 + 4} className={styles.sideLabel}>
        {node.label}
      </text>
    </g>
  );
}

function CycleBadge({ node }) {
  return (
    <g>
      <rect
        x={node.x}
        y={node.y}
        width={node.w}
        height={node.h}
        rx={10}
        className={styles.cycleBadge}
      />
      <text x={node.cx} y={node.cy + 4} className={styles.cycleBadgeLabel}>
        {node.label}
      </text>
    </g>
  );
}

function StarNode({ node }) {
  return (
    <g>
      <rect
        x={node.x}
        y={node.y}
        width={node.w}
        height={node.h}
        rx={8}
        className={`${styles.starNode} ${node.cycle ? styles.cycleNode : ""}`}
      />
      <text x={node.cx} y={node.y + node.h / 2 + 4} className={styles.starLabel}>
        {node.label}
      </text>
    </g>
  );
}

function PalaceNode({ node }) {
  return (
    <g>
      <ellipse
        cx={node.cx}
        cy={node.cy}
        rx={node.w / 2}
        ry={node.h / 2}
        className={`${styles.palaceNode} ${node.cycle ? styles.cycleNode : ""}`}
      />
      <text x={node.cx} y={node.cy + 4} className={styles.palaceLabel}>
        {node.label}
      </text>
    </g>
  );
}

function Edge({ edge }) {
  const cls =
    edge.type === "lu" || edge.type === "lu-self"
      ? styles.edgeLu
      : edge.type === "quan" || edge.type === "quan-self"
      ? styles.edgeQuan
      : edge.type === "palace-star"
      ? styles.edgePalaceStar
      : edge.cycle
      ? styles.edgeJiCycle
      : styles.edgeJi;

  const isLuQuan =
    edge.type === "lu" ||
    edge.type === "quan" ||
    edge.type === "lu-self" ||
    edge.type === "quan-self";

  if (typeof edge.bendX === "number" && isLuQuan) {
    const path = `M ${edge.x1} ${edge.y1} L ${edge.bendX} ${edge.y1} L ${edge.bendX} ${edge.y2}`;
    return (
      <path
        d={path}
        className={cls}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    );
  }

  if (typeof edge.bendY === "number" && isLuQuan) {
    const path = edge.intoStar
      ? `M ${edge.x1} ${edge.y1} L ${edge.x1} ${edge.bendY} L ${edge.x2} ${edge.bendY} L ${edge.x2} ${edge.y2}`
      : `M ${edge.x1} ${edge.y1} L ${edge.x1} ${edge.bendY} L ${edge.x2} ${edge.bendY}`;
    return (
      <path
        d={path}
        className={cls}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    );
  }

  if (edge.type === "palace-star") {
    return <line x1={edge.x1} y1={edge.y1} x2={edge.x2} y2={edge.y2} className={cls} />;
  }

  if (edge.type === "ji") {
    if (typeof edge.bendY === "number" && !edge.straight) {
      const path =
        typeof edge.bendX === "number"
          ? `M ${edge.x1} ${edge.y1} L ${edge.bendX} ${edge.y1} L ${edge.bendX} ${edge.bendY} L ${edge.x2} ${edge.bendY} L ${edge.x2} ${edge.y2}`
          : `M ${edge.x1} ${edge.y1} L ${edge.x1} ${edge.bendY} L ${edge.x2} ${edge.bendY} L ${edge.x2} ${edge.y2}`;
      return (
        <path
          d={path}
          className={cls}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      );
    }
    return (
      <line
        x1={edge.x1}
        y1={edge.y1}
        x2={edge.x2}
        y2={edge.y2}
        className={cls}
        strokeLinecap="round"
        strokeDasharray={edge.cycle ? "5 4" : undefined}
      />
    );
  }

  return <line x1={edge.x1} y1={edge.y1} x2={edge.x2} y2={edge.y2} className={cls} />;
}

export default function AuspiciousChainFishbone({ component, compact = false, fit = "contain" }) {
  const layout = useMemo(() => layoutGraphComponent(component), [component]);
  const viewportRef = useRef(null);
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const dragRef = useRef(null);
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [panning, setPanning] = useState(false);

  const applyTransform = (next) => {
    transformRef.current = next;
    setTransform(next);
  };

  const beginPinch = (el) => {
    const pts = [...pointersRef.current.values()];
    if (pts.length < 2 || !el) return;
    const [a, b] = pts;
    const rect = el.getBoundingClientRect();
    const mx = (a.x + b.x) / 2 - rect.left;
    const my = (a.y + b.y) / 2 - rect.top;
    const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const { x, y, scale } = transformRef.current;
    pinchRef.current = {
      dist0: dist,
      scale0: scale,
      cx: (mx - x) / scale,
      cy: (my - y) / scale,
    };
    dragRef.current = null;
    setPanning(false);
  };

  const updatePinch = (el) => {
    const pinch = pinchRef.current;
    const pts = [...pointersRef.current.values()];
    if (!pinch || pts.length < 2 || !el) return;
    const [a, b] = pts;
    const rect = el.getBoundingClientRect();
    const mx = (a.x + b.x) / 2 - rect.left;
    const my = (a.y + b.y) / 2 - rect.top;
    const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nextScale = clampScale(pinch.scale0 * (dist / pinch.dist0));
    applyTransform({
      x: mx - pinch.cx * nextScale,
      y: my - pinch.cy * nextScale,
      scale: nextScale,
    });
  };

  // 換結構或尺寸變化時：左右置中、上下置頂，並依寬度 fit
  useEffect(() => {
    if (!layout?.width) return;
    const el = viewportRef.current;
    if (!el) return;

    const fitCenteredTop = () => {
      const padX = 8;
      const padTop = 8;
      const vw = el.clientWidth;
      const scale = clampScale(vw > padX * 2 ? Math.min(1, (vw - padX * 2) / layout.width) : 1);
      const contentW = layout.width * scale;
      const x = (vw - contentW) / 2;
      applyTransform({ x, y: padTop, scale });
    };

    fitCenteredTop();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fitCenteredTop) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [component?.id, layout?.width, layout?.height]);

  // 滾輪縮放（需 non-passive 才能 preventDefault）
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;

    const onWheel = (event) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      const { x, y, scale } = transformRef.current;
      const nextScale = clampScale(scale * Math.exp(-event.deltaY * ZOOM_INTENSITY));
      if (nextScale === scale) return;
      applyTransform({
        x: mx - ((mx - x) / scale) * nextScale,
        y: my - ((my - y) / scale) * nextScale,
        scale: nextScale,
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [layout?.width]);

  if (!layout || !component?.indices?.length) return null;

  const palaceStarEdges = layout.edges.filter((e) => e.type === "palace-star");
  const luQuanEdges = layout.edges.filter(
    (e) => e.type === "lu" || e.type === "quan" || e.type === "lu-self" || e.type === "quan-self"
  );
  const jiEdges = layout.edges.filter((e) => e.type === "ji");
  const tallViewport = fit === "scroll";

  const onPointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    const el = event.currentTarget;
    try {
      el.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size >= 2) {
      beginPinch(el);
      return;
    }
    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
    };
    setPanning(true);
  };

  const onPointerMove = (event) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size >= 2) {
      event.preventDefault();
      if (!pinchRef.current) beginPinch(event.currentTarget);
      updatePinch(event.currentTarget);
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    const { x, y, scale } = transformRef.current;
    applyTransform({ x: x + dx, y: y + dy, scale });
  };

  const endPan = (event) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      dragRef.current = null;
      setPanning(false);
    }
    // 剩一指：改為平移
    if (pointersRef.current.size === 1 && !dragRef.current) {
      const [id, pt] = pointersRef.current.entries().next().value;
      dragRef.current = { pointerId: id, lastX: pt.x, lastY: pt.y };
      setPanning(true);
    }
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  };

  return (
    <div className={compact ? styles.fishboneCardCompact : styles.fishboneCard}>
      <div
        ref={viewportRef}
        className={`${styles.fishboneViewport} ${
          tallViewport ? styles.fishboneViewportTall : styles.fishboneViewportShort
        } ${panning ? styles.fishboneViewportPanning : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        role="presentation"
      >
        <div
          className={styles.fishbonePanLayer}
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          }}
        >
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={layout.viewBox}
            className={styles.fishboneSvg}
            role="img"
            aria-label={`吉化串連 ${layout.header.leader}`}
          >
            {palaceStarEdges.map((e) => (
              <Edge key={e.id} edge={e} />
            ))}
            {layout.nodes.map((n) => {
              if (n.type === "star") return <StarNode key={n.id} node={n} />;
              if (n.type === "palace") return <PalaceNode key={n.id} node={n} />;
              return null;
            })}
            {jiEdges.map((e) => (
              <Edge key={e.id} edge={e} />
            ))}
            {luQuanEdges.map((e) => (
              <Edge key={e.id} edge={e} />
            ))}
            {layout.nodes.map((n) => {
              if (n.type === "green" || n.type === "red" || n.type === "blue") {
                return <SideNode key={n.id} node={n} />;
              }
              if (n.type === "cycle-badge") {
                return <CycleBadge key={n.id} node={n} />;
              }
              return null;
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
