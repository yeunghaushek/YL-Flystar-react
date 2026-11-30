import { assignChainLayers } from "@/lib/auspiciousChain";

const STAR_W = 60;
const STAR_H = 36;
const PALACE_RX = 48;
const PALACE_RY = 18;
const STAR_PALACE_GAP = 16;
const SIDE_W = 76;
const SIDE_H = 26;
const SIDE_GAP = 8;
const LINK_LEN = 10;
const SELF_LINK_LEN = Math.round(LINK_LEN * 1.5);
const ABOVE_OFFSET = 18;
const MERGE_ABOVE_OFFSET = 40;
const SIDE_SPREAD = 14;
const PADDING_X = 20;
const PADDING_TOP = 16;
const HEADER_H = 36;
const JI_SOURCE_GAP = 8;
const JI_CONNECTOR_GAP = 80;
const MERGE_APPROACH_GAP = 40;
const MERGE_STUB_GAP = 22;
const TERMINAL_JI_GAP = 32;
const STRUCTURE_COL_SCALE = 1.2;
const MERGE_COL_SCALE = 1.35;
const COL_WIDTH_SHRINK = 2 / 3; // 左右間距縮短 1/3
const NODE_BLOCK_H = STAR_H + STAR_PALACE_GAP + PALACE_RY * 2;
const COL_GAP = 16;

function isSelfLu(label) {
  return label === "自化祿";
}

function isSelfQuan(label) {
  return label === "自化權";
}

function centerStack(count, itemSize, gap) {
  if (count <= 0) return [];
  const total = count * itemSize + (count - 1) * gap;
  const start = -total / 2 + itemSize / 2;
  return Array.from({ length: count }, (_, i) => start + i * (itemSize + gap));
}

function splitSources(innerGreen, innerRed) {
  const greensAbove = [];
  const greensSelf = [];
  (innerGreen || []).forEach((label) => (isSelfLu(label) ? greensSelf : greensAbove).push(label));

  const redsAbove = [];
  const redsSelf = [];
  (innerRed || []).forEach((label) => (isSelfQuan(label) ? redsSelf : redsAbove).push(label));

  return { greensAbove, greensSelf, redsAbove, redsSelf };
}

function colWidthForNode(node) {
  const { greensAbove, greensSelf, redsAbove, redsSelf } = splitSources(node.innerGreen, node.innerRed);
  const aboveCount = Math.max(greensAbove.length, redsAbove.length, 1);
  const selfCount = greensSelf.length + redsSelf.length;
  const spread = SIDE_W + SIDE_SPREAD + LINK_LEN;
  return Math.max(STAR_W + spread * 2 + 12, STAR_W + (aboveCount - 1) * 10, selfCount > 0 ? STAR_W + spread * 2 + 20 : 0);
}

function layerRowHeight(indices, graph) {
  const palaceBottomOffset = STAR_H + STAR_PALACE_GAP + PALACE_RY;
  return palaceBottomOffset + JI_CONNECTOR_GAP;
}

function layoutNodeStep(node, idx, cx, starY, nodes, edges, graphIdx, options = {}) {
  const mergeTarget = Boolean(options.mergeTarget);
  const linkLen = LINK_LEN;
  const aboveOffset = mergeTarget ? MERGE_ABOVE_OFFSET : ABOVE_OFFSET;
  const starId = `star-${graphIdx}`;
  const palaceId = `palace-${graphIdx}`;

  nodes.push({
    id: starId,
    type: "star",
    x: cx - STAR_W / 2,
    y: starY,
    w: STAR_W,
    h: STAR_H,
    label: node.star,
    cx,
    cy: starY + STAR_H / 2,
  });

  const palaceY = starY + STAR_H + STAR_PALACE_GAP;
  nodes.push({
    id: palaceId,
    type: "palace",
    x: cx - PALACE_RX,
    y: palaceY - PALACE_RY,
    w: PALACE_RX * 2,
    h: PALACE_RY * 2,
    label: node.name,
    cx,
    cy: palaceY,
  });

  edges.push({
    id: `palace-star-${graphIdx}`,
    type: "palace-star",
    x1: cx,
    y1: palaceY - PALACE_RY,
    x2: cx,
    y2: starY + STAR_H,
  });

  const { greensAbove, greensSelf, redsAbove, redsSelf } = splitSources(node.innerGreen, node.innerRed);

  const targetY = starY + STAR_H / 2;
  const routeY = targetY;
  const greenOffsets = centerStack(greensAbove.length, SIDE_H, SIDE_GAP);
  greensAbove.forEach((label, i) => {
    const id = `green-${graphIdx}-${i}`;
    const anchorX = cx + STAR_W / 2;
    const x = anchorX + linkLen;
    const boxCx = x + SIDE_W / 2;
    const y = starY - aboveOffset - SIDE_H + greenOffsets[i] - SIDE_H / 2;
    nodes.push({ id, type: "green", x, y, w: SIDE_W, h: SIDE_H, label, self: false });
    edges.push({
      id: `e-${id}-${starId}`,
      type: "lu",
      self: false,
      x1: boxCx,
      y1: y + SIDE_H,
      x2: anchorX,
      y2: targetY,
      bendY: routeY,
    });
  });

  const redOffsets = centerStack(redsAbove.length, SIDE_H, SIDE_GAP);
  redsAbove.forEach((label, i) => {
    const id = `red-${graphIdx}-${i}`;
    const anchorX = cx - STAR_W / 2;
    const x = anchorX - linkLen - SIDE_W;
    const boxCx = x + SIDE_W / 2;
    const y = starY - aboveOffset - SIDE_H + redOffsets[i] - SIDE_H / 2;
    nodes.push({ id, type: "red", x, y, w: SIDE_W, h: SIDE_H, label, self: false });
    edges.push({
      id: `e-${id}-${starId}`,
      type: "quan",
      self: false,
      x1: boxCx,
      y1: y + SIDE_H,
      x2: anchorX,
      y2: targetY,
      bendY: routeY,
    });
  });

  greensSelf.forEach((label, i) => {
    const id = `green-self-${graphIdx}-${i}`;
    const edgeX = cx + PALACE_RX;
    const upY = palaceY - PALACE_RY - SELF_LINK_LEN;
    const x = edgeX + SELF_LINK_LEN + i * (SIDE_W + 8);
    const y = upY - SIDE_H / 2;
    const targetX = x + SIDE_W / 2;
    const targetYSelf = y + SIDE_H;
    nodes.push({ id, type: "green", x, y, w: SIDE_W, h: SIDE_H, label, self: true });
    edges.push({
      id: `e-${palaceId}-${id}`,
      type: "lu-self",
      self: true,
      x1: edgeX,
      y1: palaceY,
      x2: targetX,
      y2: targetYSelf,
      bendX: targetX,
    });
  });

  redsSelf.forEach((label, i) => {
    const id = `red-self-${graphIdx}-${i}`;
    const edgeX = cx - PALACE_RX;
    const upY = palaceY - PALACE_RY - SELF_LINK_LEN;
    const x = edgeX - SELF_LINK_LEN - SIDE_W - i * (SIDE_W + 8);
    const y = upY - SIDE_H / 2;
    const targetX = x + SIDE_W / 2;
    const targetYSelf = y + SIDE_H;
    nodes.push({ id, type: "red", x, y, w: SIDE_W, h: SIDE_H, label, self: true });
    edges.push({
      id: `e-${palaceId}-${id}`,
      type: "quan-self",
      self: true,
      x1: edgeX,
      y1: palaceY,
      x2: targetX,
      y2: targetYSelf,
      bendX: targetX,
    });
  });

  return {
    palaceY,
    palaceBottom: palaceY + PALACE_RY,
    cx,
    starY,
    starTop: starY,
    starBottom: starY + STAR_H,
    mergeTarget,
    labelBandTop: starY - aboveOffset - SIDE_H * Math.max(greensAbove.length, redsAbove.length, 1),
  };
}

function layoutTerminal(node, graphIdx, cx, palaceBottom, nodes, edges, options = {}) {
  const ob = node.outerBlue;
  if (!ob || !ob.name) return;
  const cycle = Boolean(options.cycle);

  if (ob.name === "自化忌" || ob.name === "自化忌出" || ob.name === "忌出") {
    const ty = palaceBottom + TERMINAL_JI_GAP;
    const terminalLabel = ob.name;
    const id = `terminal-${graphIdx}`;
    nodes.push({
      id,
      type: "blue",
      x: cx - SIDE_W / 2,
      y: ty,
      w: SIDE_W,
      h: SIDE_H,
      label: terminalLabel,
      self: true,
    });
    edges.push({
      id: `blue-${graphIdx}-terminal`,
      type: "ji",
      x1: cx,
      y1: palaceBottom,
      x2: cx,
      y2: ty,
      straight: true,
    });
    return;
  }

  if (ob.star) {
    const ty = palaceBottom + TERMINAL_JI_GAP;
    const tStarId = `terminal-star-${graphIdx}`;
    nodes.push({
      id: tStarId,
      type: "star",
      x: cx - STAR_W / 2,
      y: ty,
      w: STAR_W,
      h: STAR_H,
      label: ob.star,
      cx,
      cy: ty + STAR_H / 2,
      terminal: true,
      cycle,
    });
    edges.push({
      id: `blue-${graphIdx}-tstar`,
      type: "ji",
      x1: cx,
      y1: palaceBottom,
      x2: cx,
      y2: ty,
      straight: true,
      cycle,
    });

    if (ob.name.endsWith("宮") || ob.name === "命宮") {
      const py = ty + STAR_H + STAR_PALACE_GAP;
      nodes.push({
        id: `terminal-palace-${graphIdx}`,
        type: "palace",
        x: cx - PALACE_RX,
        y: py - PALACE_RY,
        w: PALACE_RX * 2,
        h: PALACE_RY * 2,
        label: ob.name,
        cx,
        cy: py,
        terminal: true,
        cycle,
      });
    }

    if (cycle) {
      nodes.push({
        id: `cycle-badge-${graphIdx}`,
        type: "cycle-badge",
        x: cx + STAR_W / 2 + 6,
        y: ty + STAR_H / 2 - 10,
        w: 36,
        h: 20,
        label: "循環",
        cx: cx + STAR_W / 2 + 24,
        cy: ty + STAR_H / 2,
      });
    }
  }
}

function isOuterBlueAlreadyInGraph(node, indices, graph) {
  const ob = node?.outerBlue;
  if (!ob?.name || !ob?.star) return false;
  if (ob.name === "自化忌" || ob.name === "自化忌出" || ob.name === "忌出") return false;
  return indices.some((i) => graph[i]?.name === ob.name && graph[i]?.star === ob.star);
}

function buildJiChannelY(indices, graph, posByIdx) {
  const channelByTarget = new Map();
  indices.forEach((idx) => {
    const tail = graph[idx]?.tail;
    if (typeof tail !== "number" || !indices.includes(tail)) return;
    const source = posByIdx.get(idx);
    if (!source) return;
    const bottom = source.palaceBottom;
    const prev = channelByTarget.get(tail);
    channelByTarget.set(tail, prev === undefined ? bottom : Math.max(prev, bottom));
  });
  channelByTarget.forEach((bottom, tail) => {
    const target = posByIdx.get(tail);
    // Keep the horizontal merge bar above chase-lu/quan labels on the target.
    const labelClearY =
      typeof target?.labelBandTop === "number" ? target.labelBandTop - 12 : bottom + JI_SOURCE_GAP;
    const preferred = bottom + (target?.mergeTarget ? JI_SOURCE_GAP + 18 : JI_SOURCE_GAP);
    channelByTarget.set(tail, Math.min(preferred, labelClearY));
  });
  return channelByTarget;
}

function addBlueEdge(edges, id, source, target, channelY, options = {}) {
  if (!source || !target) return;
  const x1 = source.cx;
  const y1 = source.palaceBottom;
  const x2 = target.cx;
  const y2 = target.starTop;
  const gap = y2 - y1;
  if (gap <= 0) return;

  const stub = target.mergeTarget ? MERGE_STUB_GAP : 4;
  const labelClearY =
    typeof target.labelBandTop === "number" ? target.labelBandTop - 10 : y2 - stub;
  const midY = y1 + gap / 2;
  const rawBend = typeof channelY === "number" ? channelY : midY;
  const bendY = Math.max(y1 + 4, Math.min(rawBend, labelClearY, y2 - stub));
  const layerGap = options.layerGap || 0;
  const sameCol = Math.abs(x1 - x2) < 3;

  // 同欄且跨層：強制側彎，避免直線穿過中間其他宮星
  if (sameCol && layerGap > 1) {
    const detourX = x1 + (options.detourSign || 1) * Math.max(colWidthHint(options), 96);
    edges.push({ id, type: "ji", x1, y1, x2, y2, bendY, bendX: detourX });
    return;
  }

  if (sameCol) {
    edges.push({ id, type: "ji", x1, y1, x2, y2, straight: true });
    return;
  }

  edges.push({ id, type: "ji", x1, y1, x2, y2, bendY });
}

function colWidthHint(options) {
  return typeof options.colWidth === "number" ? options.colWidth * 0.45 : 96;
}

function buildIncomingTails(indices, graph) {
  const map = new Map();
  indices.forEach((idx) => {
    const tail = graph[idx]?.tail;
    if (typeof tail === "number" && indices.includes(tail)) {
      if (!map.has(tail)) map.set(tail, []);
      map.get(tail).push(idx);
    }
  });
  return map;
}

function joinTargetLayer(rootIdx, graph, displayLayer) {
  const tail = graph[rootIdx]?.tail;
  if (typeof tail !== "number") return 0;
  return displayLayer.get(tail) ?? 0;
}

function joinLayerGap(rootIdx, graph, displayLayer) {
  const fromL = displayLayer.get(rootIdx) ?? 0;
  return joinTargetLayer(rootIdx, graph, displayLayer) - fromL;
}

/**
 * 依匯入深度由左至右：早接上主幹的在左，跨層晚匯入的在右。
 * 例：福德生年祿→廉貞、遷移／事業→天梁入命 應在最右側，
 * 避免長垂直線穿過中間其他結構的橫線。
 */
function orderRootsByJoinDepth(roots, graph, displayLayer) {
  if (roots.length <= 1) return roots;
  return [...roots].sort((a, b) => {
    const toA = joinTargetLayer(a, graph, displayLayer);
    const toB = joinTargetLayer(b, graph, displayLayer);
    if (toA !== toB) return toA - toB;
    const gapA = joinLayerGap(a, graph, displayLayer);
    const gapB = joinLayerGap(b, graph, displayLayer);
    if (gapA !== gapB) return gapA - gapB;
    return a - b;
  });
}

function placeColumnsFromRootOrder(indices, graph, orderedRoots, colWidth, incomingTails, displayLayer) {
  const cxByIdx = new Map();
  orderedRoots.forEach((rootIdx, col) => {
    cxByIdx.set(rootIdx, PADDING_X + col * colWidth + colWidth / 2);
  });

  const sorted = [...indices]
    .filter((idx) => !cxByIdx.has(idx))
    .sort((a, b) => (displayLayer.get(a) || 0) - (displayLayer.get(b) || 0));

  sorted.forEach((idx) => {
    const parents = incomingTails.get(idx) || [];
    const parentCxs = parents.map((p) => cxByIdx.get(p)).filter((v) => typeof v === "number");
    if (parentCxs.length === 0) {
      cxByIdx.set(idx, PADDING_X + colWidth / 2);
    } else if (parentCxs.length === 1) {
      cxByIdx.set(idx, parentCxs[0]);
    } else {
      // 匯合點：以「主幹父節點」（非跨層／側翼）為主，避免被側翼根拉回中線重疊
      const trunkParentCxs = parents
        .filter((p) => {
          const fromL = displayLayer.get(p) ?? 0;
          const toL = displayLayer.get(idx) ?? fromL + 1;
          return toL - fromL <= 1;
        })
        .map((p) => cxByIdx.get(p))
        .filter((v) => typeof v === "number");
      const use = trunkParentCxs.length > 0 ? trunkParentCxs : parentCxs;
      cxByIdx.set(idx, use.reduce((s, v) => s + v, 0) / use.length);
    }
  });

  return cxByIdx;
}

/** 兩條邊 (a→aTail) (b→bTail) 的水平座標是否交叉 */
function edgesCrossAtX(aX, aTailX, bX, bTailX) {
  if (aX === bX || aTailX === bTailX) return false;
  return (aX - bX) * (aTailX - bTailX) < 0;
}

function countRootEdgeCrossings(orderedRoots, graph, cxByIdx) {
  let crosses = 0;
  for (let i = 0; i < orderedRoots.length; i++) {
    const a = orderedRoots[i];
    const aTail = graph[a]?.tail;
    if (typeof aTail !== "number" || !cxByIdx.has(a) || !cxByIdx.has(aTail)) continue;
    for (let j = i + 1; j < orderedRoots.length; j++) {
      const b = orderedRoots[j];
      const bTail = graph[b]?.tail;
      if (typeof bTail !== "number" || !cxByIdx.has(b) || !cxByIdx.has(bTail)) continue;
      if (edgesCrossAtX(cxByIdx.get(a), cxByIdx.get(aTail), cxByIdx.get(b), cxByIdx.get(bTail))) {
        crosses += 1;
      }
    }
  }
  return crosses;
}

/**
 * 依子節點重心重排根節點，並用兩兩交換消掉轉忌線交叉
 *（例：太陰→武曲 與 天機→太陽 左右對調）。
 */
function orderRootsMinimizeCrossings(indices, graph, roots, colWidth, incomingTails, displayLayer) {
  let orderedRoots = orderRootsByJoinDepth(roots, graph, displayLayer);
  if (orderedRoots.length <= 1) return orderedRoots;

  for (let iter = 0; iter < 8; iter++) {
    const cxByIdx = placeColumnsFromRootOrder(
      indices,
      graph,
      orderedRoots,
      colWidth,
      incomingTails,
      displayLayer
    );

    const scored = orderedRoots.map((rootIdx) => {
      const tail = graph[rootIdx]?.tail;
      const key =
        typeof tail === "number" && cxByIdx.has(tail)
          ? cxByIdx.get(tail)
          : cxByIdx.get(rootIdx) ?? 0;
      return { rootIdx, key };
    });
    scored.sort((a, b) => a.key - b.key || a.rootIdx - b.rootIdx);
    const byBary = scored.map((s) => s.rootIdx);

    // 兩兩交換：若交換後交叉變少則採用
    let best = byBary;
    let bestCx = placeColumnsFromRootOrder(indices, graph, best, colWidth, incomingTails, displayLayer);
    let bestCross = countRootEdgeCrossings(best, graph, bestCx);

    let improved = true;
    while (improved) {
      improved = false;
      for (let i = 0; i < best.length; i++) {
        for (let j = i + 1; j < best.length; j++) {
          const trial = best.slice();
          const tmp = trial[i];
          trial[i] = trial[j];
          trial[j] = tmp;
          const trialCx = placeColumnsFromRootOrder(
            indices,
            graph,
            trial,
            colWidth,
            incomingTails,
            displayLayer
          );
          const trialCross = countRootEdgeCrossings(trial, graph, trialCx);
          if (trialCross < bestCross) {
            best = trial;
            bestCx = trialCx;
            bestCross = trialCross;
            improved = true;
          }
        }
      }
    }

    // 匯入越深越靠右（避免長垂直線被中間橫線交差；例：福德生年祿）
    best = orderRootsByJoinDepth(best, graph, displayLayer);

    if (best.every((id, i) => id === orderedRoots[i])) break;
    orderedRoots = best;
  }

  return orderRootsByJoinDepth(orderedRoots, graph, displayLayer);
}

function computeLayoutBounds(nodes, edges = [], padding = 18) {
  if (!nodes.length) {
    return { viewBox: "0 0 200 80", width: 200, height: 80 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach((n) => {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.w);
    maxY = Math.max(maxY, n.y + n.h);
  });

  edges.forEach((e) => {
    if (typeof e.x1 === "number") {
      minX = Math.min(minX, e.x1, e.x2 ?? e.x1);
      maxX = Math.max(maxX, e.x1, e.x2 ?? e.x1);
      minY = Math.min(minY, e.y1, e.y2 ?? e.y1);
      maxY = Math.max(maxY, e.y1, e.y2 ?? e.y1);
    }
    if (typeof e.bendX === "number") {
      minX = Math.min(minX, e.bendX);
      maxX = Math.max(maxX, e.bendX);
    }
    if (typeof e.dropY === "number") {
      maxY = Math.max(maxY, e.dropY);
    }
  });

  const width = maxX - minX + padding * 2;
  const height = maxY - minY + padding * 2;

  return {
    viewBox: `${minX - padding} ${minY - padding} ${width} ${height}`,
    width,
    height,
  };
}

function findRoots(indices, graph) {
  const incoming = new Set();
  indices.forEach((idx) => {
    const t = graph[idx]?.tail;
    if (typeof t === "number" && indices.includes(t)) incoming.add(t);
  });
  return indices.filter((idx) => !incoming.has(idx)).sort((a, b) => a - b);
}

function buildRowYMap(sortedLayers, graph, incomingTails) {
  const yForLayer = new Map();
  let yCursor = PADDING_TOP + HEADER_H;
  sortedLayers.forEach(([layer, arr]) => {
    const hasMerge = arr.some((idx) => (incomingTails?.get(idx) || []).length >= 2);
    if (hasMerge) yCursor += MERGE_APPROACH_GAP;
    yForLayer.set(layer, yCursor);
    yCursor += layerRowHeight(arr, graph);
  });
  return yForLayer;
}

/**
 * Layout one connected component from buildAuspiciousGraph.
 * Ji lines point to star top; merge targets are centered between incoming columns.
 */
export function layoutGraphComponent(component) {
  const { indices, graph, chainLuCount, chainQuanCount, leader } = component;
  if (!indices?.length || !graph) {
    return { width: 200, height: 80, nodes: [], edges: [], header: null };
  }

  const displayLayer = assignChainLayers(indices, graph);
  const incomingTails = buildIncomingTails(indices, graph);

  const layerMap = new Map();
  indices.forEach((idx) => {
    const layer = displayLayer.get(idx) || 0;
    if (!layerMap.has(layer)) layerMap.set(layer, []);
    layerMap.get(layer).push(idx);
  });
  const sortedLayers = Array.from(layerMap.entries()).sort((a, b) => a[0] - b[0]);
  const yForLayer = buildRowYMap(sortedLayers, graph, incomingTails);

  const hasAnyMerge = [...incomingTails.values()].some((parents) => parents.length >= 2);
  const colScale = hasAnyMerge ? MERGE_COL_SCALE : STRUCTURE_COL_SCALE;
  const colWidth =
    (Math.max(200, ...indices.map((idx) => colWidthForNode(graph[idx]))) + COL_GAP) *
    colScale *
    COL_WIDTH_SHRINK;
  const roots = findRoots(indices, graph);
  const orderedRoots = orderRootsMinimizeCrossings(
    indices,
    graph,
    roots,
    colWidth,
    incomingTails,
    displayLayer
  );
  const cxByIdx = placeColumnsFromRootOrder(
    indices,
    graph,
    orderedRoots,
    colWidth,
    incomingTails,
    displayLayer
  );

  const nodes = [];
  const edges = [];
  const posByIdx = new Map();

  indices.forEach((idx) => {
    const layer = displayLayer.get(idx) || 0;
    const starY = yForLayer.get(layer) ?? PADDING_TOP + HEADER_H;
    const cx = cxByIdx.get(idx) ?? PADDING_X + colWidth / 2;
    const mergeTarget = (incomingTails.get(idx) || []).length >= 2;
    const placed = layoutNodeStep(graph[idx], idx, cx, starY, nodes, edges, idx, { mergeTarget });
    posByIdx.set(idx, placed);
  });

  const jiChannelByTarget = buildJiChannelY(indices, graph, posByIdx);

  const rootSet = new Set(roots);
  const rootColIndex = new Map(orderedRoots.map((r, i) => [r, i]));

  indices.forEach((idx) => {
    const tail = graph[idx]?.tail;
    const source = posByIdx.get(idx);
    if (!source) return;
    const cycleHint = isOuterBlueAlreadyInGraph(graph[idx], indices, graph);
    if (typeof tail === "number" && indices.includes(tail)) {
      const target = posByIdx.get(tail);
      const canDrawDown =
        target && typeof target.starTop === "number" && target.starTop > source.palaceBottom;
      if (canDrawDown) {
        const bendY = jiChannelByTarget.get(tail);
        const fromL = displayLayer.get(idx) ?? 0;
        const toL = displayLayer.get(tail) ?? fromL + 1;
        const col = rootSet.has(idx) ? rootColIndex.get(idx) ?? 0 : 0;
        const detourSign = col < (orderedRoots.length - 1) / 2 ? -1 : 1;
        addBlueEdge(edges, `blue-${idx}-${tail}`, source, target, bendY, {
          layerGap: toL - fromL,
          detourSign,
          colWidth,
        });
      } else {
        // Cycle: target already above — show terminal copy with cycle signal.
        layoutTerminal(graph[idx], idx, source.cx, source.palaceBottom, nodes, edges, {
          cycle: true,
        });
      }
    } else {
      layoutTerminal(graph[idx], idx, source.cx, source.palaceBottom, nodes, edges, {
        cycle: cycleHint,
      });
    }
  });

  const structures = component.structures?.length
    ? component.structures
    : [
        {
          leader,
          chainLuCount,
          chainQuanCount,
        },
      ];

  const header = {
    structures: structures.map((s) => ({
      leader: s.leader?.label || (s.leader ? `${s.leader.palace}・${s.leader.star}` : ""),
      counts: `${s.chainLuCount ?? 0}祿${(s.chainQuanCount ?? 0) > 0 ? ` ${s.chainQuanCount}權` : ""}`.trim(),
    })),
    // backward-compatible primary fields
    leader: leader?.label || (leader ? `${leader.palace}・${leader.star}` : ""),
    counts: `${chainLuCount}祿${chainQuanCount > 0 ? ` ${chainQuanCount}權` : ""}`.trim(),
  };

  const bounds = computeLayoutBounds(nodes, edges);

  return { ...bounds, nodes, edges, header };
}
