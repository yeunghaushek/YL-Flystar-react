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
  if (type === "self-change-red" || type === "self-change-green") {
    // 原 44 盒對角線約 35.4px → 1.5 倍；相對水平 35°
    const dim = selfChangeBoxSize();
    w = dim.w;
    h = dim.h;
  }
  if (type === "self-change-ji") {
    const dim = selfChangeJiBoxSize();
    w = dim.w;
    h = dim.h;
  }
  if (type === "palace-repeat") {
    w = 72;
    h = 22;
  }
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

/** 化祿右上／化權左上：相對星曜中心的 45° 距離（線長 = 兩圓心距）與多顆平排間距 */
export const HUA_R = 100;
const HUA_GAP = 40;
const COS45 = Math.SQRT1_2;

/** 只有星曜左上（權）／右上（祿）才算指向該星；比星低則否 */
export function isPointInHuaZone(star, x, y, type) {
  if (!star) return false;
  const scx = star.x + star.w / 2;
  const scy = star.y + star.h / 2;
  if (y >= scy) return false; // 同高或更低 → 不指向
  if (type === "chain-palace-green") return x >= scx; // 右上
  if (type === "chain-palace-red") return x <= scx; // 左上
  return false;
}

export function nearestChainStarAt(ws, x, y, type = null) {
  const stars = ws.nodes.filter((n) => {
    if (n.type !== "chain-star") return false;
    if (type && !isPointInHuaZone(n, x, y, type)) return false;
    return true;
  });
  if (!stars.length) return null;
  return stars.reduce((best, node) => {
    const dx = node.x + node.w / 2 - x;
    const dy = node.y + node.h / 2 - y;
    const distance = dx * dx + dy * dy;
    return !best || distance < best.distance ? { node, distance } : best;
  }, null).node;
}

/** 化祿＝右上 45°；化權＝左上 45°；同側多顆左右平排、以 45° 錨點置中 */
export function huaSlotRect(star, type, index, count) {
  const scx = star.x + star.w / 2;
  const scy = star.y + star.h / 2;
  const side = type === "chain-palace-green" ? 1 : -1;
  const baseX = scx + side * HUA_R * COS45;
  const baseY = scy - HUA_R * COS45;
  const total = Math.max(0, count - 1) * HUA_GAP;
  const cx = baseX - total / 2 + index * HUA_GAP;
  const w = 36;
  const h = 36;
  return { x: cx - w / 2, y: baseY - h / 2, w, h };
}

/** 化祿／化權預設槽位的橫向範圍（出界則不再 stick） */
export function huaDefaultXRange(star, type, count = 1) {
  const n = Math.max(1, count);
  let x1 = Infinity;
  let x2 = -Infinity;
  for (let i = 0; i < n; i += 1) {
    const slot = huaSlotRect(star, type, i, n);
    x1 = Math.min(x1, slot.x);
    x2 = Math.max(x2, slot.x + slot.w);
  }
  const pad = HUA_GAP * 0.75;
  return { x1: x1 - pad, x2: x2 + pad };
}

export function isWithinHuaHorizontalRange(star, hua, count = 1) {
  if (!star || !hua) return false;
  const cx = hua.x + hua.w / 2;
  const { x1, x2 } = huaDefaultXRange(star, hua.type, count);
  return cx >= x1 && cx <= x2;
}

/** 黑圓宮結構的橫向範圍（自化／重複／下方星） */
export function palaceColumnXRange(palace, pad = 18) {
  return { x1: palace.x - pad, x2: palace.x + palace.w + pad };
}

export function isWithinPalaceHorizontalRange(palace, x) {
  if (!palace) return false;
  const { x1, x2 } = palaceColumnXRange(palace);
  return x >= x1 && x <= x2;
}

export function reflowHuaAroundStar(ws, starId, canvasW, canvasH) {
  const star = ws.nodes.find((n) => n.id === starId && n.type === "chain-star");
  if (!star) return;
  ["chain-palace-green", "chain-palace-red"].forEach((type) => {
    const list = ws.nodes.filter((n) => n.type === type && n.hostStar === starId);
    list.forEach((node, index) => {
      const slot = huaSlotRect(star, type, index, list.length);
      node.x = slot.x;
      node.y = slot.y;
      if (canvasW != null && canvasH != null) clampNode(node, canvasW, canvasH);
    });
  });
}

/** 尚未掛星、且落在新星左上／右上的化祿／化權 → 掛上並對齊 */
export function claimHuaAroundStar(ws, star, canvasW, canvasH) {
  if (!star) return;
  ["chain-palace-green", "chain-palace-red"].forEach((type) => {
    ws.nodes.forEach((n) => {
      if (n.type !== type) return;
      if (n.hostStar && ws.nodes.some((s) => s.id === n.hostStar && s.type === "chain-star")) return;
      const cx = n.x + n.w / 2;
      const cy = n.y + n.h / 2;
      if (!isPointInHuaZone(star, cx, cy, type)) return;
      n.hostStar = star.id;
    });
  });
  reflowHuaAroundStar(ws, star.id, canvasW, canvasH);
}

/** 預覽：未掛星且落在新星左上／右上的化祿／化權（原件，供 draft 箭頭） */
export function listClaimableHua(ws, star) {
  if (!star) return [];
  const out = [];
  ["chain-palace-green", "chain-palace-red"].forEach((type) => {
    ws.nodes.forEach((n) => {
      if (n.type !== type) return;
      if (n.hostStar && ws.nodes.some((s) => s.id === n.hostStar && s.type === "chain-star")) return;
      if (!isPointInHuaZone(star, n.x + n.w / 2, n.y + n.h / 2, type)) return;
      out.push(n);
    });
  });
  return out;
}

/** 黑圓宮正下方的下一顆星曜（須在宮位橫向範圍內；不含自身 stamp 上方那顆） */
export function nextStarBelow(palace, ws) {
  if (!ws?.nodes?.length) return null;
  const px = palace.x + palace.w / 2;
  const py = palace.y + palace.h;
  const exclude = palace.stampWith;
  const candidates = ws.nodes.filter((n) => {
    if (n.type !== "chain-star" || n.id === exclude) return false;
    if (n.y + n.h / 2 <= py + 4) return false;
    return isWithinPalaceHorizontalRange(palace, n.x + n.w / 2);
  });
  if (!candidates.length) return null;
  return candidates.reduce((best, node) => {
    const cx = node.x + node.w / 2;
    const cy = node.y + node.h / 2;
    const score = (cy - py) + Math.abs(cx - px) * 2.5;
    return !best || score < best.score ? { node, score } : best;
  }, null).node;
}

/** 黑直線固定長度（節點盒高；SVG 箭尖在 h-2） */
export const DOWN_ARROW_LEN = 50;
/** 箭尖與下一星頂之間的空隙（勿對星心算，否則會被字形蓋住） */
export const DOWN_ARROW_GAP = 0;

/**
 * 黑圓宮 → 下一星：線頭貼宮底、長度固定；可選強行定位下一星（中軸＋距離）。
 * snapStar=false 用於 ghost 預覽，避免移動真節點。
 */
export function layoutDownArrow(arrow, palace, ws, canvasW, canvasH, { snapStar = true } = {}) {
  const next = nextStarBelow(palace, ws);
  arrow.w = 24;
  arrow.h = DOWN_ARROW_LEN;
  // 線頭（無箭咀端）固定接宮位底正中（SVG 線自 y=3 起，上移 3 貼齊）
  arrow.x = palace.x + palace.w / 2 - arrow.w / 2;
  arrow.y = palace.y + palace.h - 3;
  // 視覺箭尖在 box 底緣附近（與 arrowSvg down 的 h-2 一致）
  const tipY = arrow.y + arrow.h - 2;
  if (next) {
    const pcx = palace.x + palace.w / 2;
    if (snapStar) {
      // 強行定位：中軸對準；星頂在箭尖下方留空（箭仍指向該星正中方向）
      next.x = pcx - next.w / 2;
      next.y = tipY + DOWN_ARROW_GAP;
      if (canvasW != null && canvasH != null) clampNode(next, canvasW, canvasH);
      // 星下方黑圓維持「星在上、圓在下」並對齊中軸
      const linked = next.stampWith
        ? ws.nodes.find((n) => n.id === next.stampWith && n.type === "chain-palace")
        : null;
      if (linked) {
        linked.x = next.x + (next.w - linked.w) / 2;
        linked.y = next.y + next.h + 2;
        if (canvasW != null && canvasH != null) clampNode(linked, canvasW, canvasH);
      }
    }
    arrow.targetStar = next.id;
  } else {
    delete arrow.targetStar;
  }
}

export function attachedArrowFor(palace, active, canvasW, canvasH, ws, opts) {
  if (active === "auspicious") {
    const down = nodeDefaults({ type: "free-arrow-black-down", label: "↓" });
    down.attachedTo = palace.id;
    layoutDownArrow(down, palace, ws, canvasW, canvasH, opts);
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

/**
 * 同步黑圓宮向下箭：
 * - 下方有星才建立／更新箭
 * - 下方沒星則移除箭（落星＋宮時不預設帶箭）
 */
export function syncAttachedDownArrows(ws, active, canvasW, canvasH) {
  if (active !== "auspicious") return;
  const snappedStars = new Set();
  const snappedPalaces = new Set();
  const palaces = ws.nodes
    .filter((n) => n.type === "chain-palace")
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x);
  palaces.forEach((palace) => {
    let arrow = ws.nodes.find(
      (n) => n.attachedTo === palace.id && n.type === "free-arrow-black-down",
    );
    const next = nextStarBelow(palace, ws);
    if (!next) {
      if (arrow) ws.nodes = ws.nodes.filter((n) => n.id !== arrow.id);
      return;
    }
    if (!arrow) {
      arrow = nodeDefaults({ type: "free-arrow-black-down", label: "↓" });
      arrow.attachedTo = palace.id;
      ws.nodes.push(arrow);
    }
    layoutDownArrow(arrow, palace, ws, canvasW, canvasH, { snapStar: true });
    clampNode(arrow, canvasW, canvasH);
    if (arrow.targetStar) {
      snappedStars.add(arrow.targetStar);
      const star = ws.nodes.find((n) => n.id === arrow.targetStar);
      if (star?.stampWith) snappedPalaces.add(star.stampWith);
    }
  });
  snappedStars.forEach((starId) => reflowHuaAroundStar(ws, starId, canvasW, canvasH));
  snappedPalaces.forEach((pid) => reflowSelfAroundPalace(ws, pid, canvasW, canvasH));
}

export function nearestStar(branch, ws) {
  if (branch?.hostStar) {
    const host = ws.nodes.find((n) => n.id === branch.hostStar && n.type === "chain-star");
    if (host) return host;
  }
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
    const target = branch.autoEdgeOff ? null : nearestStar(branch, ws);
    if (!target) {
      if (existing) ws.edges = ws.edges.filter((edge) => edge.id !== existing.id);
      return;
    }
    const kind = branchColor(branch);
    if (existing) {
      existing.to = target.id;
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

/** 自化箭：原對角約 35.4px × 1.5；相對水平線 35° */
export const SELF_ARROW_LEN = Math.round(Math.hypot(25, 25) * 1.5); // 53
export const SELF_ARROW_DEG = 35;
const SELF_ARROW_PAD = 4;
const SELF_ARROW_LAB = 16;

export function selfChangeBoxSize() {
  const ang = (SELF_ARROW_DEG * Math.PI) / 180;
  const w = Math.ceil(SELF_ARROW_PAD + Math.cos(ang) * SELF_ARROW_LEN + SELF_ARROW_LAB);
  const h = Math.ceil(SELF_ARROW_PAD + Math.sin(ang) * SELF_ARROW_LEN + SELF_ARROW_LAB);
  return { w, h };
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

/** 自化祿／權：從盒內側（靠宮）沿 35° 水平角向外指 */
export function selfChangeSvg(node, color) {
  const { w, h } = node;
  const pad = SELF_ARROW_PAD;
  const ang = (SELF_ARROW_DEG * Math.PI) / 180;
  const len = SELF_ARROW_LEN;
  const isGreen = node.type?.endsWith("green");
  let x1;
  let y1;
  let x2;
  let y2;
  if (isGreen) {
    // 祿：右上外指
    x1 = pad;
    y1 = h - pad;
    x2 = x1 + Math.cos(ang) * len;
    y2 = y1 - Math.sin(ang) * len;
  } else {
    // 權：左上外指
    x1 = w - pad;
    y1 = h - pad;
    x2 = x1 - Math.cos(ang) * len;
    y2 = y1 - Math.sin(ang) * len;
  }
  const [ex, ey] = shortenTo(x1, y1, x2, y2, 6);
  return `<svg class="node-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="2"/>${arrowHead(x1, y1, x2, y2, color)}</svg>`;
}

/** 自化忌：橫斜 S，一頭貼宮底，以向下為主、略向外 */
export function selfChangeJiBoxSize() {
  return { w: 72, h: 52 };
}

export function selfChangeJiSvg(node, color = INK.blue) {
  const { w, h } = node;
  const hs = 7;
  // 一頭貼頂（連宮底）；平均向下的 S（左右對稱振幅）
  const x0 = w / 2;
  const y0 = 3;
  const tipY = h - 14;
  const amp = 11;
  const midY = (y0 + tipY) / 2;
  const tipX = x0;
  const ey = tipY - hs * 0.55;
  // 末端控制點與終點同 x，切線垂直，箭頭正向下
  const d = [
    `M ${x0.toFixed(1)} ${y0}`,
    `C ${(x0 + amp).toFixed(1)} ${(y0 + (midY - y0) * 0.35).toFixed(1)}, ${(x0 + amp).toFixed(1)} ${(midY - (midY - y0) * 0.15).toFixed(1)}, ${x0.toFixed(1)} ${midY.toFixed(1)}`,
    `C ${(x0 - amp).toFixed(1)} ${(midY + (tipY - midY) * 0.2).toFixed(1)}, ${x0.toFixed(1)} ${(ey - 8).toFixed(1)}, ${x0.toFixed(1)} ${ey.toFixed(1)}`,
  ].join(" ");
  const body = `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
    + arrowHead(tipX, tipY - 10, tipX, tipY, color, hs)
    + `<text x="${w / 2}" y="${h - 1}" text-anchor="middle" fill="${color}" font-size="11" font-weight="700" font-family="system-ui,sans-serif">自化忌出</text>`;
  const fx = node.flipX ? -1 : 1;
  const fy = node.flipY ? -1 : 1;
  const flip = (fx < 0 || fy < 0) ? ` transform="translate(${fx < 0 ? w : 0} ${fy < 0 ? h : 0}) scale(${fx} ${fy})"` : "";
  return `<svg class="node-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible"><g${flip}>${body}</g></svg>`;
}

/** 掛在中間黑宮的標記（自化／重複） */
export function isPalaceAttachedMark(type) {
  return !!type && (type.startsWith("self-change-") || type === "palace-repeat");
}

/** 自化掛位：祿／權在外緣 35°；忌／重複貼中間宮最底 */
export function selfChangeSlotRect(palace, type) {
  const pcx = palace.x + palace.w / 2;
  const pcy = palace.y + palace.h / 2;
  if (type === "palace-repeat") {
    const w = 72;
    const h = 22;
    return {
      x: pcx - w / 2,
      y: palace.y + palace.h + 1,
      w,
      h,
    };
  }
  if (type === "self-change-ji" || type.endsWith("-ji")) {
    const { w, h } = selfChangeJiBoxSize();
    const attachY = 3;
    // 一頭連宮位最底中心，主軸向下
    return {
      x: pcx - w / 2,
      y: palace.y + palace.h - attachY,
      w,
      h,
    };
  }
  const { w, h } = selfChangeBoxSize();
  const pad = SELF_ARROW_PAD;
  const ang = (SELF_ARROW_DEG * Math.PI) / 180;
  const side = type.endsWith("green") ? 1 : -1;
  const ux = side * Math.cos(ang);
  const uy = -Math.sin(ang);
  const r = Math.max(palace.w, palace.h) / 2;
  // 箭尾貼宮位外緣
  const x1 = pcx + ux * r;
  const y1 = pcy + uy * r;
  if (type.endsWith("green")) {
    return { x: x1 - pad, y: y1 - (h - pad), w, h };
  }
  return { x: x1 - (w - pad), y: y1 - (h - pad), w, h };
}

/** 自化祿／權：只掛中間黑色宮位（chain-palace） */
export function nearestPalaceForSelf(ws, x, y, _type) {
  const palaces = ws.nodes.filter((n) => n.type === "chain-palace");
  if (!palaces.length) return null;
  return palaces.reduce((best, node) => {
    const dx = node.x + node.w / 2 - x;
    const dy = node.y + node.h / 2 - y;
    const distance = dx * dx + dy * dy;
    return !best || distance < best.distance ? { node, distance } : best;
  }, null)?.node || null;
}

export function hasBoundHostStar(node, ws) {
  return !!(node?.hostStar && ws.nodes.some((s) => s.id === node.hostStar && s.type === "chain-star"));
}

export function hasBoundHostPalace(node, ws) {
  return !!(node?.hostPalace && ws.nodes.some((p) => p.id === node.hostPalace && p.type === "chain-palace"));
}

export function reflowSelfAroundPalace(ws, palaceId, canvasW, canvasH) {
  const palace = ws.nodes.find((n) => n.id === palaceId);
  if (!palace) return;
  ws.nodes.forEach((n) => {
    if (!isPalaceAttachedMark(n.type) || n.hostPalace !== palaceId) return;
    const slot = selfChangeSlotRect(palace, n.type);
    n.x = slot.x;
    n.y = slot.y;
    n.w = slot.w;
    n.h = slot.h;
    if (canvasW != null && canvasH != null) clampNode(n, canvasW, canvasH);
  });
}

export function nodeLabelText(node) {
  if (node.type.startsWith("free-arrow-") || node.type === "separator" || node.type.startsWith("highlight-")) return "";
  if (node.type === "self-change-ji") return ""; // 字寫在 SVG 上
  if (node.type === "chart-star") return [...node.label].join("\n");
  return node.label;
}

export function nodeLabelDir(node) {
  if (node.type === "self-change-ji") return null;
  if (node.type.startsWith("self-change-")) return node.type.endsWith("red") ? "nw" : "ne";
  if (node.type === "change-arrow") return node.dir || "ne";
  return null;
}

export function nodeInnerSvg(node) {
  if (node.type.startsWith("free-arrow-")) return arrowSvg(node);
  if (node.type === "self-change-ji") return selfChangeJiSvg(node, INK.blue);
  if (node.type.startsWith("self-change-")) {
    return selfChangeSvg(node, node.type.endsWith("green") ? INK.green : INK.red);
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
