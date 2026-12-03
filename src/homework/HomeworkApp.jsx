import { useCallback, useEffect, useRef, useState } from "react";
import {
  CHART_PALACE_FS,
  CHART_STAR_FS,
  DIRS,
  SECTION_NAMES,
  SELECTABLE_SECTIONS,
  STAR_SLOT,
  MOBILE_FREE_FOCUS_W,
  MOBILE_VP_MAX,
  ZIWEI_FIT_BOOST,
  attachSihuaToStar,
  blankWorkspace,
  canvasSize,
  dayunSlotRect,
  defaultChartMeta,
  defaultState,
  findNearestStar,
  hitPalaceCell,
  isSihuaType,
  palaceBoxByKey,
  palaceShort,
  reflowAllStars,
  reflowSihuaOnStar,
  reflowStarsInCell,
  starSlotRect,
  stems,
  todayString,
} from "./constants";
import { loadState, normalizeWorkspace, safeClone, saveState } from "./storage";
import {
  attachedArrowFor,
  branchColor,
  claimHuaAroundStar,
  clampNode,
  hasBoundHostPalace,
  hasBoundHostStar,
  huaSlotRect,
  isBranchPalace,
  isCircleType,
  isPalaceAttachedMark,
  isWithinHuaHorizontalRange,
  isWithinPalaceHorizontalRange,
  itemKey,
  listClaimableHua,
  loopTopLen,
  nearestChainStarAt,
  nearestPalaceForSelf,
  nearestStar,
  nextStarBelow,
  nodeDefaults,
  pointInPoly,
  reflowHuaAroundStar,
  reflowSelfAroundPalace,
  selfChangeSlotRect,
  syncAttachedDownArrows,
  syncAutoBranchEdges,
  trackPointer,
  uid,
} from "./helpers";
import ElementTopBar from "./components/ElementTopBar";
import ZiweiFrame from "./components/ZiweiFrame";
import BoardNode from "./components/BoardNode";
import EdgeLayer from "./components/EdgeLayer";
import RecordsDialog from "./components/RecordsDialog";
import HelpDialog from "./components/HelpDialog";

function emptySel() {
  return { nodes: new Set(), edges: new Set(), strokes: new Set() };
}

/** 吉化：星曜在黑圓宮位正上方，以宮位中心為錨 */
function layoutStarPalaceStamp(starLabel, palaceLabel, cx, cy) {
  const palace = nodeDefaults({ type: "chain-palace", label: palaceLabel }, 0, 0);
  palace.x = cx - palace.w / 2;
  palace.y = cy - palace.h / 2;
  const star = nodeDefaults({ type: "chain-star", label: starLabel }, 0, 0);
  star.x = palace.x + (palace.w - star.w) / 2;
  star.y = palace.y - star.h - 2;
  return { palace, star };
}

export default function HomeworkApp() {
  const stateRef = useRef(null);
  const selRef = useRef(emptySel());
  const historyRef = useRef({ ziwei: [], auspicious: [], inauspicious: [] });
  const futureRef = useRef({ ziwei: [], auspicious: [], inauspicious: [] });
  const clipboardRef = useRef(null);
  const pasteCountRef = useRef(0);
  const connectStartRef = useRef(null);
  const draggingItemRef = useRef(null);
  const arrowDrawingRef = useRef(null);
  const zoomFitRef = useRef(0);
  const persistTimer = useRef(null);
  const toastTimer = useRef(null);
  const viewportRef = useRef(null);
  const sizerRef = useRef(null);
  const boardRef = useRef(null);
  const shellRef = useRef(null);
  const editingIdRef = useRef(null);
  const selectBoxArmedRef = useRef(false);

  const [, setRev] = useState(0);
  const refresh = useCallback(() => setRev((n) => n + 1), []);

  const [ready, setReady] = useState(false);
  const [search, setSearch] = useState("");
  const [tool, setToolState] = useState("select");
  const [lassoOn, setLassoOn] = useState(false);
  /** 工具列「框選」模式：開著時空白拖曳拉框，否則平移 */
  const [selectBoxArmed, setSelectBoxArmed] = useState(false);
  const [placeItem, setPlaceItem] = useState(null);
  const [highlightType, setHighlightType] = useState("highlight-yellow");
  const [cleanView, setCleanView] = useState(false);
  const [fullSheet, setFullSheet] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [saveStatus, setSaveStatus] = useState("已自動儲存於此瀏覽器");
  const [colorOpen, setColorOpen] = useState(false);
  const [textColor, setTextColor] = useState("#111111");
  const [ghost, setGhost] = useState(null);
  const [draft, setDraft] = useState(null);
  const [marquee, setMarquee] = useState(null);
  const [lassoPts, setLassoPts] = useState(null);
  const [pickBubble, setPickBubble] = useState(null);
  const [dirBubble, setDirBubble] = useState(null);
  const [starPalaceBubble, setStarPalaceBubble] = useState(null);
  const [confirmPop, setConfirmPop] = useState(null);
  const [stemDropCell, setStemDropCell] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [paletteFloating, setPaletteFloating] = useState(false);
  const [zoomPct, setZoomPct] = useState("100%");

  const state = stateRef.current || defaultState();
  const ws = state.workspaces[state.active];
  const canvas = canvasSize(state.active);
  const sel = selRef.current;
  const autoArrows = state.autoArrows !== false;

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1900);
  }

  function persist(message = "已自動儲存於此瀏覽器") {
    const ok = saveState(stateRef.current);
    setSaveStatus(ok ? "儲存中…" : "儲存失敗：瀏覽器空間不足");
    clearTimeout(persistTimer.current);
    if (ok) persistTimer.current = setTimeout(() => setSaveStatus(message), 220);
  }

  function workspace() {
    return stateRef.current.workspaces[stateRef.current.active];
  }

  function snapshot() {
    return safeClone(workspace());
  }

  function pushHistory() {
    const active = stateRef.current.active;
    historyRef.current[active].push(snapshot());
    if (historyRef.current[active].length > 80) historyRef.current[active].shift();
    futureRef.current[active] = [];
  }

  function restoreWorkspace(data) {
    const base = blankWorkspace();
    stateRef.current.workspaces[stateRef.current.active] = normalizeWorkspace(safeClone(data), base);
    selRef.current = emptySel();
    connectStartRef.current = null;
    refresh();
    persist();
  }

  function undo() {
    const stack = historyRef.current[stateRef.current.active];
    if (!stack.length) return;
    futureRef.current[stateRef.current.active].push(snapshot());
    restoreWorkspace(stack.pop());
  }

  function redo() {
    const stack = futureRef.current[stateRef.current.active];
    if (!stack.length) return;
    historyRef.current[stateRef.current.active].push(snapshot());
    restoreWorkspace(stack.pop());
  }

  function pointerToCanvas(event) {
    const rect = boardRef.current.getBoundingClientRect();
    const z = workspace().zoom || 1;
    return { x: (event.clientX - rect.left) / z, y: (event.clientY - rect.top) / z };
  }

  function fitScale() {
    const vp = viewportRef.current;
    if (!vp) return 1;
    const vw = vp.clientWidth - 16;
    const vh = vp.clientHeight - 16;
    if (vw <= 0 || vh <= 0) return 1;
    const { w, h } = canvasSize(stateRef.current.active);
    if (stateRef.current.active !== "ziwei") {
      const base = vw / w;
      // 手機：放大預設，以 focus 寬入鏡，可左右拖看其餘
      if (vw <= MOBILE_VP_MAX) return Math.max(base, vw / MOBILE_FREE_FOCUS_W);
      return base;
    }
    // 100% = 完整命盤（整張紙）剛好放入視窗（手機亦完整入鏡，勿放大以免走位）
    return Math.min(vw / w, vh / h) * ZIWEI_FIT_BOOST;
  }

  function applyPanDom(panX = 0, panY = 0) {
    if (!sizerRef.current) return;
    sizerRef.current.style.transform = `translate(${panX}px, ${panY}px)`;
  }

  function applyZoomDom(z) {
    const { w, h } = canvasSize(stateRef.current.active);
    const cur = workspace();
    if (boardRef.current) boardRef.current.style.transform = `scale(${z})`;
    if (sizerRef.current) {
      sizerRef.current.style.width = `${w * z}px`;
      sizerRef.current.style.height = `${h * z}px`;
      applyPanDom(cur.panX || 0, cur.panY || 0);
    }
    const fit = zoomFitRef.current || fitScale() || 1;
    setZoomPct(`${Math.round((z / fit) * 100)}%`);
  }

  function setZoom(value, shouldPersist = true) {
    const cur = workspace();
    const fit = fitScale();
    zoomFitRef.current = fit;
    cur.zoom = Math.min(fit * 3, Math.max(fit * 0.35, Math.round(value * 1000) / 1000));
    applyZoomDom(cur.zoom);
    if (shouldPersist) persist();
    refresh();
  }

  function clampZoomValue(value) {
    const fit = fitScale() || 1;
    return Math.min(fit * 3, Math.max(fit * 0.35, Math.round(value * 1000) / 1000));
  }

  /**
   * 以畫面座標為錨點縮放。
   * sizer = translate(pan) + 尺寸 w*z；board = scale(z)。
   * margin:auto 會隨寬度改 layout，故量測縮放前後 sizer 位置再補償 pan。
   */
  function zoomTowardClient(clientX, clientY, nextZoom, { persistAfter = false, soft = true } = {}) {
    const curWs = workspace();
    const sizer = sizerRef.current;
    const board = boardRef.current;
    if (!sizer || !board) return;
    const z0 = curWs.zoom || 1;
    const z1 = clampZoomValue(nextZoom);
    if (Math.abs(z1 - z0) < 1e-6) return;

    sizer.style.transition = "none";
    const rect0 = sizer.getBoundingClientRect();
    const cx = (clientX - rect0.left) / z0;
    const cy = (clientY - rect0.top) / z0;

    const fit = fitScale();
    zoomFitRef.current = fit;
    curWs.zoom = z1;
    const { w, h } = canvasSize(stateRef.current.active);
    board.style.transform = `scale(${z1})`;
    sizer.style.width = `${w * z1}px`;
    sizer.style.height = `${h * z1}px`;
    // 先維持舊 pan，讓 margin:auto 重排後再量
    applyPanDom(curWs.panX || 0, curWs.panY || 0);
    void sizer.offsetWidth;

    const rect1 = sizer.getBoundingClientRect();
    const dx = clientX - (rect1.left + cx * z1);
    const dy = clientY - (rect1.top + cy * z1);
    curWs.panX = (curWs.panX || 0) + dx;
    curWs.panY = (curWs.panY || 0) + dy;
    applyPanDom(curWs.panX, curWs.panY);
    if (!soft) setZoomPct(`${Math.round((z1 / fit) * 100)}%`);

    if (persistAfter) persist();
    if (!soft) refresh();
  }

  function fitZiweiFrame() {
    const vp = viewportRef.current;
    const sizer = sizerRef.current;
    if (!vp || !sizer) return;
    sizer.style.transition = "none";
    const cur = workspace();
    cur.panX = 0;
    cur.panY = 0;
    applyPanDom(0, 0);
    if (stateRef.current.active !== "ziwei") {
      setZoom(fitScale());
      void sizer.offsetWidth;
      vp.scrollTo({ left: 0, top: 0 });
      requestAnimationFrame(() => { sizer.style.transition = ""; });
      return;
    }
    setZoom(fitScale());
    void sizer.offsetWidth;
    const z = workspace().zoom;
    const { w, h } = canvasSize("ziwei");
    // 置中整張紙，確保四邊命盤都看得見
    vp.scrollTo({
      left: Math.max(0, sizer.offsetLeft + (w * z) / 2 - vp.clientWidth / 2),
      top: Math.max(0, sizer.offsetTop + (h * z) / 2 - vp.clientHeight / 2),
    });
    requestAnimationFrame(() => { sizer.style.transition = ""; });
  }

  function setTool(next) {
    setToolState(next);
    connectStartRef.current = null;
    if (next !== "place") {
      setPlaceItem(null);
      setGhost(null);
      setDraft(null);
    }
    if (next !== "select") setLassoOn(false);
  }

  function addNode(item, x = null, y = null, centered = false) {
    if (item.type === "chain-star-palace") {
      return addStarPalaceStamp(item, x, y);
    }
    let nextItem = item;
    const pick = item.type === "chain-palace-pick";
    if (pick) nextItem = { ...item, type: "chain-palace-green" };
    const st = stateRef.current;
    const board = workspace();
    const { w: CANVAS_W, h: CANVAS_H } = canvasSize(st.active);
    const vp = viewportRef.current;
    const viewLeft = (vp?.scrollLeft || 0) / (board.zoom || 1);
    const viewTop = (vp?.scrollTop || 0) / (board.zoom || 1);
    const slot = board.nodes.length % 20;
    const autoX = Math.max(30, Math.min(CANVAS_W - 180, viewLeft + 90 + (slot % 5) * 150));
    const autoY = Math.max(30, Math.min(CANVAS_H - 100, viewTop + 90 + Math.floor(slot / 5) * 78));
    const isHua = st.active === "auspicious"
      && (nextItem.type === "chain-palace-green" || nextItem.type === "chain-palace-red");
    const isSelf = st.active === "auspicious"
      && isPalaceAttachedMark(nextItem.type);
    // 僅當落點在星曜左上／右上才吸附；否則自由 stamp
    const hostStar = isHua
      ? nearestChainStarAt(board, x ?? autoX, y ?? autoY, nextItem.type)
      : null;
    const hostPalace = isSelf
      ? nearestPalaceForSelf(board, x ?? autoX, y ?? autoY, nextItem.type)
      : null;
    pushHistory();
    const node = nodeDefaults(nextItem, x ?? autoX, y ?? autoY);
    if (centered && x !== null && y !== null) {
      node.x = x - node.w / 2;
      node.y = y - node.h / 2;
    }
    if (hostStar) {
      node.hostStar = hostStar.id;
      board.nodes.push(node);
      reflowHuaAroundStar(board, hostStar.id, CANVAS_W, CANVAS_H);
    } else if (hostPalace) {
      node.hostPalace = hostPalace.id;
      const slot = selfChangeSlotRect(hostPalace, nextItem.type);
      node.x = slot.x;
      node.y = slot.y;
      node.w = slot.w;
      node.h = slot.h;
      clampNode(node, CANVAS_W, CANVAS_H);
      board.nodes.push(node);
    } else {
      clampNode(node, CANVAS_W, CANVAS_H);
      board.nodes.push(node);
    }
    if (isBranchPalace(node) && !autoArrows) node.autoEdgeOff = true;
    syncAutoBranchEdges(board);
    // 黑圓向下箭：僅當下方已有星時由 sync 建立
    syncAttachedDownArrows(board, st.active, CANVAS_W, CANVAS_H);
    selRef.current = { nodes: new Set([node.id]), edges: new Set(), strokes: new Set() };
    refresh();
    persist();
    if (pick) {
      requestAnimationFrame(() => openPickBubble(node.id));
    }
    return node;
  }

  function addStarPalaceStamp(item, x = null, y = null) {
    const st = stateRef.current;
    const board = workspace();
    const { w: CANVAS_W, h: CANVAS_H } = canvasSize(st.active);
    const vp = viewportRef.current;
    const viewLeft = (vp?.scrollLeft || 0) / (board.zoom || 1);
    const viewTop = (vp?.scrollTop || 0) / (board.zoom || 1);
    const slot = board.nodes.length % 20;
    const cx = x ?? Math.max(30, Math.min(CANVAS_W - 180, viewLeft + 90 + (slot % 5) * 150));
    const cy = y ?? Math.max(30, Math.min(CANVAS_H - 100, viewTop + 90 + Math.floor(slot / 5) * 78));
    pushHistory();
    const { palace, star } = layoutStarPalaceStamp(item.starLabel || item.label, item.palaceLabel, cx, cy);
    clampNode(palace, CANVAS_W, CANVAS_H);
    star.x = palace.x + (palace.w - star.w) / 2;
    star.y = palace.y - star.h - 2;
    clampNode(star, CANVAS_W, CANVAS_H);
    star.stampWith = palace.id;
    palace.stampWith = star.id;
    board.nodes.push(palace, star);
    // 先放的化祿／化權若未掛星且在此星左上／右上，一併掛上（已掛星的不會被吸走）
    claimHuaAroundStar(board, star, CANVAS_W, CANVAS_H);
    // 不預設向下箭；等下方再有星時由 sync 自動生成
    reflowSelfAroundPalace(board, palace.id, CANVAS_W, CANVAS_H);
    syncAutoBranchEdges(board);
    syncAttachedDownArrows(board, st.active, CANVAS_W, CANVAS_H);
    selRef.current = { nodes: new Set([palace.id, star.id]), edges: new Set(), strokes: new Set() };
    refresh();
    persist();
    return palace;
  }

  function openPickBubble(nodeId) {
    const host = boardRef.current?.querySelector(`[data-id="${nodeId}"]`);
    if (!host) return;
    const r = host.getBoundingClientRect();
    const node = workspace().nodes.find((n) => n.id === nodeId);
    setPickBubble({
      id: nodeId,
      left: r.right + 6,
      top: r.top + r.height / 2,
      arrow: node?.type?.startsWith("free-arrow-"),
      type: node?.type,
    });
  }

  function applyPick(type) {
    const id = pickBubble?.id;
    setPickBubble(null);
    if (!id) return;
    const n = workspace().nodes.find((x) => x.id === id);
    if (n && n.type !== type) {
      pushHistory();
      n.type = type;
      syncAutoBranchEdges(workspace());
      refresh();
      persist();
    }
  }

  function deleteSelected() {
    const s = selRef.current;
    if (!s.nodes.size && !s.edges.size && !s.strokes.size) return;
    pushHistory();
    const board = workspace();
    const doomed = new Set(s.nodes);
    board.nodes.forEach((n) => { if (n.attachedTo && doomed.has(n.attachedTo)) doomed.add(n.id); });
    const starCells = new Set(
      board.nodes.filter((n) => doomed.has(n.id) && n.type === "chart-star" && n.cellKey).map((n) => n.cellKey),
    );
    const sihuaHosts = new Set(
      board.nodes.filter((n) => doomed.has(n.id) && isSihuaType(n.type) && n.hostStarId).map((n) => n.hostStarId),
    );
    const deletedStars = board.nodes.filter((n) => doomed.has(n.id) && n.type === "chart-star").map((n) => n.id);
    board.edges.forEach((e) => {
      if (e.autoBranch && s.edges.has(e.id)) {
        const from = board.nodes.find((n) => n.id === e.from);
        if (from) from.autoEdgeOff = true;
      }
    });
    board.nodes = board.nodes.filter((n) => !doomed.has(n.id));
    board.nodes.forEach((n) => {
      if (n.attachedTo && !board.nodes.some((p) => p.id === n.attachedTo)) delete n.attachedTo;
      if (isSihuaType(n.type) && n.hostStarId && deletedStars.includes(n.hostStarId)) delete n.hostStarId;
    });
    board.edges = board.edges.filter((e) => !s.edges.has(e.id) && !doomed.has(e.from) && !doomed.has(e.to));
    board.strokes = board.strokes.filter((st) => !s.strokes.has(st.id));
    starCells.forEach((key) => reflowStarsInCell(board, key));
    sihuaHosts.forEach((id) => reflowSihuaOnStar(board, id));
    syncAutoBranchEdges(board);
    selRef.current = emptySel();
    refresh();
    persist();
  }

  function copySelected() {
    const board = workspace();
    const s = selRef.current;
    if (!s.nodes.size && !s.strokes.size) return false;
    const ids = new Set(s.nodes);
    board.nodes.forEach((n) => { if (n.attachedTo && ids.has(n.attachedTo)) ids.add(n.id); });
    clipboardRef.current = {
      nodes: safeClone(board.nodes.filter((n) => ids.has(n.id))),
      edges: safeClone(board.edges.filter((e) => !e.autoBranch && ids.has(e.from) && ids.has(e.to))),
      strokes: safeClone(board.strokes.filter((st) => s.strokes.has(st.id))),
    };
    pasteCountRef.current = 0;
    return true;
  }

  function paste() {
    if (!clipboardRef.current) return;
    const board = workspace();
    const { w, h } = canvasSize(stateRef.current.active);
    pasteCountRef.current += 1;
    const off = 24 * pasteCountRef.current;
    pushHistory();
    const map = new Map();
    clipboardRef.current.nodes.forEach((n) => map.set(n.id, uid("node")));
    const nodes = clipboardRef.current.nodes.map((n) => {
      const copy = { ...safeClone(n), id: map.get(n.id), x: n.x + off, y: n.y + off };
      if (copy.attachedTo) {
        if (map.has(copy.attachedTo)) copy.attachedTo = map.get(copy.attachedTo);
        else delete copy.attachedTo;
      }
      clampNode(copy, w, h);
      return copy;
    });
    const edges = clipboardRef.current.edges.map((e) => ({
      ...safeClone(e),
      id: uid("edge"),
      from: map.get(e.from),
      to: map.get(e.to),
    }));
    const strokes = clipboardRef.current.strokes.map((st) => ({
      ...safeClone(st),
      id: uid("stroke"),
      points: st.points.map(([x, y]) => [x + off, y + off]),
    }));
    board.nodes.push(...nodes);
    board.edges.push(...edges);
    board.strokes.push(...strokes);
    syncAutoBranchEdges(board);
    selRef.current = {
      nodes: new Set(nodes.map((n) => n.id)),
      edges: new Set(edges.map((e) => e.id)),
      strokes: new Set(strokes.map((st) => st.id)),
    };
    refresh();
    persist();
  }

  function duplicateSelected() {
    const saved = clipboardRef.current;
    const savedCount = pasteCountRef.current;
    if (!copySelected()) return;
    paste();
    clipboardRef.current = saved;
    pasteCountRef.current = savedCount;
  }

  function selectAll() {
    const board = workspace();
    selRef.current = {
      nodes: new Set(board.nodes.map((n) => n.id)),
      edges: new Set(board.edges.map((e) => e.id)),
      strokes: new Set(board.strokes.map((st) => st.id)),
    };
    refresh();
  }

  function switchSection(section) {
    if (!SECTION_NAMES[section] || section === stateRef.current.active) return;
    if (!SELECTABLE_SECTIONS.includes(section)) return;
    stateRef.current.active = section;
    selRef.current = emptySel();
    connectStartRef.current = null;
    setSearch("");
    setTool("select");
    persist();
    refresh();
    requestAnimationFrame(() => fitZiweiFrame());
  }

  function boardHasContent() {
    const board = workspace();
    if (board.nodes.length || board.edges.length || board.strokes.length || board.meta.name) return true;
    const cm = board.chartMeta || {};
    if (Object.entries(cm).some(([k, v]) => k !== "cells" && typeof v === "string" && v)) return true;
    return Object.values(cm.cells || {}).some((c) => Object.values(c || {}).some((v) => v));
  }

  function clearBoard() {
    pushHistory();
    stateRef.current.workspaces[stateRef.current.active] = blankWorkspace();
    selRef.current = emptySel();
    connectStartRef.current = null;
    refresh();
    fitZiweiFrame();
    persist();
  }

  function wipeCanvasKeepMeta() {
    pushHistory();
    const cur = workspace();
    cur.nodes = [];
    cur.edges = [];
    cur.strokes = [];
    cur.chartMeta = defaultChartMeta();
    selRef.current = emptySel();
    connectStartRef.current = null;
    refresh();
    fitZiweiFrame();
    persist();
  }

  function saveRecord() {
    const board = workspace();
    if (!board.nodes.length && !board.strokes.length && !(board.meta.name || "").trim()) {
      showToast("畫布仍是空白的");
      return;
    }
    board.meta.date = todayString();
    const fallback = `${SECTION_NAMES[stateRef.current.active]} ${board.meta.date}`;
    const name = (board.meta.name || fallback).trim();
    const existing = board.meta.recordId && stateRef.current.records.find((r) => r.id === board.meta.recordId && r.section === stateRef.current.active);
    if (existing) {
      Object.assign(existing, { name, date: board.meta.date, savedAt: new Date().toISOString(), workspace: safeClone(board) });
      stateRef.current.records = [existing, ...stateRef.current.records.filter((r) => r !== existing)];
    } else {
      board.meta.recordId = uid("record");
      const record = {
        id: board.meta.recordId,
        section: stateRef.current.active,
        name,
        date: board.meta.date,
        savedAt: new Date().toISOString(),
        workspace: safeClone(board),
      };
      stateRef.current.records.unshift(record);
    }
    persist();
    refresh();
    showToast("已存入練習紀錄");
  }

  function loadRecord(record) {
    if (!window.confirm(`載入「${record.name}」？這會取代該區目前的畫布。`)) return;
    stateRef.current.active = record.section;
    stateRef.current.workspaces[record.section] = normalizeWorkspace(safeClone(record.workspace), blankWorkspace());
    stateRef.current.workspaces[record.section].meta = {
      ...(stateRef.current.workspaces[record.section].meta || {}),
      recordId: record.id,
    };
    historyRef.current[record.section] = [];
    futureRef.current[record.section] = [];
    selRef.current = emptySel();
    connectStartRef.current = null;
    setRecordsOpen(false);
    persist();
    refresh();
    requestAnimationFrame(() => fitZiweiFrame());
  }

  function removeRecord(record) {
    if (!window.confirm(`刪除「${record.name}」？`)) return;
    stateRef.current.records = stateRef.current.records.filter((r) => r.id !== record.id);
    persist();
    refresh();
  }

  function exportBackup() {
    const blob = new Blob(
      [JSON.stringify({ app: "紫微排盤練習板", version: 1, exportedAt: new Date().toISOString(), data: stateRef.current }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `飛星排盤練習備份_${todayString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(file) {
    try {
      const parsed = JSON.parse(await file.text());
      const data = parsed.data || parsed;
      if (!data.workspaces?.ziwei || !data.workspaces?.auspicious || !data.workspaces?.inauspicious) throw new Error("Invalid backup");
      if (!window.confirm("匯入備份會取代目前所有畫布及練習紀錄，是否繼續？")) return;
      const base = defaultState();
      stateRef.current = {
        ...base,
        ...data,
        workspaces: {
          ziwei: normalizeWorkspace(data.workspaces?.ziwei, base.workspaces.ziwei),
          auspicious: normalizeWorkspace(data.workspaces?.auspicious, base.workspaces.auspicious),
          inauspicious: normalizeWorkspace(data.workspaces?.inauspicious, base.workspaces.inauspicious),
        },
      };
      selRef.current = emptySel();
      connectStartRef.current = null;
      historyRef.current = { ziwei: [], auspicious: [], inauspicious: [] };
      futureRef.current = { ziwei: [], auspicious: [], inauspicious: [] };
      setRecordsOpen(false);
      persist();
      refresh();
      requestAnimationFrame(() => fitZiweiFrame());
    } catch {
      showToast("這不是有效的練習板備份");
    }
  }

  function maybePlaceStem(item, clientX, clientY) {
    if (stateRef.current.active !== "ziwei" || !stems.includes(item.label)) return false;
    const cell = document.elementsFromPoint(clientX, clientY).find((el) => el.matches?.(".ziwei-cell[data-cell]"));
    if (!cell) return false;
    pushHistory();
    workspace().chartMeta.cells[cell.dataset.cell].stem = item.label;
    refresh();
    persist();
    return true;
  }

  /** 宮名對齊格仔中間偏下 */
  function snapPalaceNodeToCell(node, box) {
    node.cellKey = box.key;
    node.x = box.left + box.w / 2 - node.w / 2;
    node.y = box.top + box.h * 0.72 - node.h / 2;
  }

  /** 宮位蓋在十二宮格內時，自動對齊格仔中間偏下 */
  function maybePlacePalaceInCell(item, canvasX, canvasY) {
    if (stateRef.current.active !== "ziwei" || item?.type !== "chart-palace") return false;
    const box = hitPalaceCell(canvasX, canvasY);
    if (!box) return false;
    const node = addNode(item, box.left + box.w / 2, box.top + box.h * 0.72, true);
    if (node) {
      snapPalaceNodeToCell(node, box);
      persist();
    }
    return true;
  }

  /** 拖動宮名放開後：對齊目標宮格中間偏下 */
  function commitPalaceDrags(moved) {
    if (stateRef.current.active !== "ziwei" || !moved.length) return;
    moved.forEach((n) => {
      const box = hitPalaceCell(n.x + n.w / 2, n.y + n.h / 2);
      if (!box) {
        delete n.cellKey;
        return;
      }
      snapPalaceNodeToCell(n, box);
    });
  }

  function countStarsInCell(board, key) {
    return board.nodes.filter((n) => n.type === "chart-star" && n.cellKey === key).length;
  }

  /** 星曜：蓋在宮格內時由右上角起排，每宮最多 6 粒 */
  function maybePlaceStarInCell(item, canvasX, canvasY) {
    if (stateRef.current.active !== "ziwei" || item?.type !== "chart-star") return false;
    const box = hitPalaceCell(canvasX, canvasY);
    if (!box) return false;
    const board = workspace();
    if (countStarsInCell(board, box.key) >= STAR_SLOT.max) {
      showToast("每個宮位最多六粒星曜");
      return true;
    }
    const slot = countStarsInCell(board, box.key);
    const rect = starSlotRect(box, slot, item.label);
    const node = addNode(item, rect.x + rect.w / 2, rect.y + rect.h / 2, true);
    if (node) {
      node.cellKey = box.key;
      node.starSlot = slot;
      node.w = rect.w;
      node.h = rect.h;
      node.x = rect.x;
      node.y = rect.y;
      persist();
    }
    return true;
  }

  /** 拖動星曜放開後：對齊目標宮；原宮剩餘星曜自動重排 */
  function commitStarDrags(movedStars) {
    if (stateRef.current.active !== "ziwei" || !movedStars.length) return;
    const board = workspace();
    const movedIds = new Set(movedStars.map((n) => n.id));
    const touched = new Set();
    const starIds = movedStars.map((n) => n.id);

    movedStars.forEach((n) => {
      if (n.cellKey) touched.add(n.cellKey);
      const box = hitPalaceCell(n.x + n.w / 2, n.y + n.h / 2);
      if (!box) {
        n.cellKey = undefined;
        n.starSlot = undefined;
        return;
      }
      const staying = board.nodes.filter(
        (x) => x.type === "chart-star" && x.cellKey === box.key && !movedIds.has(x.id),
      ).length;
      const dropping = movedStars.filter((m) => {
        const b = hitPalaceCell(m.x + m.w / 2, m.y + m.h / 2);
        return b && b.key === box.key;
      }).length;
      if (staying + dropping > STAR_SLOT.max) {
        n.cellKey = undefined;
        n.starSlot = undefined;
        showToast("每個宮位最多六粒星曜");
        return;
      }
      n.cellKey = box.key;
      touched.add(box.key);
    });

    touched.forEach((key) => reflowStarsInCell(board, key));
    starIds.forEach((id) => reflowSihuaOnStar(board, id));
  }

  function dayunsInCell(board, key) {
    return board.nodes.filter((n) => n.type === "dayun-oval" && n.cellKey === key);
  }

  function reflowDayunsForKey(board, key) {
    const box = palaceBoxByKey(key);
    if (!box) return;
    const list = dayunsInCell(board, key).sort((a, b) => a.y - b.y || a.x - b.x);
    list.forEach((n, i) => {
      const rect = dayunSlotRect(box, i);
      n.cellKey = key;
      n.x = rect.x;
      n.y = rect.y;
      n.w = rect.w;
      n.h = rect.h;
    });
  }

  function reflowAllDayuns(board) {
    const keys = new Set(
      (board?.nodes || []).filter((n) => n.type === "dayun-oval" && n.cellKey).map((n) => n.cellKey),
    );
    keys.forEach((key) => reflowDayunsForKey(board, key));
  }

  /** 大運印章：蓋在宮格內時對齊固定位置（星曜下、宮名上、偏右） */
  function maybePlaceDayunInCell(item, canvasX, canvasY) {
    if (stateRef.current.active !== "ziwei" || item?.type !== "dayun-oval") return false;
    const box = hitPalaceCell(canvasX, canvasY);
    if (!box) return false;
    const board = workspace();
    const idx = dayunsInCell(board, box.key).length;
    const rect = dayunSlotRect(box, idx);
    const node = addNode(item, rect.x + rect.w / 2, rect.y + rect.h / 2, true);
    if (node) {
      node.cellKey = box.key;
      node.x = rect.x;
      node.y = rect.y;
      node.w = rect.w;
      node.h = rect.h;
      persist();
    }
    return true;
  }

  function commitDayunDrags(moved) {
    if (stateRef.current.active !== "ziwei" || !moved.length) return;
    const board = workspace();
    const touched = new Set();
    moved.forEach((n) => {
      if (n.cellKey) touched.add(n.cellKey);
      const box = hitPalaceCell(n.x + n.w / 2, n.y + n.h / 2);
      if (!box) {
        delete n.cellKey;
        return;
      }
      n.cellKey = box.key;
      touched.add(box.key);
    });
    touched.forEach((key) => reflowDayunsForKey(board, key));
  }

  /** 四化印章：貼在最近星曜下方 */
  function maybePlaceSihuaOnStar(item, canvasX, canvasY) {
    if (stateRef.current.active !== "ziwei" || !isSihuaType(item?.type)) return false;
    const board = workspace();
    const star = findNearestStar(board, canvasX, canvasY);
    if (!star) return false;
    const node = addNode(item, star.x + star.w / 2, star.y + star.h + 14, true);
    if (node) {
      attachSihuaToStar(board, node, star);
      persist();
    }
    return true;
  }

  /** 拖動四化放開後：對齊最近星曜下方 */
  function commitSihuaDrags(movedSihua) {
    if (stateRef.current.active !== "ziwei" || !movedSihua.length) return;
    const board = workspace();
    const touchedStars = new Set();
    movedSihua.forEach((n) => {
      if (n.hostStarId) touchedStars.add(n.hostStarId);
      const cx = n.x + n.w / 2;
      const cy = n.y + n.h / 2;
      const star = findNearestStar(board, cx, cy);
      if (!star) {
        delete n.hostStarId;
        return;
      }
      attachSihuaToStar(board, n, star);
      touchedStars.add(star.id);
    });
    touchedStars.forEach((id) => reflowSihuaOnStar(board, id));
  }

  function startArrowDraw(item, start) {
    const board = workspace();
    const { w: CANVAS_W, h: CANVAS_H } = canvasSize(stateRef.current.active);
    const straight = /-(right|down|both)$/.test(item.type);
    const base = nodeDefaults(item, 0, 0);
    let node = null;
    let awaiting = false;
    const update = (e) => {
      const p = pointerToCanvas(e);
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (!node && Math.hypot(dx, dy) < 6) return;
      if (!node) {
        pushHistory();
        node = nodeDefaults(item, start.x, start.y);
        board.nodes.push(node);
        selRef.current = { nodes: new Set([node.id]), edges: new Set(), strokes: new Set() };
        refresh();
      }
      if (straight) {
        let ang = Math.atan2(dy, dx);
        if (e.shiftKey) ang = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
        const len = Math.max(14, Math.hypot(dx, dy));
        const cx = start.x + Math.cos(ang) * len / 2;
        const cy = start.y + Math.sin(ang) * len / 2;
        let deg = (ang * 180) / Math.PI;
        if (item.type.endsWith("-down")) { node.w = base.w; node.h = len; deg -= 90; }
        else { node.w = len; node.h = base.h; }
        deg = Math.round((((deg % 360) + 360) % 360) * 10) / 10;
        node.rot = deg === 0 || deg === 360 ? 0 : deg;
        node.x = cx - node.w / 2;
        node.y = cy - node.h / 2;
      } else {
        node.w = Math.max(14, Math.abs(dx));
        node.h = Math.max(14, Math.abs(dy));
        node.flipX = dx < 0;
        node.flipY = item.type.endsWith("-wave") ? dy > 0 : dy < 0;
        node.x = Math.min(start.x, p.x);
        node.y = Math.min(start.y, p.y);
      }
      clampNode(node, CANVAS_W, CANVAS_H);
      refresh();
    };
    const cleanup = () => {
      document.removeEventListener("pointermove", update);
      document.removeEventListener("pointerup", firstUp);
      document.removeEventListener("pointerdown", secondDown, true);
      arrowDrawingRef.current = null;
    };
    const finish = () => {
      cleanup();
      if (!node) { addNode(item, start.x, start.y, true); return; }
      persist();
      refresh();
    };
    const firstUp = (e) => {
      document.removeEventListener("pointerup", firstUp);
      if (node) { update(e); finish(); return; }
      if (!straight) { finish(); return; }
      awaiting = true;
      document.addEventListener("pointerdown", secondDown, true);
    };
    const secondDown = (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      e.stopPropagation();
      update(e);
      finish();
    };
    arrowDrawingRef.current = {
      cancel() {
        cleanup();
        if (node) {
          board.nodes = board.nodes.filter((n) => n !== node);
          historyRef.current[stateRef.current.active].pop();
          selRef.current = emptySel();
        }
        refresh();
      },
    };
    setGhost(null);
    document.addEventListener("pointermove", update);
    document.addEventListener("pointerup", firstUp);
  }

  function onNodePointerDown(event, node) {
    if (event.target.closest("[contenteditable='true']")) { event.stopPropagation(); return; }
    if (event.target.classList.contains("resize-handle") || event.target.classList.contains("rotate-handle") || event.target.classList.contains("end-handle") || event.target.classList.contains("loop-handle")) return;
    event.stopPropagation();
    const id = node.id;
    if (tool === "text") setTool("select");
    const s = selRef.current;
    if (s.edges.size === 1 && !s.nodes.size && node.type === "chain-star") {
      const edge = workspace().edges.find((e) => s.edges.has(e.id));
      if (edge?.autoBranch) {
        if (edge.to !== id) { pushHistory(); edge.to = id; persist(); }
        selRef.current = emptySel();
        refresh();
        return;
      }
    }
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      if (s.nodes.has(id)) s.nodes.delete(id);
      else s.nodes.add(id);
      refresh();
      return;
    }
    if (!s.nodes.has(id)) selRef.current = { nodes: new Set([id]), edges: new Set(), strokes: new Set() };
    refresh();
    const board = workspace();
    const { w: CANVAS_W, h: CANVAS_H } = canvasSize(stateRef.current.active);
    const moving = new Set(selRef.current.nodes);
    board.nodes.forEach((n) => { if (n.attachedTo && moving.has(n.attachedTo)) moving.add(n.id); });
    // 星＋黑圓 stamp 一組拖
    board.nodes.forEach((n) => { if (n.stampWith && moving.has(n.stampWith)) moving.add(n.id); });
    board.nodes.forEach((n) => { if (n.attachedTo && moving.has(n.attachedTo)) moving.add(n.id); });
    const movingNodes = board.nodes.filter((n) => moving.has(n.id));
    const movingStrokes = board.strokes.filter((st) => selRef.current.strokes.has(st.id));
    const origins = new Map(movingNodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    const strokeOrigins = new Map(movingStrokes.map((st) => [st.id, st.points.map((p) => [...p])]));
    const lead = board.nodes.find((n) => n.id === id);
    const start = pointerToCanvas(event);
    let recorded = false;
    trackPointer((moveEvent) => {
      const point = pointerToCanvas(moveEvent);
      let dx = point.x - start.x;
      let dy = point.y - start.y;
      if (!recorded && Math.hypot(dx, dy) < 2) return;
      if (!recorded) { pushHistory(); recorded = true; }
      const leadOrigin = origins.get(lead.id);
      dx = (leadOrigin.x + dx) - leadOrigin.x;
      dy = (leadOrigin.y + dy) - leadOrigin.y;
      movingNodes.forEach((n) => {
        const o = origins.get(n.id);
        n.x = Math.max(0, Math.min(CANVAS_W - n.w, o.x + dx));
        n.y = Math.max(0, Math.min(CANVAS_H - n.h, o.y + dy));
      });
      movingStrokes.forEach((st) => { st.points = strokeOrigins.get(st.id).map(([x, y]) => [x + dx, y + dy]); });
      refresh();
    }, () => {
      if (recorded) {
        const movedStars = movingNodes.filter((n) => n.type === "chart-star");
        const movedSihua = movingNodes.filter((n) => isSihuaType(n.type));
        const movedDayun = movingNodes.filter((n) => n.type === "dayun-oval");
        const movedPalace = movingNodes.filter((n) => n.type === "chart-palace");
        commitStarDrags(movedStars);
        commitSihuaDrags(movedSihua);
        commitDayunDrags(movedDayun);
        commitPalaceDrags(movedPalace);
        if (stateRef.current.active === "auspicious") {
          // 拖星後：已掛該星的化祿／化權回 45°；未掛星的才可被吸走
          const chainStars = movingNodes.filter((n) => n.type === "chain-star");
          chainStars.forEach((star) => {
            claimHuaAroundStar(board, star, CANVAS_W, CANVAS_H);
            reflowHuaAroundStar(board, star.id, CANVAS_W, CANVAS_H);
          });
          // 拖化祿／化權：仍在預設橫向範圍內才 stick；出界則脫離
          const movedHua = movingNodes.filter((n) => isBranchPalace(n));
          const touchedHosts = new Set();
          movedHua.forEach((hua) => {
            if (hasBoundHostStar(hua, board)) {
              const host = board.nodes.find((s) => s.id === hua.hostStar && s.type === "chain-star");
              const count = board.nodes.filter((n) => n.type === hua.type && n.hostStar === hua.hostStar).length;
              if (host && isWithinHuaHorizontalRange(host, hua, count)) {
                touchedHosts.add(hua.hostStar);
                return;
              }
              delete hua.hostStar;
            }
            const cx = hua.x + hua.w / 2;
            const cy = hua.y + hua.h / 2;
            const host = nearestChainStarAt(board, cx, cy, hua.type);
            if (host) {
              const count = board.nodes.filter((n) => n.type === hua.type && n.hostStar === host.id).length + 1;
              if (isWithinHuaHorizontalRange(host, hua, count)) {
                hua.hostStar = host.id;
                touchedHosts.add(host.id);
              }
            }
          });
          touchedHosts.forEach((starId) => reflowHuaAroundStar(board, starId, CANVAS_W, CANVAS_H));
          // 拖黑圓宮：自化跟外緣 35° 重定位
          movingNodes.filter((n) => n.type === "chain-palace")
            .forEach((p) => reflowSelfAroundPalace(board, p.id, CANVAS_W, CANVAS_H));
          // 拖自化／重複：仍在宮位橫向範圍內才 stick；出界則脫離
          const movedSelf = movingNodes.filter((n) => isPalaceAttachedMark(n.type));
          const touchedPalaces = new Set();
          movedSelf.forEach((sc) => {
            const cx = sc.x + sc.w / 2;
            if (hasBoundHostPalace(sc, board)) {
              const host = board.nodes.find((p) => p.id === sc.hostPalace && p.type === "chain-palace");
              if (host && isWithinPalaceHorizontalRange(host, cx)) {
                touchedPalaces.add(sc.hostPalace);
                return;
              }
              delete sc.hostPalace;
            }
            const cy = sc.y + sc.h / 2;
            const host = nearestPalaceForSelf(board, cx, cy, sc.type);
            if (host && isWithinPalaceHorizontalRange(host, cx)) {
              sc.hostPalace = host.id;
              touchedPalaces.add(host.id);
            }
          });
          touchedPalaces.forEach((pid) => reflowSelfAroundPalace(board, pid, CANVAS_W, CANVAS_H));
          syncAttachedDownArrows(board, "auspicious", CANVAS_W, CANVAS_H);
          syncAutoBranchEdges(board);
        }
        persist();
      } else if (!event.shiftKey && !event.metaKey && !event.ctrlKey) {
        const n = workspace().nodes.find((x) => x.id === id);
        if (n && n.type === "textbox") { startTextEdit(id); return; }
        if (n && /^free-arrow-(black|red)-/.test(n.type)) openPickBubble(n.id);
      }
      refresh();
    });
  }

  function onResizeDown(event, node) {
    event.preventDefault();
    event.stopPropagation();
    const cls = event.currentTarget.classList;
    const fromTopLeft = cls.contains("tl");
    const sideOnly = cls.contains("ml") || cls.contains("mr");
    const moveLeftEdge = cls.contains("tl") || cls.contains("ml");
    const start = pointerToCanvas(event);
    const origin = { x: node.x, y: node.y, w: node.w, h: node.h, flipX: !!node.flipX, flipY: !!node.flipY };
    const isArrow = node.type.startsWith("free-arrow-") || node.type === "change-arrow";
    const minW = isArrow ? 14 : (node.type === "chain-star" ? 18 : 24);
    const minH = isArrow ? 14 : 20;
    const { w: CANVAS_W, h: CANVAS_H } = canvasSize(stateRef.current.active);
    let recorded = false;
    trackPointer((moveEvent) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const point = pointerToCanvas(moveEvent);
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      if (isCircleType(node.type)) {
        const delta = fromTopLeft ? Math.min(dx, dy) : Math.max(dx, dy);
        const size = Math.max(22, Math.min(180, origin.w + (fromTopLeft ? -delta : delta)));
        if (fromTopLeft) { node.x = origin.x + origin.w - size; node.y = origin.y + origin.h - size; }
        node.w = size;
        node.h = size;
      } else if (node.type.startsWith("free-arrow-")) {
        const rawW = moveLeftEdge ? origin.w - dx : origin.w + dx;
        const rawH = sideOnly ? origin.h : (fromTopLeft ? origin.h - dy : origin.h + dy);
        const flipW = rawW < 0;
        const flipH = rawH < 0;
        const w = Math.max(minW, Math.min(420, Math.abs(rawW)));
        const h = Math.max(minH, Math.min(420, Math.abs(rawH)));
        node.flipX = flipW ? !origin.flipX : !!origin.flipX;
        node.flipY = flipH ? !origin.flipY : !!origin.flipY;
        node.x = moveLeftEdge ? (flipW ? origin.x + origin.w : origin.x + origin.w - w) : (flipW ? origin.x - w : origin.x);
        if (sideOnly) node.y = origin.y;
        else node.y = fromTopLeft ? (flipH ? origin.y + origin.h : origin.y + origin.h - h) : (flipH ? origin.y - h : origin.y);
        node.w = w;
        node.h = h;
        clampNode(node, CANVAS_W, CANVAS_H);
      } else if (fromTopLeft) {
        const w = Math.max(minW, Math.min(420, origin.w - dx));
        const h = Math.max(minH, Math.min(320, origin.h - dy));
        node.x = origin.x + origin.w - w;
        node.y = origin.y + origin.h - h;
        node.w = w;
        node.h = h;
      } else {
        node.w = Math.max(minW, Math.min(420, origin.w + dx));
        node.h = Math.max(minH, Math.min(320, origin.h + dy));
      }
      refresh();
    }, () => { if (recorded) persist(); });
  }

  function onEndHandleDown(event, node) {
    event.preventDefault();
    event.stopPropagation();
    const vertical = node.type.endsWith("-down");
    const r = ((node.rot || 0) * Math.PI) / 180;
    const u = vertical ? { x: -Math.sin(r), y: Math.cos(r) } : { x: Math.cos(r), y: Math.sin(r) };
    const L = vertical ? node.h : node.w;
    const c = { x: node.x + node.w / 2, y: node.y + node.h / 2 };
    const a = { x: c.x - u.x * L / 2, y: c.y - u.y * L / 2 };
    const b = { x: c.x + u.x * L / 2, y: c.y + u.y * L / 2 };
    const movingB = event.currentTarget.classList.contains("eb");
    const fixed = movingB ? a : b;
    let recorded = false;
    trackPointer((e) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const q = pointerToCanvas(e);
      const start = movingB ? fixed : q;
      const end = movingB ? q : fixed;
      let ang = Math.atan2(end.y - start.y, end.x - start.x);
      if (e.shiftKey) ang = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
      const len = Math.max(14, Math.hypot(end.x - start.x, end.y - start.y));
      const s0 = movingB ? start : { x: end.x - Math.cos(ang) * len, y: end.y - Math.sin(ang) * len };
      const mx = s0.x + Math.cos(ang) * len / 2;
      const my = s0.y + Math.sin(ang) * len / 2;
      let deg = (ang * 180) / Math.PI - (vertical ? 90 : 0);
      deg = Math.round(((((deg % 360) + 360) % 360) * 10)) / 10;
      if (vertical) node.h = len; else node.w = len;
      node.rot = deg === 0 || deg === 360 ? 0 : deg;
      node.x = mx - node.w / 2;
      node.y = my - node.h / 2;
      refresh();
    }, () => { if (recorded) persist(); });
  }

  function onRotateDown(event, node) {
    event.preventDefault();
    event.stopPropagation();
    const cx = node.x + node.w / 2;
    const cy = node.y + node.h / 2;
    let recorded = false;
    trackPointer((moveEvent) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const p = pointerToCanvas(moveEvent);
      let deg = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      if (moveEvent.shiftKey) deg = Math.round(deg / 15) * 15;
      else {
        const nearest = Math.round(deg / 45) * 45;
        if (Math.abs(deg - nearest) < 4) deg = nearest;
      }
      deg = ((Math.round(deg) % 360) + 360) % 360;
      node.rot = deg;
      refresh();
    }, () => { if (recorded) persist(); });
  }

  function onLoopHandleDown(event, node) {
    event.preventDefault();
    event.stopPropagation();
    const kind = ["top", "bot", "hgt2", "hgt", "wl", "wr"].find((k) => event.currentTarget.classList.contains(k));
    const start = pointerToCanvas(event);
    const o = { x: node.x, y: node.y, w: node.w, h: node.h, topLen: loopTopLen(node) };
    const r = ((node.rot || 0) * Math.PI) / 180;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    const sx = node.flipX ? -1 : 1;
    const sy = node.flipY ? -1 : 1;
    let recorded = false;
    trackPointer((e) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const p = pointerToCanvas(e);
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      const ldx = (dx * cos + dy * sin) * sx;
      const ldy = (-dx * sin + dy * cos) * sy;
      const cx0 = o.x + o.w / 2;
      const cy0 = o.y + o.h / 2;
      if (kind === "top") {
        node.topLen = Math.round(Math.max(14, Math.min(o.w - 10, o.topLen - ldx)));
      } else if (kind === "bot") {
        const w = Math.round(Math.max(30, Math.min(900, o.w - ldx)));
        const shift = -(w - o.w) / 2 * sx;
        node.w = w;
        node.x = cx0 + shift * cos - w / 2;
        node.y = cy0 + shift * sin - o.h / 2;
        node.topLen = Math.min(o.topLen, w - 10);
      } else if (kind === "wl" || kind === "wr") {
        const w = Math.round(Math.max(30, Math.min(900, kind === "wl" ? o.w - ldx : o.w + ldx)));
        const shift = (kind === "wl" ? -1 : 1) * (w - o.w) / 2 * sx;
        node.w = w;
        node.x = cx0 + shift * cos - w / 2;
        node.y = cy0 + shift * sin - o.h / 2;
        node.topLen = Math.min(o.topLen, w - 10);
      } else if (kind === "hgt2") {
        const h = Math.round(Math.max(30, Math.min(1200, o.h - ldy)));
        const shift = -(h - o.h) / 2 * sy;
        node.h = h;
        node.x = cx0 - shift * sin - o.w / 2;
        node.y = cy0 + shift * cos - h / 2;
      } else {
        const h = Math.round(Math.max(30, Math.min(1200, o.h + ldy)));
        const shift = (h - o.h) / 2 * sy;
        node.h = h;
        node.x = cx0 - shift * sin - o.w / 2;
        node.y = cy0 + shift * cos - h / 2;
      }
      refresh();
    }, () => { if (recorded) persist(); });
  }

  /** 空白處拖曳：translate 平移整個 layout（不依賴捲軸，左右／上下都行） */
  function startPan(event) {
    if (lassoOn) {
      startLasso(event);
      return;
    }
    const vp = viewportRef.current;
    const sizer = sizerRef.current;
    if (!vp || !sizer) return;
    event.preventDefault();
    connectStartRef.current = null;
    const cur = workspace();
    const startX = event.clientX;
    const startY = event.clientY;
    const originPanX = cur.panX || 0;
    const originPanY = cur.panY || 0;
    let moved = false;
    const prevCursor = vp.style.cursor;
    vp.style.cursor = "grabbing";
    sizer.style.transition = "none";
    trackPointer((e) => {
      e.preventDefault?.();
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 3) moved = true;
      // 跟手方向：拖哪邊，畫布往哪邊移
      const panX = originPanX + dx;
      const panY = originPanY + dy;
      cur.panX = panX;
      cur.panY = panY;
      applyPanDom(panX, panY);
    }, () => {
      vp.style.cursor = prevCursor;
      sizer.style.transition = "";
      if (!moved) {
        if (!(event.shiftKey || event.ctrlKey || event.metaKey)) {
          selRef.current = emptySel();
          refresh();
        }
      } else {
        persist();
        refresh();
      }
    });
  }

  function setSelectBoxMode(on) {
    selectBoxArmedRef.current = !!on;
    setSelectBoxArmed(!!on);
  }

  function toggleSelectBoxMode() {
    const next = !selectBoxArmedRef.current;
    setSelectBoxMode(next);
    if (next) {
      setTool("select");
      setPlaceItem(null);
      setGhost(null);
    }
  }

  function startMarquee(event) {
    if (lassoOn) {
      startLasso(event);
      return;
    }
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const base = additive ? {
      nodes: new Set(selRef.current.nodes),
      edges: new Set(selRef.current.edges),
      strokes: new Set(selRef.current.strokes),
    } : null;
    if (!additive) selRef.current = emptySel();
    connectStartRef.current = null;
    const start = pointerToCanvas(event);
    let moved = false;
    let box = { x: start.x, y: start.y, w: 0, h: 0 };
    setMarquee(box);
    trackPointer((e) => {
      const p = pointerToCanvas(e);
      const x = Math.min(p.x, start.x);
      const y = Math.min(p.y, start.y);
      const w = Math.abs(p.x - start.x);
      const h = Math.abs(p.y - start.y);
      if (w + h > 3) moved = true;
      box = { x, y, w, h };
      setMarquee(box);
    }, (e) => {
      setMarquee(null);
      const p = pointerToCanvas(e);
      if (moved) {
        const r = {
          x1: Math.min(p.x, start.x),
          y1: Math.min(p.y, start.y),
          x2: Math.max(p.x, start.x),
          y2: Math.max(p.y, start.y),
        };
        const next = base || emptySel();
        const board = workspace();
        board.nodes.forEach((n) => {
          if (n.x < r.x2 && n.x + n.w > r.x1 && n.y < r.y2 && n.y + n.h > r.y1) next.nodes.add(n.id);
        });
        board.strokes.forEach((st) => {
          if (st.points.some(([x, y]) => x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2)) next.strokes.add(st.id);
        });
        board.edges.forEach((ed) => {
          if (next.nodes.has(ed.from) && next.nodes.has(ed.to)) next.edges.add(ed.id);
        });
        selRef.current = next;
      }
      refresh();
    });
  }

  function startLasso(event) {
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const base = additive ? {
      nodes: new Set(selRef.current.nodes),
      edges: new Set(selRef.current.edges),
      strokes: new Set(selRef.current.strokes),
    } : null;
    if (!additive) selRef.current = emptySel();
    const pts = [[pointerToCanvas(event).x, pointerToCanvas(event).y]];
    setLassoPts(pts);
    trackPointer((e) => {
      const p = pointerToCanvas(e);
      const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last[0], p.y - last[1]) < 3) return;
      pts.push([p.x, p.y]);
      setLassoPts([...pts]);
    }, () => {
      setLassoPts(null);
      if (pts.length > 2) {
        const next = base || emptySel();
        const board = workspace();
        board.nodes.forEach((n) => { if (pointInPoly(n.x + n.w / 2, n.y + n.h / 2, pts)) next.nodes.add(n.id); });
        board.strokes.forEach((st) => { if (st.points.some(([x, y]) => pointInPoly(x, y, pts))) next.strokes.add(st.id); });
        board.edges.forEach((ed) => { if (next.nodes.has(ed.from) && next.nodes.has(ed.to)) next.edges.add(ed.id); });
        selRef.current = next;
      }
      refresh();
    });
  }

  function startTextEdit(id) {
    editingIdRef.current = id;
    setEditingId(id);
    requestAnimationFrame(() => {
      const host = boardRef.current?.querySelector(`[data-id="${id}"] .node-label`);
      if (!host) return;
      host.contentEditable = "true";
      host.focus();
      const range = document.createRange();
      range.selectNodeContents(host);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(range);
      const finish = () => {
        host.removeEventListener("blur", finish);
        host.contentEditable = "false";
        editingIdRef.current = null;
        setEditingId(null);
        const text = host.innerText.replace(/\n+$/, "");
        const board = workspace();
        const node = board.nodes.find((n) => n.id === id);
        if (!text.trim()) {
          board.nodes = board.nodes.filter((n) => n.id !== id);
          selRef.current = emptySel();
        } else if (node) {
          node.label = text;
          node.h = Math.max(node.h, Math.ceil(host.scrollHeight) + 4);
        }
        refresh();
        persist();
      };
      host.addEventListener("blur", finish);
      host.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
          e.preventDefault();
          host.blur();
        }
      });
    });
  }

  function addTextBoxAt(point) {
    pushHistory();
    const { w, h } = canvasSize(stateRef.current.active);
    const node = nodeDefaults({ type: "textbox", label: "" }, point.x, point.y - 15);
    if (textColor !== "#111111") node.color = textColor;
    clampNode(node, w, h);
    workspace().nodes.push(node);
    selRef.current = { nodes: new Set([node.id]), edges: new Set(), strokes: new Set() };
    setTool("select");
    refresh();
    setTimeout(() => startTextEdit(node.id), 0);
  }

  function onBoardPointerDown(event) {
    if (event.button > 0) return;
    const t = event.target;
    if (tool === "place" && placeItem) {
      if (t.closest("input, select, [contenteditable='true']")) return;
      event.preventDefault();
      event.stopPropagation();
      const item = placeItem;
      setGhost(null);
      setDraft(null);
      if (maybePlaceStem(item, event.clientX, event.clientY)) {
        setPlaceItem(null);
        setToolState("select");
        return;
      }
      const p = pointerToCanvas(event);
      if (maybePlacePalaceInCell(item, p.x, p.y)) {
        setPlaceItem(null);
        setToolState("select");
        return;
      }
      if (maybePlaceStarInCell(item, p.x, p.y)) {
        setPlaceItem(null);
        setToolState("select");
        return;
      }
      if (maybePlaceSihuaOnStar(item, p.x, p.y)) {
        setPlaceItem(null);
        setToolState("select");
        return;
      }
      if (maybePlaceDayunInCell(item, p.x, p.y)) {
        setPlaceItem(null);
        setToolState("select");
        return;
      }
      if (item.type.startsWith("free-arrow-")) { startArrowDraw(item, p); return; }
      // 印章：貼上後自動取消
      addNode(item, p.x, p.y, true);
      setPlaceItem(null);
      setToolState("select");
      return;
    }
    if (tool === "text") {
      if (t.closest("[contenteditable='true']") || t.closest("input, select, [data-stem-slot]")) return;
      event.preventDefault();
      event.stopPropagation();
      addTextBoxAt(pointerToCanvas(event));
      return;
    }
    if (tool === "highlight") {
      event.preventDefault();
      event.stopPropagation();
      const board = workspace();
      const stroke = { id: uid("stroke"), type: highlightType, width: 18, points: [] };
      const addPoint = (e) => {
        const p = pointerToCanvas(e);
        stroke.points.push([Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]);
      };
      addPoint(event);
      pushHistory();
      board.strokes.push(stroke);
      refresh();
      trackPointer((e) => { addPoint(e); refresh(); }, () => {
        // 畫一筆後回歸普通 mode，方便拖畫面
        setTool("select");
        persist();
        refresh();
      });
      return;
    }
    if (t.closest(".board-node") || t.closest("input, select, button, [data-stem-slot]")) return;
    const emptyArea = t === event.currentTarget || t.classList.contains("node-layer") || t.classList.contains("edge-layer") || t.closest(".ziwei-frame") || t.classList.contains("sheet-title");
    if (!emptyArea) return;
    if (tool !== "select") return;
    if (selectBoxArmedRef.current) startMarquee(event);
    else startPan(event);
  }

  function onBoardPointerMove(event) {
    if (tool !== "place" || !placeItem || arrowDrawingRef.current) {
      if (ghost) { setGhost(null); setDraft(null); }
      return;
    }
    if (stateRef.current.active !== "ziwei" && /^free-arrow-(black|red)-(right|down|both)$/.test(placeItem.type)) {
      if (ghost) { setGhost(null); setDraft(null); }
      return;
    }
    const p = pointerToCanvas(event);
    const board = workspace();
    const { w, h } = canvasSize(stateRef.current.active);

    // 星＋黑圓 stamp：預設無向下箭；僅下方已有星時才 preview 箭
    if (placeItem.type === "chain-star-palace") {
      const { palace, star } = layoutStarPalaceStamp(placeItem.starLabel || placeItem.label, placeItem.palaceLabel, p.x, p.y);
      const pretend = { nodes: [...board.nodes, palace, star] };
      const extras = [];
      if (autoArrows && nextStarBelow(palace, pretend)) {
        extras.push(attachedArrowFor(palace, "auspicious", w, h, pretend, { snapStar: false }));
      }
      const claimable = listClaimableHua(board, star);
      const drafts = claimable.map((g) => ({
        d: `M ${g.x + g.w / 2} ${g.y + g.h / 2} L ${star.x + star.w / 2} ${star.y + star.h / 2}`,
        kind: branchColor(g) || "black",
      }));
      setGhost({ node: palace, extra: star, extras });
      setDraft(drafts.length ? drafts : null);
      return;
    }

    const isHua = stateRef.current.active === "auspicious"
      && (placeItem.type === "chain-palace-green" || placeItem.type === "chain-palace-red");
    if (isHua) {
      // 只有在該星左上／右上才 preview 指向；更低則自由跟滑鼠、不指星
      const host = nearestChainStarAt(board, p.x, p.y, placeItem.type);
      const n = nodeDefaults(placeItem, 0, 0);
      if (host) {
        const same = board.nodes.filter((node) => node.type === placeItem.type && node.hostStar === host.id);
        const slot = huaSlotRect(host, placeItem.type, same.length, same.length + 1);
        n.x = slot.x;
        n.y = slot.y;
        n.hostStar = host.id;
        setGhost({ node: n, extra: null, extras: [] });
        setDraft({
          d: `M ${n.x + n.w / 2} ${n.y + n.h / 2} L ${host.x + host.w / 2} ${host.y + host.h / 2}`,
          kind: branchColor(n) || "black",
        });
      } else {
        n.x = p.x - n.w / 2;
        n.y = p.y - n.h / 2;
        setGhost({ node: n, extra: null, extras: [] });
        setDraft(null);
      }
      return;
    }

    const isSelf = stateRef.current.active === "auspicious"
      && isPalaceAttachedMark(placeItem.type);
    if (isSelf) {
      const host = nearestPalaceForSelf(board, p.x, p.y, placeItem.type);
      const n = nodeDefaults(placeItem, 0, 0);
      if (host) {
        const slot = selfChangeSlotRect(host, placeItem.type);
        n.x = slot.x;
        n.y = slot.y;
        n.w = slot.w;
        n.h = slot.h;
        n.hostPalace = host.id;
      } else {
        n.x = p.x - n.w / 2;
        n.y = p.y - n.h / 2;
      }
      setGhost({ node: n, extra: null, extras: [] });
      setDraft(null);
      return;
    }

    const n = nodeDefaults(placeItem, 0, 0);
    n.x = p.x - n.w / 2;
    n.y = p.y - n.h / 2;
    let extra = null;
    let nextDraft = null;
    const auto = autoArrows && stateRef.current.active !== "ziwei";
    if (n.type === "chain-palace" && auto) extra = attachedArrowFor(n, stateRef.current.active, w, h, board);
    const star = auto && isBranchPalace(n) ? nearestStar(n, board) : null;
    if (star) {
      nextDraft = { d: `M ${n.x + n.w / 2} ${n.y + n.h / 2} L ${star.x + star.w / 2} ${star.y + star.h / 2}`, kind: branchColor(n) };
    }
    setGhost({ node: n, extra });
    setDraft(nextDraft);
  }

  function onEdgePointerDown(event, edge) {
    if (tool === "highlight" || tool === "text") return;
    event.stopPropagation();
    if (tool !== "select") setTool("select");
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      if (selRef.current.edges.has(edge.id)) selRef.current.edges.delete(edge.id);
      else selRef.current.edges.add(edge.id);
    } else {
      selRef.current = { nodes: new Set(), edges: new Set([edge.id]), strokes: new Set() };
    }
    refresh();
  }

  function armItem(item, rect) {
    if (item.pickDir) {
      if (tool === "place" && placeItem && placeItem.baseKey === itemKey(item)) {
        setTool("select");
        setDirBubble(null);
        setStarPalaceBubble(null);
        return;
      }
      const left = rect ? rect.right + 6 : Math.round(window.innerWidth / 2);
      const top = rect ? rect.top + rect.height / 2 : 140;
      setStarPalaceBubble(null);
      setDirBubble({ item, left, top });
      return;
    }
    // 吉化星曜：先選黑色十二宮，再星＋宮一同 stamp
    if (item.type === "chain-star" && stateRef.current.active === "auspicious") {
      if (
        (tool === "place" && placeItem?.type === "chain-star-palace" && placeItem.baseKey === itemKey(item))
        || (starPalaceBubble && itemKey(starPalaceBubble.item) === itemKey(item))
      ) {
        setTool("select");
        setStarPalaceBubble(null);
        setPlaceItem(null);
        setGhost(null);
        return;
      }
      setDirBubble(null);
      setPlaceItem(null);
      setGhost(null);
      setStarPalaceBubble({ item });
      return;
    }
    if (tool === "place" && placeItem && itemKey(placeItem) === itemKey(item)) {
      setTool("select");
      return;
    }
    setStarPalaceBubble(null);
    setPlaceItem(item);
    setToolState("place");
    setLassoOn(false);
  }

  function onPaletteDragStart(event, item) {
    event.dataTransfer.setData("application/x-board-element", JSON.stringify(item));
    event.dataTransfer.effectAllowed = "copy";
    draggingItemRef.current = item;
  }

  function onBoardDragOver(event) {
    if (![...event.dataTransfer.types].includes("application/x-board-element")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    const item = draggingItemRef.current;
    if (stateRef.current.active === "ziwei" && item && stems.includes(item.label)) {
      const cell = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.matches?.(".ziwei-cell[data-cell]"));
      setStemDropCell(cell?.dataset.cell || null);
    }
  }

  function onBoardDrop(event) {
    event.preventDefault();
    setStemDropCell(null);
    let item;
    try { item = JSON.parse(event.dataTransfer.getData("application/x-board-element")); } catch { return; }
    if (maybePlaceStem(item, event.clientX, event.clientY)) return;
    const p = pointerToCanvas(event);
    if (maybePlacePalaceInCell(item, p.x, p.y)) return;
    if (maybePlaceStarInCell(item, p.x, p.y)) return;
    if (maybePlaceSihuaOnStar(item, p.x, p.y)) return;
    if (maybePlaceDayunInCell(item, p.x, p.y)) return;
    addNode(item, p.x, p.y, true);
  }

  function onChartField(field, value) {
    const cm = workspace().chartMeta;
    cm[field] = value === "-" ? "" : value;
    if (field === "bureauElement" || field === "bureauNum") {
      if (cm.bureauElement && cm.bureauNum) cm.bureau = `${cm.bureauElement}${cm.bureauNum}局`;
      else if (!cm.bureauElement && !cm.bureauNum) cm.bureau = "";
    }
    persist();
    refresh();
  }

  function onCellField(cell, field, value) {
    let next = value;
    if (field === "corner" || field === "rangeFrom" || field === "rangeTo") {
      next = String(value || "").replace(/\D/g, "").slice(0, 3);
    }
    const cellData = workspace().chartMeta.cells[cell];
    cellData[field] = next;
    if (field === "rangeFrom" || field === "rangeTo") {
      cellData.range = [cellData.rangeFrom, cellData.rangeTo].filter(Boolean).join("－");
    }
    persist();
    refresh();
  }

  function onStemClear(cell) {
    if (!workspace().chartMeta.cells[cell].stem) return;
    pushHistory();
    workspace().chartMeta.cells[cell].stem = "";
    persist();
    refresh();
  }

  function onPalettePointerDown(event) {
    if (event.button !== 0 || event.target.closest("button, input, select, textarea, label, a, .palette-item, [draggable='true']")) return;
    const panel = event.currentTarget;
    if (event.target.clientWidth && event.nativeEvent.offsetX > event.target.clientWidth) return;
    event.preventDefault();
    const r = panel.getBoundingClientRect();
    const ox = event.clientX - r.left;
    const oy = event.clientY - r.top;
    let floated = panel.classList.contains("floating");
    const move = (ev) => {
      if (!floated) {
        if (Math.hypot(ev.clientX - event.clientX, ev.clientY - event.clientY) < 4) return;
        floated = true;
        panel.style.width = `${r.width}px`;
        panel.style.height = `${Math.min(r.height, Math.round(window.innerHeight * 0.8))}px`;
        setPaletteFloating(true);
      }
      const x = Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - ox));
      const y = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - oy));
      panel.style.left = `${x}px`;
      panel.style.top = `${y}px`;
    };
    const up = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  }

  function dockPalette() {
    const panel = shellRef.current?.querySelector(".palette-panel");
    if (panel) ["left", "top", "width", "height"].forEach((k) => { panel.style[k] = ""; });
    setPaletteFloating(false);
    requestAnimationFrame(() => fitZiweiFrame());
  }

  function showConfirm(kind, btn) {
    if (confirmPop) { setConfirmPop(null); return; }
    const r = btn.getBoundingClientRect();
    const w = 250;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    setConfirmPop({
      kind,
      left,
      top: r.bottom + 8,
      arrowX: r.left + r.width / 2 - left,
    });
  }

  function applyTextColor(c) {
    setTextColor(c);
    setColorOpen(false);
    const boxes = workspace().nodes.filter((n) => selRef.current.nodes.has(n.id) && n.type === "textbox");
    if (boxes.length) {
      pushHistory();
      boxes.forEach((n) => { n.color = c; });
      persist();
      refresh();
    }
  }

  function setFull(on) {
    setFullSheet(on);
    const go = () => {
      if (on) {
        const vp = viewportRef.current;
        const sizer = sizerRef.current;
        if (!vp || !sizer) return;
        sizer.style.transition = "none";
        setZoom(fitScale() / ZIWEI_FIT_BOOST, false);
        void sizer.offsetWidth;
        const z = workspace().zoom;
        const { w, h } = canvasSize(stateRef.current.active);
        vp.scrollTo({
          left: Math.max(0, sizer.offsetLeft + (w * z) / 2 - vp.clientWidth / 2),
          top: Math.max(0, sizer.offsetTop + (h * z) / 2 - vp.clientHeight / 2),
        });
        requestAnimationFrame(() => { sizer.style.transition = ""; });
      } else {
        fitZiweiFrame();
      }
    };
    requestAnimationFrame(() => requestAnimationFrame(go));
    if (on && typeof document.documentElement.requestFullscreen === "function") {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  useEffect(() => {
    stateRef.current = loadState();
    // 凶化暫不開放：若上次停在凶化，回到起盤
    if (!SELECTABLE_SECTIONS.includes(stateRef.current.active)) {
      stateRef.current.active = "ziwei";
    }
    const zw = stateRef.current.workspaces?.ziwei;
    if (zw) {
      reflowAllStars(zw);
      reflowAllDayuns(zw);
    }
    // 寫回已清掉舊 fs／重算框的資料
    persist();
    setReady(true);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    const t = requestAnimationFrame(() => fitZiweiFrame());
    return () => cancelAnimationFrame(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (!ready) return undefined;
    let resizeT = 0;
    const onResize = () => {
      const z0 = workspace().zoom;
      const vp = viewportRef.current;
      const sizer = sizerRef.current;
      if (!vp || !sizer || !zoomFitRef.current) return;
      const fx = (vp.scrollLeft + vp.clientWidth / 2 - sizer.offsetLeft) / z0;
      const fy = (vp.scrollTop + vp.clientHeight / 2 - sizer.offsetTop) / z0;
      sizer.style.transition = "none";
      setZoom((z0 / zoomFitRef.current) * fitScale(), false);
      void sizer.offsetWidth;
      const z = workspace().zoom;
      vp.scrollTo({
        left: Math.max(0, sizer.offsetLeft + fx * z - vp.clientWidth / 2),
        top: Math.max(0, sizer.offsetTop + fy * z - vp.clientHeight / 2),
      });
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { sizer.style.transition = ""; persist(); }, 200);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (!ready) return undefined;
    const vp = viewportRef.current;
    if (!vp) return undefined;

    let wheelPersistT = 0;
    const syncZoomLabel = () => {
      const fit = zoomFitRef.current || fitScale() || 1;
      const z = workspace().zoom || fit;
      setZoomPct(`${Math.round((z / fit) * 100)}%`);
    };
    const schedulePersist = () => {
      clearTimeout(wheelPersistT);
      wheelPersistT = setTimeout(() => {
        syncZoomLabel();
        persist();
        refresh();
      }, 150);
    };

    const onWheel = (event) => {
      // 滑鼠滾輪／觸控板直接縮放（含 Ctrl/⌘+滾輪）
      event.preventDefault();
      const cur = workspace().zoom || fitScale() || 1;
      // 固定小步，避免 delta 累加過猛
      const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08;
      const next = clampZoomValue(cur * factor);
      zoomTowardClient(event.clientX, event.clientY, next, { soft: true });
      schedulePersist();
    };

    // pinch：記住畫布錨點，全程用同一公式，避免每幀重讀 rect 漂移
    const pinchRef = {
      active: false,
      dist0: 1,
      zoom0: 1,
      cx: 0,
      cy: 0,
      pan0x: 0,
      pan0y: 0,
      layout0x: 0,
      layout0y: 0,
    };

    const touchDist = (a, b) => Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
    const touchMid = (a, b) => ({
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
    });

    const onTouchStart = (event) => {
      if (event.touches.length !== 2) {
        pinchRef.active = false;
        return;
      }
      event.preventDefault();
      const sizer = sizerRef.current;
      if (!sizer) return;
      const [a, b] = event.touches;
      const mid = touchMid(a, b);
      const curWs = workspace();
      const z0 = curWs.zoom || 1;
      const rect = sizer.getBoundingClientRect();
      const pan0x = curWs.panX || 0;
      const pan0y = curWs.panY || 0;
      pinchRef.active = true;
      pinchRef.dist0 = Math.max(1, touchDist(a, b));
      pinchRef.zoom0 = z0;
      pinchRef.cx = (mid.x - rect.left) / z0;
      pinchRef.cy = (mid.y - rect.top) / z0;
      pinchRef.pan0x = pan0x;
      pinchRef.pan0y = pan0y;
      // layout origin（不含 pan）
      pinchRef.layout0x = rect.left - pan0x;
      pinchRef.layout0y = rect.top - pan0y;
      sizer.style.transition = "none";
    };

    const onTouchMove = (event) => {
      if (!pinchRef.active || event.touches.length !== 2) return;
      event.preventDefault();
      const sizer = sizerRef.current;
      const board = boardRef.current;
      if (!sizer || !board) return;
      const [a, b] = event.touches;
      const mid = touchMid(a, b);
      const dist = Math.max(1, touchDist(a, b));
      const z1 = clampZoomValue(pinchRef.zoom0 * (dist / pinchRef.dist0));
      const curWs = workspace();
      const { w, h } = canvasSize(stateRef.current.active);
      const fit = fitScale();
      zoomFitRef.current = fit;
      curWs.zoom = z1;
      board.style.transform = `scale(${z1})`;
      sizer.style.width = `${w * z1}px`;
      sizer.style.height = `${h * z1}px`;
      // 用目前 pan 反推 layout（避免清 pan 造成閃一下）
      const prevPanX = curWs.panX || 0;
      const prevPanY = curWs.panY || 0;
      applyPanDom(prevPanX, prevPanY);
      void sizer.offsetWidth;
      const rect = sizer.getBoundingClientRect();
      const layoutLeft = rect.left - prevPanX;
      const layoutTop = rect.top - prevPanY;
      curWs.panX = mid.x - layoutLeft - pinchRef.cx * z1;
      curWs.panY = mid.y - layoutTop - pinchRef.cy * z1;
      applyPanDom(curWs.panX, curWs.panY);
    };

    const endPinch = () => {
      if (!pinchRef.active) return;
      pinchRef.active = false;
      syncZoomLabel();
      persist();
      refresh();
    };

    vp.addEventListener("wheel", onWheel, { passive: false });
    vp.addEventListener("touchstart", onTouchStart, { passive: false });
    vp.addEventListener("touchmove", onTouchMove, { passive: false });
    vp.addEventListener("touchend", endPinch);
    vp.addEventListener("touchcancel", endPinch);
    return () => {
      clearTimeout(wheelPersistT);
      vp.removeEventListener("wheel", onWheel);
      vp.removeEventListener("touchstart", onTouchStart);
      vp.removeEventListener("touchmove", onTouchMove);
      vp.removeEventListener("touchend", endPinch);
      vp.removeEventListener("touchcancel", endPinch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    const onKey = (event) => {
      const active = document.activeElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(active?.tagName) || active?.isContentEditable || document.querySelector("dialog[open]")) return;
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();
      if (mod && key === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); return; }
      if (mod && key === "d") { event.preventDefault(); duplicateSelected(); return; }
      if (mod && key === "c") { if (copySelected()) { event.preventDefault(); showToast(`已複製 ${clipboardRef.current.nodes.length + clipboardRef.current.strokes.length} 項`); } return; }
      if (mod && key === "v") { if (clipboardRef.current) { event.preventDefault(); paste(); } return; }
      if (mod && key === "a") { event.preventDefault(); selectAll(); return; }
      if (mod) return;
      if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); deleteSelected(); return; }
      if (key === "v") setTool("select");
      if (key === "t") setTool("text");
      if (event.key === "Escape" && confirmPop) { setConfirmPop(null); return; }
      if (event.key === "Escape" && cleanView) { setCleanView(false); return; }
      if (event.key === "Escape" && fullSheet) { setFull(false); return; }
      if (event.key === "Escape") {
        if (arrowDrawingRef.current) { arrowDrawingRef.current.cancel(); return; }
        selRef.current = emptySel();
        connectStartRef.current = null;
        setTool("select");
        setPickBubble(null);
        setDirBubble(null);
        setStarPalaceBubble(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const away = (e) => {
      if (pickBubble && !e.target.closest(".pick-bubble")) setPickBubble(null);
      if (dirBubble && !e.target.closest(".dir-bubble")) setDirBubble(null);
      if (starPalaceBubble && !e.target.closest(".star-palace-bubble, .etb-item.type-chain-star")) {
        setStarPalaceBubble(null);
      }
      if (confirmPop && !e.target.closest(".newboard-pop")) setConfirmPop(null);
      if (colorOpen && !e.target.closest(".color-picker")) setColorOpen(false);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  });

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && fullSheet) setFull(false);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  });

  if (!ready) {
    return <div className="homework-embed" />;
  }

  const single = sel.nodes.size === 1 && !sel.edges.size && !sel.strokes.size
    ? ws.nodes.find((n) => n.id === [...sel.nodes][0])
    : null;
  const selCount = sel.nodes.size + sel.edges.size + sel.strokes.size;
  const layoutClass = "workspace-layout no-palette";

  function pickElementToStamp(item, rect) {
    if (item?.type?.startsWith("highlight-")) {
      if (tool === "highlight" && highlightType === item.type) {
        setTool("select");
        return;
      }
      setHighlightType(item.type);
      setTool("highlight");
      return;
    }
    // 印章模式：選完跟著滑鼠，左鍵再貼上（箭咀四化先選方向）
    armItem(item, rect);
  }
  const boardClass = [
    "board-canvas",
    "free-canvas", // 不要 Word 式 sheet 紙張
    tool === "place" ? "placing" : "",
    tool === "text" ? "texting" : "",
    tool === "highlight" ? "highlighting" : "",
    arrowDrawingRef.current ? "arrow-drawing" : "",
  ].filter(Boolean).join(" ");
  const lassoD = lassoPts && lassoPts.length > 1
    ? `M${lassoPts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`
    : "";

  return (
    <div
      className={`homework-embed${cleanView ? " clean-view" : ""}`}
      style={{
        height: "100%",
        ["--chart-palace-fs"]: `${CHART_PALACE_FS}px`,
        ["--chart-star-fs"]: `${CHART_STAR_FS}px`,
        ["--chart-star-lh"]: `${STAR_SLOT.lineH}px`,
      }}
    >
      <div
        ref={shellRef}
        className={`app-shell${state.headerFolded ? " header-folded" : ""}${state.focusDraw ? " focus-draw" : ""}${fullSheet ? " sheet-full" : ""}`}
      >
        <header
          className="topbar"
          title={state.headerFolded ? "按一下展開頂部" : "雙擊空白處可收起頂部"}
          onDoubleClick={(e) => {
            if (state.headerFolded || e.target.closest("button, input, select, a")) return;
            stateRef.current.headerFolded = true;
            persist();
            refresh();
          }}
          onClick={() => {
            if (!state.headerFolded) return;
            stateRef.current.headerFolded = false;
            persist();
            refresh();
          }}
        >
          <div className="brand">
            <div>
              <h1>排盤練習</h1>
              <p>Idea by 學生 Yannis</p>
            </div>
          </div>
          <nav className="section-tabs" aria-label="排盤區域">
            {SELECTABLE_SECTIONS.map((key, i) => (
              <button
                key={key}
                type="button"
                className={`section-tab${state.active === key ? " active" : ""}`}
                onClick={() => switchSection(key)}
              >
                <span>{String(i + 1).padStart(2, "0")}</span>{SECTION_NAMES[key]}
              </button>
            ))}
          </nav>
          <div className="top-actions" />
        </header>

        <main className={layoutClass}>
          <section className={`board-panel${cleanView ? " clean-view" : ""}`}>
            <ElementTopBar
              active={state.active}
              placeItem={placeItem}
              onPick={(item, rect) => {
                setSelectBoxMode(false);
                pickElementToStamp(item, rect);
              }}
              projectName={ws.meta.name || ""}
              onProjectName={(v) => { workspace().meta.name = v; persist(); refresh(); }}
              onNewBoard={(e) => {
                if (!boardHasContent()) { clearBoard(); return; }
                showConfirm("new", e.currentTarget);
              }}
              onSaveRecord={saveRecord}
              recordCount={state.records.length}
              onOpenRecords={() => setRecordsOpen(true)}
              canDelete={sel.nodes.size + sel.edges.size + sel.strokes.size > 0}
              onDelete={deleteSelected}
              selectBoxArmed={selectBoxArmed}
              onToggleSelectBox={toggleSelectBoxMode}
              highlightType={highlightType}
              highlightActive={tool === "highlight"}
              cleanView={cleanView}
              onCleanView={() => {
                const next = !cleanView;
                setCleanView(next);
                if (next) {
                  document.activeElement?.blur?.();
                  if (tool !== "select") setTool("select");
                  selRef.current = emptySel();
                  refresh();
                }
              }}
              focusDraw={!!state.focusDraw}
              onFocusDraw={(next) => {
                stateRef.current.focusDraw = !!next;
                if (next) stateRef.current.headerFolded = false;
                persist();
                refresh();
                requestAnimationFrame(() => fitZiweiFrame());
              }}
            />

            <div ref={viewportRef} className={`canvas-viewport${selectBoxArmed ? " select-box-armed" : ""}`}>
              <div
                ref={sizerRef}
                className="canvas-sizer"
                style={{
                  width: canvas.w * (ws.zoom || 1),
                  height: canvas.h * (ws.zoom || 1),
                  transform: `translate(${ws.panX || 0}px, ${ws.panY || 0}px)`,
                }}
              >
                <div
                  ref={boardRef}
                  className={boardClass}
                  tabIndex={0}
                  aria-label="自由排盤畫布"
                  data-bg={state.bgPattern || "none"}
                  style={{
                    width: canvas.w,
                    height: canvas.h,
                    transform: `scale(${ws.zoom || 1})`,
                    cursor: selectBoxArmed
                      ? "crosshair"
                      : tool === "place" && placeItem && /^free-arrow-(black|red)-(right|down|both)$/.test(placeItem.type) && state.active !== "ziwei"
                        ? "crosshair"
                        : undefined,
                  }}
                  onPointerDownCapture={(event) => {
                    if (tool === "place" || tool === "text" || tool === "highlight") onBoardPointerDown(event);
                  }}
                  onPointerDown={(event) => {
                    if (tool === "place" || tool === "text" || tool === "highlight") return;
                    onBoardPointerDown(event);
                  }}
                  onPointerMove={onBoardPointerMove}
                  onPointerLeave={() => { setGhost(null); setDraft(null); }}
                  onDragOver={onBoardDragOver}
                  onDrop={onBoardDrop}
                >
                  <div className="sheet-title" aria-hidden="true">{(ws.meta.name || "").trim()}</div>
                  <ZiweiFrame
                    chartMeta={ws.chartMeta}
                    hidden={state.active !== "ziwei"}
                    onChartField={onChartField}
                    onCellField={onCellField}
                    onStemClear={onStemClear}
                    stemDropCell={stemDropCell}
                  />
                  <EdgeLayer
                    canvasW={canvas.w}
                    canvasH={canvas.h}
                    nodes={ws.nodes}
                    edges={ws.edges}
                    strokes={ws.strokes}
                    selectedEdges={sel.edges}
                    selectedStrokes={sel.strokes}
                    draft={draft}
                    onEdgePointerDown={onEdgePointerDown}
                  />
                  <div className="node-layer">
                    {ws.nodes.map((node) => (
                      <BoardNode
                        key={node.id}
                        node={node}
                        selected={sel.nodes.has(node.id)}
                        single={single?.id === node.id}
                        editing={editingId === node.id}
                        connectSource={connectStartRef.current === node.id}
                        onPointerDown={(e) => onNodePointerDown(e, node)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (node.type === "textbox") { startTextEdit(node.id); return; }
                          if (node.type.startsWith("free-arrow-") || node.type === "separator") return;
                          const value = window.prompt("修改元素文字", node.label);
                          if (value !== null && value.trim() && value.trim() !== node.label) {
                            pushHistory();
                            node.label = value.trim();
                            refresh();
                            persist();
                          }
                        }}
                        onResizeDown={(e) => onResizeDown(e, node)}
                        onRotateDown={(e) => onRotateDown(e, node)}
                        onEndHandleDown={(e) => onEndHandleDown(e, node)}
                        onLoopHandleDown={(e) => onLoopHandleDown(e, node)}
                      />
                    ))}
                    {ghost?.node ? <BoardNode node={ghost.node} ghost /> : null}
                    {ghost?.extra ? <BoardNode node={ghost.extra} ghost /> : null}
                    {(ghost?.extras || []).map((n) => (
                      <BoardNode key={n.id} node={n} ghost />
                    ))}
                    {marquee ? (
                      <div className="marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />
                    ) : null}
                    {lassoD ? (
                      <svg className="lasso-layer" width={canvas.w} height={canvas.h}>
                        <path d={lassoD} />
                      </svg>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">{toast}</div>

      <RecordsDialog
        open={recordsOpen}
        records={state.records}
        onClose={() => setRecordsOpen(false)}
        onLoad={loadRecord}
        onRemove={removeRecord}
        onExport={exportBackup}
        onImport={importBackup}
      />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      {pickBubble ? (
        <div className="pick-bubble" style={{ left: pickBubble.left, top: pickBubble.top }}>
          {pickBubble.arrow ? (
            <>
              <button type="button" className="pk-k" title="黑色" onClick={() => applyPick(pickBubble.type.replace(/^free-arrow-(black|red)-/, "free-arrow-black-"))} />
              <button type="button" className="pk-r" title="紅色" onClick={() => applyPick(pickBubble.type.replace(/^free-arrow-(black|red)-/, "free-arrow-red-"))} />
            </>
          ) : (
            <>
              <button type="button" className="pk-g" onClick={() => applyPick("chain-palace-green")}>祿</button>
              <button type="button" className="pk-r" onClick={() => applyPick("chain-palace-red")}>權</button>
            </>
          )}
        </div>
      ) : null}

      {dirBubble ? (
        <div className="dir-bubble" role="dialog" aria-label="選擇箭頭方向">
          <div className="dir-bubble-title">
            {`選擇方向 · ${dirBubble.item.displayLabel || `→${dirBubble.item.label}`}`}
          </div>
          <div className="dir-bubble-grid">
            {DIRS.map(({ dir, glyph }) => {
              const dirName = { nw: "左上", ne: "右上", sw: "左下", se: "右下" }[dir] || glyph;
              const hua = dirBubble.item.label;
              return (
                <button
                  key={dir}
                  type="button"
                  data-label={hua}
                  title={`${dirName} ${hua}`}
                  aria-label={`${dirName}${hua}`}
                  onClick={() => {
                    setDirBubble(null);
                    setPlaceItem({
                      ...dirBubble.item,
                      dir,
                      displayLabel: `${glyph}${hua}`,
                      baseKey: itemKey(dirBubble.item),
                    });
                    setToolState("place");
                    setLassoOn(false);
                  }}
                >
                  {glyph}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {starPalaceBubble ? (
        <div className="dir-bubble star-palace-bubble" role="dialog" aria-label="選擇宮位">
          <div className="dir-bubble-title">
            {`選擇宮位 · ${starPalaceBubble.item.label}`}
          </div>
          <div className="star-palace-grid">
            {palaceShort.filter((p) => p.label !== "生").map((p) => (
              <button
                key={p.label}
                type="button"
                className="star-palace-btn"
                title={`${starPalaceBubble.item.label}＋${p.label}`}
                aria-label={`${starPalaceBubble.item.label}配${p.label}宮`}
                onClick={() => {
                  const starItem = starPalaceBubble.item;
                  setStarPalaceBubble(null);
                  setPlaceItem({
                    type: "chain-star-palace",
                    label: starItem.label,
                    starLabel: starItem.label,
                    palaceLabel: p.label,
                    baseKey: itemKey(starItem),
                  });
                  setToolState("place");
                  setLassoOn(false);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {confirmPop ? (
        <div
          className="newboard-pop"
          role="dialog"
          style={{ left: confirmPop.left, top: confirmPop.top, ["--arrow-x"]: `${confirmPop.arrowX}px` }}
        >
          {confirmPop.kind === "wipe" ? (
            <>
              <p>確定清除畫布上所有內容嗎？<br /><small>作業名稱和日期會保留；清除後可按 ↶ 復原。</small></p>
              <div className="newboard-pop-actions">
                <button type="button" className="danger-btn" onClick={() => { setConfirmPop(null); wipeCanvasKeepMeta(); }}>是</button>
                <button type="button" className="ghost-btn" onClick={() => setConfirmPop(null)}>否</button>
              </div>
            </>
          ) : (
            <>
              <p>畫布上已有內容。<br />你確定已經儲存這份作業嗎？</p>
              <div className="newboard-pop-actions">
                <button type="button" className="primary-btn" onClick={() => { setConfirmPop(null); clearBoard(); }}>是</button>
                <button type="button" className="ghost-btn" onClick={() => setConfirmPop(null)}>否</button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
