import { CHART_PALACE_FS, HUA_COLORS, INK, chartStarSize } from "./constants";

export function huaColor(label) {
  return HUA_COLORS[label] || INK.blue;
}

export const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const itemKey = (item) => [item.type, item.label, item.displayLabel || "", item.dir || ""].join("|");

export function isCircleType(type) {
  return type === "change" || type === "change-blue" || type === "chain-palace" || type === "chain-palace-red" || type === "chain-palace-green" || type === "chain-palace-pick";
}

export function isRotatable(type) {
  return type.startsWith("free-arrow-") || type.startsWith("self-change-") || type === "change-arrow" || type === "dayun-oval";
}

export function isBranchPalace(node) {
  return node?.type === "chain-palace-red" || node?.type === "chain-palace-green";
}

export function branchColor(node) {
  if (node?.type === "chain-palace-red") return "red";
  if (node?.type === "chain-palace-green") return "green";
  return null;
}

export function nodeDefaults(item, x = 0, y = 0) {
  const type = item.type || "note";
  const label = item.label;
  let w = 76;
  let h = 44;
  if (type === "chart-palace") {
    const n = Math.max(1, [...(label || "")].length);
    // 略寬於字級，避免 pre-wrap 把「命宮」拆成直排
    w = Math.max(CHART_PALACE_FS * 2, Math.ceil(n * CHART_PALACE_FS * 1.15));
    h = CHART_PALACE_FS + 8;
  }
  if (type === "chart-star") {
    const s = chartStarSize(label);
    w = s.w;
    h = s.h;
  }
  if (type === "chart-text" || type === "chart-mark") { w = Math.max(38, label.length * 22); h = 30; }
  if (type === "change" || type === "change-blue") { w = 26; h = 26; }
  if (type === "change-arrow") { w = 39; h = 39; }
  if (type === "dayun-oval") { w = 68; h = 33; }
  if (type === "chain-palace" || type === "chain-palace-red" || type === "chain-palace-green" || type === "chain-palace-pick") { w = 36; h = 36; }
  if (type === "chain-star") { w = 22; h = 24; }
  if (type === "chain-label") { w = Math.max(48, label.length * 24); h = 32; }
  if (type === "chain-step") { w = 28; h = 28; }
  if (type === "chain-result") { w = Math.max(70, label.length * 26); h = 34; }
  if (type === "self-change-red" || type === "self-change-green") { w = 44; h = 44; }
  if (type.startsWith("free-arrow-")) {
    if (type.endsWith("-right") || type.endsWith("-both")) { w = 55; h = 24; }
    if (type.endsWith("-down")) { w = 24; h = 47; }
    if (type.endsWith("-elbow")) { w = 51; h = 34; }
    if (type.endsWith("-wave")) { w = 72; h = 40; }
    if (type.endsWith("-loop")) { w = 100; h = 200; }
  }
  if (type === "separator") { w = 260; h = 18; }
  if (type.startsWith("highlight-")) { w = 220; h = 32; }
  if (type === "note") { w = 180; h = 80; }
  if (type === "textbox") { w = 160; h = 30; }
  if (label && label.length > 6 && type !== "textbox") w = Math.max(w, 110);
  const node = { id: uid("node"), type, label, x, y, w, h };
  if (item.dir) node.dir = item.dir;
  if (item.rot) node.rot = item.rot;
  return node;
}

export function clampNode(node, canvasW, canvasH) {
  node.x = Math.max(0, Math.min(canvasW - node.w, node.x));
  node.y = Math.max(0, Math.min(canvasH - node.h, node.y));
}

export function attachedArrowFor(palace, active, canvasW, canvasH) {
  if (active === "auspicious") {
    const down = nodeDefaults({ type: "free-arrow-black-down", label: "↓" });
    down.x = palace.x + palace.w / 2 - down.w / 2;
    down.y = palace.y + palace.h + 2;
    down.attachedTo = palace.id;
    clampNode(down, canvasW, canvasH);
    return down;
  }
  const arrow = nodeDefaults({ type: "free-arrow-black-right", label: "→" });
  arrow.x = palace.x + palace.w + 2;
  arrow.y = palace.y + palace.h / 2 - arrow.h / 2;
  arrow.attachedTo = palace.id;
  clampNode(arrow, canvasW, canvasH);
  return arrow;
}

export function nearestStar(branch, ws) {
  const blacks = ws.nodes.filter((node) => node.type === "chain-star");
  if (!blacks.length) return null;
  const bx = branch.x + branch.w / 2;
  const by = branch.y + branch.h / 2;
  return blacks.reduce((nearest, node) => {
    const dx = node.x + node.w / 2 - bx;
    const dy = node.y + node.h / 2 - by;
    const distance = dx * dx + dy * dy;
    return !nearest || distance < nearest.distance ? { node, distance } : nearest;
  }, null).node;
}

export function syncAutoBranchEdges(ws) {
  const branchIds = new Set(ws.nodes.filter(isBranchPalace).map((node) => node.id));
  ws.edges = ws.edges.filter((edge) => !edge.autoBranch || branchIds.has(edge.from));
  ws.nodes.filter(isBranchPalace).forEach((branch) => {
    const existing = ws.edges.find((edge) => edge.autoBranch && edge.from === branch.id);
    if (existing && !branch.autoEdgeOff && ws.nodes.some((n) => n.id === existing.to)) {
      existing.kind = branchColor(branch);
      return;
    }
    const target = branch.autoEdgeOff ? null : nearestStar(branch, ws);
    if (!target) {
      if (existing) ws.edges = ws.edges.filter((edge) => edge.id !== existing.id);
      return;
    }
    const kind = branchColor(branch);
    if (existing) {
      if (!ws.nodes.some((n) => n.id === existing.to)) existing.to = target.id;
      existing.kind = kind;
      existing.style = "straight";
    } else {
      ws.edges.push({ id: uid("edge"), from: branch.id, to: target.id, kind, style: "straight", autoBranch: true });
    }
  });
}

export function edgeKindForNodes(fromNode, toNode, fallback) {
  return branchColor(fromNode) || branchColor(toNode) || fallback || "black";
}

export function arrowHead(x1, y1, x2, y2, color, size = 8) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (ang, len) => `${(x2 + Math.cos(ang) * len).toFixed(1)},${(y2 + Math.sin(ang) * len).toFixed(1)}`;
  return `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${p(a + Math.PI - 0.45, size)} ${p(a + Math.PI + 0.45, size)}" fill="${color}"/>`;
}

export function shortenTo(x1, y1, x2, y2, by) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  return [x2 - ((x2 - x1) / len) * by, y2 - ((y2 - y1) / len) * by];
}

export function loopTopLen(node) {
  const max = node.w - 10;
  return Math.max(14, Math.min(max, node.topLen ?? Math.round(node.w * 0.55)));
}

export function loopTipX(node) {
  return node.w - 2 - loopTopLen(node);
}

export function arrowSvg(node) {
  const { w, h, type } = node;
  const color = type.includes("-red-") ? INK.red : INK.black;
  const isRed = type.includes("-red-");
  const sw = isRed ? 3.2 : 2;
  const hs = isRed ? 11 : 8;
  const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw}"/>`;
  let body = "";
  if (type.endsWith("-right")) {
    const [ex] = shortenTo(3, h / 2, w - 2, h / 2, 6);
    body = line(3, h / 2, ex, h / 2) + arrowHead(3, h / 2, w - 2, h / 2, color, hs);
  } else if (type.endsWith("-both")) {
    const [ex] = shortenTo(2, h / 2, w - 2, h / 2, 6);
    body = line(8, h / 2, ex, h / 2) + arrowHead(3, h / 2, w - 2, h / 2, color, hs) + arrowHead(w - 2, h / 2, 2, h / 2, color, hs);
  } else if (type.endsWith("-down")) {
    const [, ey] = shortenTo(w / 2, 3, w / 2, h - 2, 6);
    body = line(w / 2, 3, w / 2, ey) + arrowHead(w / 2, 3, w / 2, h - 2, color, hs);
  } else if (type.endsWith("-loop")) {
    const left = 8;
    const right = w - 2;
    const top = 6;
    const bottom = h - 2;
    const tick = Math.min(20, h * 0.2);
    const tipX = loopTipX(node);
    body = `<polyline points="${left},${bottom - tick} ${left},${bottom} ${right},${bottom} ${right},${top} ${tipX + 5},${top}" fill="none" stroke="${color}" stroke-width="${isRed ? 3 : 1.6}"/>`
      + arrowHead(tipX + 12, top, tipX, top, color, hs);
  } else if (type.endsWith("-wave")) {
    const x0 = 2;
    const y0 = h - 3;
    const tipX = w - 2;
    const tipY = 4;
    const ex = tipX - hs * 0.85;
    const L = ex - x0;
    body = `<path d="M ${x0} ${y0} C ${(x0 + L * 0.6).toFixed(1)} ${y0} ${(ex - L * 0.6).toFixed(1)} ${tipY} ${ex.toFixed(1)} ${tipY}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`
      + arrowHead(ex - 2, tipY, tipX, tipY, color, hs);
  } else if (type.endsWith("-elbow")) {
    body = `<polyline points="6,4 6,${h - 6} ${w - 8},${h - 6}" fill="none" stroke="${color}" stroke-width="${sw}"/>` + arrowHead(6, h - 6, w - 2, h - 6, color, hs);
  }
  const fx = node.flipX ? -1 : 1;
  const fy = node.flipY ? -1 : 1;
  const flip = (fx < 0 || fy < 0) ? ` transform="translate(${fx < 0 ? w : 0} ${fy < 0 ? h : 0}) scale(${fx} ${fy})"` : "";
  return `<svg class="node-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g${flip}>${body}</g></svg>`;
}

export function changeArrowSvg(node, color = INK.blue) {
  const { w, h } = node;
  const pad = 3;
  const lab = 16;
  const pts = {
    ne: [pad, h - pad, w - lab, lab],
    nw: [w - pad, h - pad, lab, lab],
    se: [pad, pad, w - lab, h - lab],
    sw: [w - pad, pad, lab, h - lab],
  }[node.dir || "ne"];
  const [x1, y1, x2, y2] = pts;
  const [ex, ey] = shortenTo(x1, y1, x2, y2, 6);
  return `<svg class="node-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="2"/>${arrowHead(x1, y1, x2, y2, color)}</svg>`;
}

export function nodeLabelText(node) {
  if (node.type.startsWith("free-arrow-") || node.type === "separator" || node.type.startsWith("highlight-")) return "";
  if (node.type === "chart-star") return [...node.label].join("\n");
  return node.label;
}

export function nodeLabelDir(node) {
  if (node.type.startsWith("self-change-")) return node.type.endsWith("red") ? "nw" : "ne";
  if (node.type === "change-arrow") return node.dir || "ne";
  return null;
}

export function nodeInnerSvg(node) {
  if (node.type.startsWith("free-arrow-")) return arrowSvg(node);
  if (node.type.startsWith("self-change-")) {
    const scDir = node.type.endsWith("red") ? "nw" : "ne";
    return changeArrowSvg({ ...node, dir: scDir }, node.type.endsWith("green") ? INK.green : INK.red);
  }
  if (node.type === "change-arrow") return changeArrowSvg(node, huaColor(node.label));
  return "";
}

export function anchorPoint(node, angle) {
  const step = Math.PI / 4;
  const snapped = Math.round(angle / step) * step;
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  const dx = Math.cos(snapped);
  const dy = Math.sin(snapped);
  if (isCircleType(node.type)) {
    const r = node.w / 2 + 1;
    return { x: cx + dx * r, y: cy + dy * r };
  }
  const pad = node.type === "chain-star" ? 0 : 2;
  const hw = node.w / 2 + pad;
  const hh = node.h / 2 + pad;
  const sx = Math.abs(dx) < 1e-6 ? 0 : Math.sign(dx);
  const sy = Math.abs(dy) < 1e-6 ? 0 : Math.sign(dy);
  return { x: cx + sx * hw, y: cy + sy * hh };
}

export function edgePath(edge, nodes) {
  const a = nodes.find((node) => node.id === edge.from);
  const b = nodes.find((node) => node.id === edge.to);
  if (!a || !b) return "";
  const x1 = a.x + a.w / 2;
  const y1 = a.y + a.h / 2;
  const x2 = b.x + b.w / 2;
  const y2 = b.y + b.h / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const sx = horizontal ? x1 + Math.sign(dx || 1) * a.w / 2 : x1;
  const sy = horizontal ? y1 : y1 + Math.sign(dy || 1) * a.h / 2;
  const tx = horizontal ? x2 - Math.sign(dx || 1) * b.w / 2 : x2;
  const ty = horizontal ? y2 : y2 - Math.sign(dy || 1) * b.h / 2;
  if ((edge.style || "straight") === "orthogonal") {
    if (horizontal) {
      const midX = (sx + tx) / 2;
      return `M ${sx} ${sy} H ${midX} V ${ty} H ${tx}`;
    }
    const midY = (sy + ty) / 2;
    return `M ${sx} ${sy} V ${midY} H ${tx} V ${ty}`;
  }
  const pa = anchorPoint(a, Math.atan2(y2 - y1, x2 - x1));
  const pb = anchorPoint(b, Math.atan2(y1 - y2, x1 - x2));
  return `M ${pa.x.toFixed(1)} ${pa.y.toFixed(1)} L ${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`;
}

export function strokePath(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]} l 0.1 0`;
  return points.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
}

export function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function trackPointer(move, end) {
  const up = (e) => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", up);
    document.removeEventListener("pointercancel", up);
    end(e);
  };
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", up);
  document.addEventListener("pointercancel", up);
}
