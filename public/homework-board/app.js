(() => {
  "use strict";

  const STORAGE_KEY = "ziwei-homework-board-v2";
  let CANVAS_W = 1000;
  let CANVAS_H = 1400;
  // page 01 is the fixed 盤 sheet; pages 02/03 get a wide, frameless canvas that fills the space
  function applyCanvasSize() {
    const free = typeof state !== "undefined" && state.active !== "ziwei";
    const w = free ? 1600 : 1000, h = free ? 1200 : 1400;
    const bgp = document.getElementById("bgPattern"); if (bgp) bgp.hidden = !free;
    if (w === CANVAS_W && h === CANVAS_H && document.body.dataset.canvasSet) return;
    CANVAS_W = w; CANVAS_H = h; document.body.dataset.canvasSet = "1";
    const board = document.getElementById("boardCanvas");
    if (board) { board.style.width = `${w}px`; board.style.height = `${h}px`; board.classList.toggle("free-canvas", free); }
    ["edgeLayer", "strokeLayer"].forEach((id) => { const el = document.getElementById(id); if (el) { el.setAttribute("width", w); el.setAttribute("height", h); } });
  }
  const SECTION_NAMES = {
    ziwei: "紫微起盤",
    auspicious: "吉化串連",
    inauspicious: "凶化串連",
  };

  const palaces = ["命宮", "兄弟", "夫妻", "子女", "財帛", "疾厄", "遷移", "交友", "事業", "田宅", "福德", "父母"];
  const palaceShort = ["命", "兄", "夫", "子", "財", "疾", "遷", "友", "事", "田", "福", "父", "生"].map((label) => ({ label, rowStart: label === "遷", gapBefore: label === "生" }));
  const majorStars = ["紫微", "天機", "太陽", "武曲", "天同", "廉貞", "天府", "太陰", "貪狼", "巨門", "天相", "天梁", "七殺", "破軍"];
  const starShort = ["機", "陽", "武", "同", "廉", "陰", "貪", "巨", "相", "梁", "破", "曲", "昌"];
  const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  const CELL_KEYS = ["si", "wu", "wei", "shen", "chen", "you", "mao", "xu", "yin", "chou", "zi", "hai"];
  const FOUR = ["祿", "權", "科", "忌"];
  const commonChanges = [
    ...FOUR.map((label) => ({ label, type: "change" })),
    ...FOUR.map((label, i) => ({ label, type: "change-blue", rowStart: i === 0 })),
  ];
  const DIRS = [
    { dir: "nw", glyph: "↖" }, { dir: "ne", glyph: "↗" }, { dir: "sw", glyph: "↙" }, { dir: "se", glyph: "↘" },
  ];
  const changeArrows = FOUR.map((label, i) => ({ label, type: "change-arrow", pickDir: true, rowStart: i === 0 }));
  const cnNum = (n) => {
    const d = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
    if (n <= 10) return n === 10 ? "十" : d[n];
    if (n < 20) return `十${d[n - 10]}`;
    return `${d[Math.floor(n / 10)]}十${d[n % 10]}`;
  };
  const MONTHS = Array.from({ length: 12 }, (_, i) => cnNum(i + 1));
  const DAYS = Array.from({ length: 30 }, (_, i) => cnNum(i + 1));
  const HIGHLIGHT_COLORS = { "highlight-green": "#7be495", "highlight-blue": "#7cc4ff", "highlight-pink": "#ff9ad5", "highlight-yellow": "#ffe600", "highlight-purple": "#b388ff", "highlight-orange": "#ff9f43", "highlight-red": "#ff5c5c" };
  const INK = { black: "#333333", red: "#ef4444", green: "#22a35a", blue: "#2563aa" };

  const group = (title, items, type) => ({
    title,
    items: items.map((item) => typeof item === "string" ? { label: item, type } : (item.type ? item : { ...item, type })),
  });
  const arrowItem = (color, shape, label, displayLabel) => ({ label, displayLabel, type: `free-arrow-${color}-${shape}` });

  const PALETTES = {
    ziwei: [
      group("十二宮宮名", palaces, "chart-palace"),
      group("星曜", [...majorStars, "左輔", "右弼", "文曲", "文昌"].map((label) => ({ label, type: "chart-star", rowStart: label === "天府" || label === "左輔" })), "chart-star"),
      group("四化", [...commonChanges, ...changeArrows]),
      group("其他標記", [{ label: "大運", type: "dayun-oval" }]),
      group("天干", stems.map((label) => ({ label, rowStart: label === "己" })), "chart-text"),
    ],
    auspicious: [
      group("星曜", starShort.map((label) => ({ label, rowStart: label === "陰" || label === "曲" })), "chain-star"),
      group("主幹宮位", palaceShort, "chain-palace"),
      group("祿權宮位", palaceShort, "chain-palace-pick"),
      group("自化標記", [
        { label: "權", displayLabel: "權↖", type: "self-change-red" },
        { label: "祿", displayLabel: "祿↗", type: "self-change-green" },
      ]),
      group("箭頭", [
        arrowItem("black", "right", "→", "黑 →"), arrowItem("black", "down", "↓", "黑 ↓"), arrowItem("black", "elbow", "↳", "黑直角"),
        arrowItem("black", "loop", "↺", "循環"),
      ]),
      group("文字", ["自化忌"], "chain-label"),
      group("高亮標示", [
        { label: "黃色螢光", type: "highlight-yellow" },
        { label: "紫色螢光", type: "highlight-purple" },
        { label: "橙色螢光", type: "highlight-orange" },
        { label: "綠色螢光", type: "highlight-green" },
        { label: "藍色螢光", type: "highlight-blue" },
        { label: "粉紅螢光", type: "highlight-pink" },
      ]),
    ],
    inauspicious: [
      group("星曜", starShort.map((label) => ({ label, rowStart: label === "陰" || label === "曲" })), "chain-star"),
      group("宮位", palaceShort, "chain-palace"),
      group("箭頭", [
        { ...arrowItem("black", "down", "↑", "黑 ↑"), rot: 180 }, { ...arrowItem("red", "down", "↑", "紅 ↑"), rot: 180 }, arrowItem("red", "both", "↔", "紅 ↔"),
        arrowItem("black", "wave", "⤴", "忌出"),
      ]),
      group("數忌", ["1", "2", "3", "4", "5", "6", "7", "8"], "chain-step"),
      group("高亮標示", [
        { label: "黃色螢光", type: "highlight-yellow" },
        { label: "紫色螢光", type: "highlight-purple" },
        { label: "橙色螢光", type: "highlight-orange" },
        { label: "綠色螢光", type: "highlight-green" },
        { label: "藍色螢光", type: "highlight-blue" },
        { label: "粉紅螢光", type: "highlight-pink" },
      ]),
    ],
  };

  const todayString = () => {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };

  const defaultChartMeta = () => ({
    zao: "", polarity: "", gender: "",
    yearStem: "", yearBranch: "", month: "", day: "", hour: "", bureau: "",
    // legacy keys kept for old saves
    trigram: "", year: "", calendar: "",
    cells: Object.fromEntries(CELL_KEYS.map((key) => [key, { stem: "", range: "", corner: "" }])),
  });

  const blankWorkspace = () => ({
    nodes: [], edges: [], strokes: [], zoom: 1, snap: false, lineKind: "black", lineStyle: "straight",
    chartMeta: defaultChartMeta(),
    meta: { name: "", date: todayString() },
  });

  const defaultState = () => ({
    active: "ziwei",
    workspaces: { ziwei: blankWorkspace(), auspicious: blankWorkspace(), inauspicious: blankWorkspace() },
    records: [], completedDates: [], paletteCollapsed: false,
  });

  const safeClone = (value) => JSON.parse(JSON.stringify(value));
  const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const SVG_NS = "http://www.w3.org/2000/svg";

  let state = loadState();
  let sel = { nodes: new Set(), edges: new Set(), strokes: new Set() };
  let tool = "select";
  let connectStart = null;
  let history = { ziwei: [], auspicious: [], inauspicious: [] };
  let future = { ziwei: [], auspicious: [], inauspicious: [] };
  let toastTimer = null;
  let pendingCustomPosition = null;
  let highlightType = "highlight-yellow";
  let draggingItem = null;
  let placeItem = null;
  let clipboard = null;
  let pasteCount = 0;
  let editingId = null;

  const els = {
    layout: $(".workspace-layout"), paletteTitle: $("#paletteTitle"), paletteGroups: $("#paletteGroups"),
    search: $("#elementSearch"), board: $("#boardCanvas"), sizer: $("#canvasSizer"), viewport: $("#canvasViewport"),
    nodeLayer: $("#nodeLayer"), edgeGroup: $("#edgeGroup"), strokeGroup: $("#strokeGroup"), draftEdge: $("#draftEdge"), emptyHint: $("#emptyHint"),
    ziweiFrame: $("#ziweiFrame"), lineColorControl: $("#lineColorControl"), lineStyleControl: $("#lineStyleControl"),
    name: $("#homeworkName"), zoomLabel: $("#zoomLabel"), saveStatus: $("#saveStatus"),
    modeStatus: $("#modeStatus"), itemStatus: $("#itemStatus"), streakStatus: $("#streakStatus"),
    selectTool: $("#selectTool"), connectTool: $("#connectTool"), textTool: $("#textTool"), undo: $("#undoBtn"), redo: $("#redoBtn"),
    duplicate: $("#duplicateBtn"), delete: $("#deleteBtn"), snap: $("#snapToggle"),
    recordsDialog: $("#recordsDialog"), recordList: $("#recordList"), recordCount: $("#recordCount"),
    textDialog: $("#textDialog"), textInput: $("#customTextInput"), helpDialog: $("#helpDialog"), toast: $("#toast"),
    complete: $("#completeBtn"),
  };

  /* ---------- state ---------- */

  function normalizeWorkspace(data, base) {
    const raw = data || {};
    const chartMeta = { ...base.chartMeta, ...(raw.chartMeta || {}) };
    chartMeta.cells = Object.fromEntries(CELL_KEYS.map((key) => [
      key,
      { ...base.chartMeta.cells[key], ...(raw.chartMeta?.cells?.[key] || {}) },
    ]));
    // shrink old oversized single-character star boxes (34x34) around their centre
    (raw.nodes || []).forEach((n) => {
      if (n.type === "chain-star" && n.w === 34 && n.h === 34) { n.x += 6; n.y += 5; n.w = 22; n.h = 24; }
    });
    return { ...base, ...raw, strokes: Array.isArray(raw.strokes) ? raw.strokes : [], chartMeta };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const loaded = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base, ...loaded,
        workspaces: {
          ziwei: normalizeWorkspace(loaded.workspaces?.ziwei, base.workspaces.ziwei),
          auspicious: normalizeWorkspace(loaded.workspaces?.auspicious, base.workspaces.auspicious),
          inauspicious: normalizeWorkspace(loaded.workspaces?.inauspicious, base.workspaces.inauspicious),
        },
      };
    } catch (error) {
      console.warn("Unable to load board", error);
      return defaultState();
    }
  }

  function persist(message = "已自動儲存於此瀏覽器") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      els.saveStatus.textContent = "儲存中…";
      window.clearTimeout(persist._timer);
      persist._timer = window.setTimeout(() => { els.saveStatus.textContent = message; }, 220);
    } catch (error) {
      els.saveStatus.textContent = "儲存失敗：瀏覽器空間不足";
    }
  }

  function workspace() { return state.workspaces[state.active]; }

  function snapshot() { return safeClone(workspace()); }
  function pushHistory() {
    history[state.active].push(snapshot());
    if (history[state.active].length > 80) history[state.active].shift();
    future[state.active] = [];
  }

  function restoreWorkspace(data) {
    const base = blankWorkspace();
    state.workspaces[state.active] = normalizeWorkspace(safeClone(data), base);
    clearSel(); connectStart = null;
    renderAll(); persist();
  }

  function undo() {
    const stack = history[state.active];
    if (!stack.length) return;
    future[state.active].push(snapshot());
    restoreWorkspace(stack.pop());
  }

  function redo() {
    const stack = future[state.active];
    if (!stack.length) return;
    history[state.active].push(snapshot());
    restoreWorkspace(stack.pop());
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1900);
  }

  /* ---------- selection ---------- */

  function clearSel() { sel = { nodes: new Set(), edges: new Set(), strokes: new Set() }; }
  function selCount() { return sel.nodes.size + sel.edges.size + sel.strokes.size; }
  function selectOnly(kind, id) { clearSel(); sel[kind].add(id); }
  function isSel(kind, id) { return sel[kind].has(id); }
  function singleSelectedNode() {
    if (sel.nodes.size !== 1 || sel.edges.size || sel.strokes.size) return null;
    const id = [...sel.nodes][0];
    return workspace().nodes.find((n) => n.id === id) || null;
  }

  /* ---------- branch helpers ---------- */

  function sectionEdgeKind() { return workspace().lineKind || "black"; }
  function isBranchPalace(node) { return node?.type === "chain-palace-red" || node?.type === "chain-palace-green"; }
  function branchColor(node) {
    if (node?.type === "chain-palace-red") return "red";
    if (node?.type === "chain-palace-green") return "green";
    return null;
  }

  function nearestStar(branch, ws = workspace()) {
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

  function syncAutoBranchEdges(ws = workspace()) {
    const branchIds = new Set(ws.nodes.filter(isBranchPalace).map((node) => node.id));
    ws.edges = ws.edges.filter((edge) => !edge.autoBranch || branchIds.has(edge.from));
    ws.nodes.filter(isBranchPalace).forEach((branch) => {
      const existing = ws.edges.find((edge) => edge.autoBranch && edge.from === branch.id);
      if (existing && !branch.autoEdgeOff && ws.nodes.some((n) => n.id === existing.to)) { existing.kind = branchColor(branch); return; }
      const target = branch.autoEdgeOff ? null : nearestStar(branch, ws);
      if (!target) {
        if (existing) ws.edges = ws.edges.filter((edge) => edge.id !== existing.id);
        return;
      }
      const kind = branchColor(branch);
      if (existing) {
        if (!ws.nodes.some((n) => n.id === existing.to)) existing.to = target.id;
        existing.kind = kind; existing.style = "straight";
      } else {
        ws.edges.push({ id: uid("edge"), from: branch.id, to: target.id, kind, style: "straight", autoBranch: true });
      }
    });
  }

  function edgeKindForNodes(fromNode, toNode) { return branchColor(fromNode) || branchColor(toNode) || sectionEdgeKind(); }

  function isCircleType(type) {
    return type === "change" || type === "change-blue" || type === "chain-palace" || type === "chain-palace-red" || type === "chain-palace-green";
  }
  function isRotatable(type) {
    return type.startsWith("free-arrow-") || type.startsWith("self-change-") || type === "change-arrow" || type === "dayun-oval";
  }

  /* ---------- nodes ---------- */

  function nodeDefaults(item, x = 0, y = 0) {
    const type = item.type || "note";
    const label = item.label;
    let w = 76, h = 44;
    if (type === "chart-palace") { w = 78; h = 32; }
    if (type === "chart-star") { w = 34; h = [...label].length * 24 + 10; }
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

  function clampNode(node) {
    node.x = Math.max(0, Math.min(CANVAS_W - node.w, node.x));
    node.y = Math.max(0, Math.min(CANVAS_H - node.h, node.y));
  }

  function attachedArrowFor(palace) {
    if (state.active === "auspicious") {
      const down = nodeDefaults({ type: "free-arrow-black-down", label: "↓" });
      down.x = palace.x + palace.w / 2 - down.w / 2;
      down.y = palace.y + palace.h + 2;
      down.attachedTo = palace.id;
      clampNode(down);
      return down;
    }
    const arrow = nodeDefaults({ type: "free-arrow-black-right", label: "→" });
    arrow.x = palace.x + palace.w + 2;
    arrow.y = palace.y + palace.h / 2 - arrow.h / 2;
    arrow.attachedTo = palace.id;
    clampNode(arrow);
    return arrow;
  }

  function addNode(item, x = null, y = null, centered = false) {
    const pick = item.type === "chain-palace-pick";
    if (pick) item = { ...item, type: "chain-palace-green" };
    const ws = workspace();
    const viewLeft = els.viewport.scrollLeft / ws.zoom;
    const viewTop = els.viewport.scrollTop / ws.zoom;
    const slot = ws.nodes.length % 20;
    const autoX = Math.max(30, Math.min(CANVAS_W - 180, viewLeft + 90 + (slot % 5) * 150));
    const autoY = Math.max(30, Math.min(CANVAS_H - 100, viewTop + 90 + Math.floor(slot / 5) * 78));
    pushHistory();
    const node = nodeDefaults(item, x ?? autoX, y ?? autoY);
    if (centered && x !== null && y !== null) { node.x = x - node.w / 2; node.y = y - node.h / 2; }
    clampNode(node);
    ws.nodes.push(node);
    if (node.type === "chain-palace" && state.active !== "ziwei" && autoArrowsOn()) ws.nodes.push(attachedArrowFor(node));
    if (isBranchPalace(node) && !autoArrowsOn()) node.autoEdgeOff = true;
    syncAutoBranchEdges(ws);
    selectOnly("nodes", node.id);
    renderAll(); persist();
    if (pick) showPickBubble(node);
    return node;
  }

  // 祿／權 chooser bubble for branch circles on page 02
  function closePickBubble() { document.getElementById("pickBubble")?.remove(); }
  function showPickBubble(node) {
    closePickBubble();
    const host = els.nodeLayer.querySelector(`[data-id="${node.id}"]`);
    if (!host) return;
    const r = host.getBoundingClientRect();
    const pop = document.createElement("div");
    pop.id = "pickBubble"; pop.className = "pick-bubble";
    const isArrow = node.type.startsWith("free-arrow-");
    pop.innerHTML = isArrow
      ? `<button data-t="${node.type.replace(/^free-arrow-(black|red)-/, "free-arrow-black-")}" class="pk-k" title="黑色"></button><button data-t="${node.type.replace(/^free-arrow-(black|red)-/, "free-arrow-red-")}" class="pk-r" title="紅色"></button>`
      : '<button data-t="chain-palace-green" class="pk-g">祿</button><button data-t="chain-palace-red" class="pk-r">權</button>';
    pop.style.left = `${r.right + 6}px`; pop.style.top = `${r.top + r.height / 2}px`;
    document.body.appendChild(pop);
    pop.addEventListener("pointerdown", (e) => e.stopPropagation());
    pop.addEventListener("click", (e) => {
      const t = e.target.closest("[data-t]")?.dataset.t; if (!t) return;
      const n = workspace().nodes.find((x) => x.id === node.id);
      if (n && n.type !== t) { pushHistory(); n.type = t; syncAutoBranchEdges(workspace()); renderAll(); persist(); }
      closePickBubble();
    });
    setTimeout(() => {
      const away = (e) => { if (!e.target.closest("#pickBubble")) { closePickBubble(); document.removeEventListener("pointerdown", away, true); } };
      document.addEventListener("pointerdown", away, true);
    }, 0);
  }

  function addCustomText(text, position = null) {
    if (!text.trim()) return;
    addNode({ label: text.trim(), type: "note" }, position?.x, position?.y);
  }

  function arrowHead(x1, y1, x2, y2, color, size = 8) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (ang, len) => `${(x2 + Math.cos(ang) * len).toFixed(1)},${(y2 + Math.sin(ang) * len).toFixed(1)}`;
    return `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${p(a + Math.PI - 0.45, size)} ${p(a + Math.PI + 0.45, size)}" fill="${color}"/>`;
  }

  function shortenTo(x1, y1, x2, y2, by) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    return [x2 - (x2 - x1) / len * by, y2 - (y2 - y1) / len * by];
  }

  function arrowSvg(node) {
    const { w, h, type } = node;
    const color = type.includes("-red-") ? INK.red : INK.black;
    const isRed = type.includes("-red-");
    const sw = isRed ? 3.2 : 2, hs = isRed ? 11 : 8;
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
      const left = 8, right = w - 2, top = 6, bottom = h - 2, tick = Math.min(20, h * 0.2);
      const tipX = loopTipX(node);
      body = `<polyline points="${left},${bottom - tick} ${left},${bottom} ${right},${bottom} ${right},${top} ${tipX + 5},${top}" fill="none" stroke="${color}" stroke-width="${isRed ? 3 : 1.6}"/>`
        + arrowHead(tipX + 12, top, tipX, top, color, hs);
    } else if (type.endsWith("-wave")) {
      // S-curve from bottom-left to top-right; the line runs into the head so they stay joined at any size
      const x0 = 2, y0 = h - 3, tipX = w - 2, tipY = 4;
      const ex = tipX - hs * 0.85;
      const L = ex - x0;
      body = `<path d="M ${x0} ${y0} C ${(x0 + L * 0.6).toFixed(1)} ${y0} ${(ex - L * 0.6).toFixed(1)} ${tipY} ${ex.toFixed(1)} ${tipY}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`
        + arrowHead(ex - 2, tipY, tipX, tipY, color, hs);
    } else if (type.endsWith("-elbow")) {
      body = `<polyline points="6,4 6,${h - 6} ${w - 8},${h - 6}" fill="none" stroke="${color}" stroke-width="${sw}"/>` + arrowHead(6, h - 6, w - 2, h - 6, color, hs);
    }
    const fx = node.flipX ? -1 : 1, fy = node.flipY ? -1 : 1;
    const flip = (fx < 0 || fy < 0) ? ` transform="translate(${fx < 0 ? w : 0} ${fy < 0 ? h : 0}) scale(${fx} ${fy})"` : "";
    return `<svg class="node-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g${flip}>${body}</g></svg>`;
  }

  function loopTopLen(node) {
    const max = node.w - 10;
    return Math.max(14, Math.min(max, node.topLen ?? Math.round(node.w * 0.55)));
  }
  function loopTipX(node) { return node.w - 2 - loopTopLen(node); }
  // handle positions in the node's own (unrotated) box, honouring flips
  function placeLoopHandles(div, node) {
    const pos = { top: [loopTipX(node) - 9, 6], bot: [8, node.h - 2], hgt: [node.w - 2, node.h - 2], hgt2: [2, 2], wl: [2, node.h / 2], wr: [node.w - 2, node.h / 2] };
    Object.entries(pos).forEach(([k, [x, y]]) => {
      const el = div.querySelector(`.loop-handle.${k}`);
      if (!el) return;
      const fx = node.flipX ? node.w - x : x, fy = node.flipY ? node.h - y : y;
      el.style.left = `${fx - 6}px`; el.style.top = `${fy - 6}px`;
    });
  }

  function onLoopHandleDown(event) {
    event.preventDefault(); event.stopPropagation();
    const host = event.currentTarget.closest(".board-node");
    const kind = ["top", "bot", "hgt2", "hgt", "wl", "wr"].find((k) => event.currentTarget.classList.contains(k));
    const node = workspace().nodes.find((n) => n.id === host.dataset.id);
    const start = pointerToCanvas(event);
    const o = { x: node.x, y: node.y, w: node.w, h: node.h, topLen: loopTopLen(node) };
    const r = (node.rot || 0) * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
    const sx = node.flipX ? -1 : 1, sy = node.flipY ? -1 : 1;
    let recorded = false;
    trackPointer((e) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const p = pointerToCanvas(e);
      const dx = p.x - start.x, dy = p.y - start.y;
      const ldx = (dx * cos + dy * sin) * sx, ldy = (-dx * sin + dy * cos) * sy;
      const cx0 = o.x + o.w / 2, cy0 = o.y + o.h / 2;
      if (kind === "top") {
        node.topLen = Math.round(Math.max(14, Math.min(o.w - 10, o.topLen - ldx)));
      } else if (kind === "bot") {
        // drag the tail end; the right side stays put
        const w = Math.round(Math.max(30, Math.min(900, o.w - ldx)));
        const shift = -(w - o.w) / 2 * sx; // along local x
        const cx = cx0 + shift * cos, cy = cy0 + shift * sin;
        node.w = w; node.x = cx - w / 2; node.y = cy - o.h / 2;
        node.topLen = Math.min(o.topLen, w - 10);
      } else if (kind === "wl" || kind === "wr") {
        // width only: the opposite side stays put; upper line keeps its length
        const w = Math.round(Math.max(30, Math.min(900, kind === "wl" ? o.w - ldx : o.w + ldx)));
        const shift = (kind === "wl" ? -1 : 1) * (w - o.w) / 2 * sx;
        const cx = cx0 + shift * cos, cy = cy0 + shift * sin;
        node.w = w; node.x = cx - w / 2; node.y = cy - o.h / 2;
        node.topLen = Math.min(o.topLen, w - 10);
      } else if (kind === "hgt2") {
        // height from the top-left corner: the bottom line stays put
        const h = Math.round(Math.max(30, Math.min(1200, o.h - ldy)));
        const shift = -(h - o.h) / 2 * sy;
        const cx = cx0 - shift * sin, cy = cy0 + shift * cos;
        node.h = h; node.x = cx - o.w / 2; node.y = cy - h / 2;
      } else {
        // height only: the top line stays put
        const h = Math.round(Math.max(30, Math.min(1200, o.h + ldy)));
        const shift = (h - o.h) / 2 * sy; // along local y
        const cx = cx0 - shift * sin, cy = cy0 + shift * cos;
        node.h = h; node.x = cx - o.w / 2; node.y = cy - h / 2;
      }
      applyGeometry(host, node); fillNodeContent(host, node);
    }, () => { if (recorded) { renderEdges(); renderStatus(); persist(); } });
  }

  function changeArrowSvg(node, color = INK.blue) {
    const { w, h } = node;
    const pad = 3, lab = 16;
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

  function fillNodeContent(div, node) {
    const label = div.querySelector(".node-label");
    div.querySelector(".node-svg")?.remove();
    if (node.type.startsWith("free-arrow-")) {
      label.textContent = "";
      label.insertAdjacentHTML("beforebegin", arrowSvg(node));
      if (node.type.endsWith("-loop")) placeLoopHandles(div, node);
    } else if (node.type.startsWith("self-change-")) {
      const scDir = node.type.endsWith("red") ? "nw" : "ne";
      label.textContent = node.label;
      label.dataset.dir = scDir;
      label.insertAdjacentHTML("beforebegin", changeArrowSvg({ ...node, dir: scDir }, node.type.endsWith("green") ? INK.green : INK.red));
    } else if (node.type === "change-arrow") {
      label.textContent = node.label;
      label.dataset.dir = node.dir || "ne";
      label.insertAdjacentHTML("beforebegin", changeArrowSvg(node));
    } else if (node.type === "separator" || node.type.startsWith("highlight-")) {
      label.textContent = "";
    } else if (node.type === "chart-star") {
      label.textContent = [...node.label].join("\n");
    } else {
      label.textContent = node.label;
    }
  }

  function applyGeometry(div, node) {
    div.style.left = `${node.x}px`; div.style.top = `${node.y}px`;
    div.style.width = `${node.w}px`; div.style.height = `${node.h}px`;
    div.style.transform = node.rot ? `rotate(${node.rot}deg)` : "";
  }

  function buildNodeElement(node) {
    const div = document.createElement("div");
    div.className = `board-node type-${node.type}`;
    div.dataset.id = node.id;
    div.dataset.type = node.type;
    if (/^free-arrow-.*-(right|down|both)$/.test(node.type)) {
      div.innerHTML = '<span class="node-label"></span><i class="end-handle ea" title="拖動箭尾（可自由改角度及長度）"></i><i class="end-handle eb" title="拖動箭頭（可自由改角度及長度）"></i>';
    } else {
    div.innerHTML = `<span class="node-label"></span><i class="connection-dot left"></i><i class="connection-dot right"></i><i class="resize-handle br" title="拖動改變大小"></i><i class="resize-handle tl" title="拖動改變大小"></i>${node.type.endsWith("-loop") ? '<i class="loop-handle top" title="拖動調整上方長度"></i><i class="loop-handle bot" title="拖動調整下方長度"></i><i class="loop-handle hgt" title="拖動調整高度"></i><i class="loop-handle hgt2" title="拖動調整高度（底部不動）"></i><i class="loop-handle wl" title="拖動調整闊度"></i><i class="loop-handle wr" title="拖動調整闊度"></i>' : ""}${node.type.startsWith("free-arrow-") && !node.type.endsWith("-loop") ? '<i class="resize-handle ml" title="拖動調整闊度／翻轉"></i><i class="resize-handle mr" title="拖動調整闊度／翻轉"></i>' : ""}${isRotatable(node.type) ? '<i class="rotate-handle" title="拖動旋轉（按住 Shift 以 15° 為單位）"></i>' : ""}`;
    }
    applyGeometry(div, node);
    fillNodeContent(div, node);
    return div;
  }

  /* ---------- palette ---------- */

  // faded preview of the picked item that follows the mouse over the canvas
  let placeGhost = null, placeGhostKey = "";
  function autoArrowsOn() { return state.autoArrows !== false; }
  function hidePlaceGhost() {
    placeGhost?._extra?.remove(); placeGhost?.remove(); placeGhost = null; placeGhostKey = "";
    els.draftEdge.setAttribute("hidden", ""); els.draftEdge.setAttribute("d", "");
  }
  // also preview the arrow that will come with the item (black palace's own arrow, or the red/green link to the nearest star)
  function updateGhostExtras(n) {
    const auto = autoArrowsOn() && state.active !== "ziwei";
    if (n.type === "chain-palace" && auto) {
      const a = attachedArrowFor(n);
      if (!placeGhost._extra) {
        const el = buildNodeElement(a); el.classList.add("place-ghost"); el.dataset.id = "";
        els.board.appendChild(el); placeGhost._extra = el;
      }
      applyGeometry(placeGhost._extra, a);
    } else if (placeGhost._extra) { placeGhost._extra.remove(); placeGhost._extra = null; }
    const star = auto && isBranchPalace(n) ? nearestStar(n) : null;
    if (!star) { els.draftEdge.setAttribute("hidden", ""); return; }
    const ang = Math.atan2(star.y + star.h / 2 - (n.y + n.h / 2), star.x + star.w / 2 - (n.x + n.w / 2));
    const pa = anchorPoint(n, ang), pb = anchorPoint(star, ang + Math.PI);
    const kind = branchColor(n);
    els.draftEdge.setAttribute("d", `M ${pa.x.toFixed(1)} ${pa.y.toFixed(1)} L ${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`);
    els.draftEdge.setAttribute("marker-end", `url(#arrow-${kind})`);
    els.draftEdge.style.stroke = INK[kind];
    els.draftEdge.removeAttribute("hidden");
  }
  function updatePlaceGhost(event) {
    if (tool !== "place" || !placeItem || arrowDrawing) { hidePlaceGhost(); els.board.style.cursor = ""; return; }
    // page 02 black → : aim with a crosshair only, no faded arrow preview
    if (state.active !== "ziwei" && /^free-arrow-(black|red)-(right|down|both)$/.test(placeItem.type)) { hidePlaceGhost(); els.board.style.cursor = "crosshair"; return; }
    els.board.style.cursor = "";
    const key = itemKey(placeItem);
    if (!placeGhost || placeGhostKey !== key) {
      hidePlaceGhost();
      const n = nodeDefaults(placeItem, 0, 0);
      placeGhost = buildNodeElement(n);
      placeGhost.classList.add("place-ghost");
      placeGhost.dataset.id = "";
      placeGhost._node = n;
      els.board.appendChild(placeGhost);
      placeGhostKey = key;
    }
    const p = pointerToCanvas(event), n = placeGhost._node;
    n.x = p.x - n.w / 2; n.y = p.y - n.h / 2;
    applyGeometry(placeGhost, n);
    updateGhostExtras(n);
  }

  function makeDragGhost(item) {
    const node = nodeDefaults(item, 500, 500);
    node.x = 500; node.y = 500;
    const zoom = workspace().zoom || 1;
    const parts = [node];
    if (node.type === "chain-palace" && autoArrowsOn() && state.active !== "ziwei") parts.push(attachedArrowFor(node));
    const minX = Math.min(...parts.map((p) => p.x)), minY = Math.min(...parts.map((p) => p.y));
    const maxX = Math.max(...parts.map((p) => p.x + p.w)), maxY = Math.max(...parts.map((p) => p.y + p.h));
    const holder = document.createElement("div");
    holder.className = "drag-ghost";
    holder.style.width = `${(maxX - minX) * zoom + 4}px`; holder.style.height = `${(maxY - minY) * zoom + 4}px`;
    parts.forEach((p) => {
      const el = buildNodeElement({ ...p, x: 0, y: 0 });
      el.style.position = "absolute";
      el.style.transformOrigin = "0 0";
      el.style.transform = `scale(${zoom})`;
      el.style.left = `${(p.x - minX) * zoom + 2}px`; el.style.top = `${(p.y - minY) * zoom + 2}px`;
      holder.appendChild(el);
    });
    document.body.appendChild(holder);
    return { holder, cx: (node.x - minX + node.w / 2) * zoom + 2, cy: (node.y - minY + node.h / 2) * zoom + 2 };
  }

  const itemKey = (item) => [item.type, item.label, item.displayLabel || "", item.dir || ""].join("|");

  function renderPalette() {
    const autoWrap = document.getElementById("autoArrowWrap");
    if (autoWrap) { autoWrap.hidden = state.active === "ziwei"; document.getElementById("autoArrowToggle").checked = autoArrowsOn(); }
    if (tool === "place") { tool = "select"; placeItem = null; }
    els.paletteTitle.textContent = `${SECTION_NAMES[state.active]}元素`;
    const query = els.search.value.trim().toLowerCase();
    els.paletteGroups.innerHTML = ""; els.paletteGroups.dataset.page = state.active;
    PALETTES[state.active].forEach((g) => {
      const items = g.items.filter((item) => `${item.label} ${item.displayLabel || ""}`.toLowerCase().includes(query));
      if (!items.length) return;
      const section = document.createElement("section");
      section.className = "palette-group";
      const foldKey = `${state.active}|${g.title}`;
      state.foldedGroups = state.foldedGroups || {};
      const folded = !!state.foldedGroups[foldKey] && !query;
      section.innerHTML = `<h3><span>${escapeHtml(g.title)}</span><button type="button" class="group-fold" title="${folded ? "展開" : "收起"}" aria-label="${folded ? "展開" : "收起"}">${folded ? "+" : "−"}</button></h3><div class="element-grid"></div>`;
      section.classList.toggle("folded", folded);
      section.querySelector(".group-fold").addEventListener("click", () => {
        state.foldedGroups[foldKey] = !state.foldedGroups[foldKey];
        const f = !!state.foldedGroups[foldKey];
        section.classList.toggle("folded", f);
        const b = section.querySelector(".group-fold"); b.textContent = f ? "+" : "−"; b.title = f ? "展開" : "收起"; b.setAttribute("aria-label", b.title);
        persist();
      });
      const grid = section.querySelector(".element-grid");
      items.forEach((item) => {
        if (item.rowStart && !query) grid.insertAdjacentHTML("beforeend", '<span class="row-break"></span>');
        const button = document.createElement("button");
        button.className = "palette-item";
        button.dataset.type = item.type;
        button.dataset.label = item.label;
        button.dataset.key = itemKey(item);
        if (item.gapBefore) button.classList.add("gap-before");
        button.textContent = item.type === "chart-star" ? [...item.label].join("\n") : (item.displayLabel || item.label);
        if (item.type.startsWith("free-arrow-")) {
          // show a mini drawing of the arrow itself instead of a text label
          const full = nodeDefaults(item, 0, 0);
          const k = Math.min(40 / full.w, 26 / full.h, 1);
          const mini = { ...full, w: Math.max(12, Math.round(full.w * k)), h: Math.max(12, Math.round(full.h * k)), topLen: undefined };
          if (item.type.endsWith("-loop")) { mini.w = 34; mini.h = 26; }
          button.innerHTML = arrowSvg(mini);
          if (item.rot) { const svg = button.querySelector("svg"); if (svg) svg.style.transform = `rotate(${item.rot}deg)`; }
          button.classList.add("arrow-icon");
          button.setAttribute("aria-label", item.displayLabel || item.label);
        }
        if (item.type.startsWith("highlight-")) {
          button.title = `${item.label}：點選後在畫布上自由塗畫`; button.setAttribute("aria-label", item.label);
          button.addEventListener("click", () => {
            if (tool === "highlight" && highlightType === item.type) { setTool("select"); return; }
            highlightType = item.type; setTool("highlight");
          });
          grid.appendChild(button);
          return;
        }
        button.title = `點選後再點擊畫布放置，或直接拖入：${item.displayLabel || item.label}`;
        button.draggable = true;
        button.addEventListener("dragstart", (event) => {
          event.dataTransfer.setData("application/x-board-element", JSON.stringify(item));
          event.dataTransfer.effectAllowed = "copy";
          try {
            const ghost = makeDragGhost(item);
            event.dataTransfer.setDragImage(ghost.holder, ghost.cx, ghost.cy);
            setTimeout(() => ghost.holder.remove(), 0);
          } catch { /* ignore */ }
          draggingItem = item;
        });
        button.addEventListener("dragend", () => { draggingItem = null; clearStemDrop(); });
        button.addEventListener("click", () => {
          if (item.pickDir) {
            document.querySelector(".dir-bubble")?.remove();
            if (tool === "place" && placeItem && placeItem.baseKey === itemKey(item)) { placeItem = null; setTool("select"); return; }
            const r = button.getBoundingClientRect();
            const bub = document.createElement("div");
            bub.className = "dir-bubble";
            bub.style.left = `${r.right + 6}px`; bub.style.top = `${r.top + r.height / 2}px`;
            DIRS.forEach(({ dir, glyph }) => {
              const b = document.createElement("button"); b.type = "button"; b.textContent = glyph; b.title = `${glyph}${item.label}`;
              b.addEventListener("click", (ev) => {
                ev.stopPropagation(); bub.remove();
                placeItem = { ...item, dir, displayLabel: `${glyph}${item.label}`, baseKey: itemKey(item) }; setTool("place");
                if (window.innerWidth <= 760) els.layout.classList.remove("mobile-open");
              });
              bub.appendChild(b);
            });
            document.body.appendChild(bub);
            setTimeout(() => document.addEventListener("pointerdown", function off(ev) { if (!bub.contains(ev.target)) { bub.remove(); document.removeEventListener("pointerdown", off, true); } }, true), 0);
            return;
          }
          if (tool === "place" && placeItem && itemKey(placeItem) === itemKey(item)) { placeItem = null; setTool("select"); return; }
          placeItem = item; setTool("place");
          if (window.innerWidth <= 760) els.layout.classList.remove("mobile-open");
        });
        grid.appendChild(button);
      });
      els.paletteGroups.appendChild(section);
    });
    renderStatus();
  }

  /* ---------- render ---------- */

  function renderNodes() {
    els.nodeLayer.innerHTML = "";
    const single = singleSelectedNode();
    workspace().nodes.forEach((node) => {
      const div = buildNodeElement(node);
      if (isSel("nodes", node.id)) div.classList.add("selected");
      if (single && single.id === node.id) div.classList.add("single");
      if (connectStart === node.id) div.classList.add("connect-source");
      if (node.type === "textbox" && node.color) div.style.color = node.color;
      div.setAttribute("aria-label", node.type.startsWith("free-arrow-") ? `${node.type.includes("red") ? "紅" : "黑"}色箭頭` : node.label);
      div.addEventListener("pointerdown", onNodePointerDown);
      div.addEventListener("dblclick", (event) => {
        event.stopPropagation();
        if (node.type === "textbox") { startTextEdit(node.id); return; }
        if (node.type.startsWith("free-arrow-") || node.type === "separator") return;
        const value = window.prompt("修改元素文字", node.label);
        if (value !== null && value.trim() && value.trim() !== node.label) {
          pushHistory(); node.label = value.trim(); renderAll(); persist();
        }
      });
      div.querySelectorAll(".resize-handle").forEach((h) => h.addEventListener("pointerdown", onResizePointerDown));
      div.querySelectorAll(".end-handle").forEach((h) => h.addEventListener("pointerdown", onEndHandleDown));
      div.querySelectorAll(".loop-handle").forEach((h) => h.addEventListener("pointerdown", onLoopHandleDown));
      div.querySelector(".rotate-handle")?.addEventListener("pointerdown", onRotatePointerDown);
      els.nodeLayer.appendChild(div);
      if (node.fs && node.fs !== 1) { const base = parseFloat(getComputedStyle(div).fontSize) || 16; div.style.fontSize = `${base * node.fs}px`; }
    });
    renderGroupFrame();
    els.emptyHint.classList.toggle("hidden", state.active === "ziwei" || workspace().nodes.length > 0 || workspace().strokes.length > 0);
  }

  function strokePath(points) {
    if (!points.length) return "";
    if (points.length === 1) return `M ${points[0][0]} ${points[0][1]} l 0.1 0`;
    return points.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
  }

  function renderStrokes() {
    els.strokeGroup.innerHTML = "";
    (workspace().strokes || []).forEach((stroke) => {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", strokePath(stroke.points));
      path.setAttribute("class", "hl-stroke");
      path.dataset.id = stroke.id;
      path.setAttribute("stroke", HIGHLIGHT_COLORS[stroke.type] || HIGHLIGHT_COLORS["highlight-yellow"]);
      path.setAttribute("stroke-width", stroke.width || 18);
      if (isSel("strokes", stroke.id)) path.classList.add("selected");
      els.strokeGroup.appendChild(path);
    });
  }

  function edgePath(edge) {
    const a = workspace().nodes.find((node) => node.id === edge.from);
    const b = workspace().nodes.find((node) => node.id === edge.to);
    if (!a || !b) return "";
    const x1 = a.x + a.w / 2, y1 = a.y + a.h / 2;
    const x2 = b.x + b.w / 2, y2 = b.y + b.h / 2;
    const dx = x2 - x1, dy = y2 - y1;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const sx = horizontal ? x1 + Math.sign(dx || 1) * a.w / 2 : x1;
    const sy = horizontal ? y1 : y1 + Math.sign(dy || 1) * a.h / 2;
    const tx = horizontal ? x2 - Math.sign(dx || 1) * b.w / 2 : x2;
    const ty = horizontal ? y2 : y2 - Math.sign(dy || 1) * b.h / 2;
    if ((edge.style || "straight") === "orthogonal") {
      if (horizontal) { const midX = (sx + tx) / 2; return `M ${sx} ${sy} H ${midX} V ${ty} H ${tx}`; }
      const midY = (sy + ty) / 2;
      return `M ${sx} ${sy} V ${midY} H ${tx} V ${ty}`;
    }
    const pa = anchorPoint(a, Math.atan2(y2 - y1, x2 - x1));
    const pb = anchorPoint(b, Math.atan2(y1 - y2, x1 - x2));
    return `M ${pa.x.toFixed(1)} ${pa.y.toFixed(1)} L ${pb.x.toFixed(1)} ${pb.y.toFixed(1)}`;
  }

  // 8 touching points per element: N, NE, E, SE, S, SW, W, NW — pick the one facing the other end
  function anchorPoint(node, angle) {
    const step = Math.PI / 4;
    const snapped = Math.round(angle / step) * step;
    const cx = node.x + node.w / 2, cy = node.y + node.h / 2;
    const dx = Math.cos(snapped), dy = Math.sin(snapped);
    if (isCircleType(node.type)) {
      const r = node.w / 2 + 1;
      return { x: cx + dx * r, y: cy + dy * r };
    }
    const pad = node.type === "chain-star" ? 0 : 2;
    const hw = node.w / 2 + pad, hh = node.h / 2 + pad;
    const sx = Math.abs(dx) < 1e-6 ? 0 : Math.sign(dx), sy = Math.abs(dy) < 1e-6 ? 0 : Math.sign(dy);
    return { x: cx + sx * hw, y: cy + sy * hh };
  }

  function renderEdges() {
    els.edgeGroup.innerHTML = "";
    workspace().edges.forEach((edge) => {
      const d = edgePath(edge);
      if (!d) return;
      const groupEl = document.createElementNS(SVG_NS, "g");
      if (isSel("edges", edge.id)) {
        const glow = document.createElementNS(SVG_NS, "path");
        glow.setAttribute("d", d); glow.setAttribute("class", "edge-selected"); groupEl.appendChild(glow);
      }
      const line = document.createElementNS(SVG_NS, "path");
      line.setAttribute("d", d); line.setAttribute("class", `edge-path ${edge.kind || "black"}`);
      line.setAttribute("marker-end", `url(#arrow-${edge.kind || "black"})`);
      const hit = document.createElementNS(SVG_NS, "path");
      hit.setAttribute("d", d); hit.setAttribute("class", "edge-hit");
      hit.addEventListener("pointerdown", (event) => {
        if (tool === "highlight" || tool === "text") return;
        event.stopPropagation();
        if (tool !== "select") setTool("select");
        if (event.shiftKey || event.ctrlKey || event.metaKey) { isSel("edges", edge.id) ? sel.edges.delete(edge.id) : sel.edges.add(edge.id); }
        else selectOnly("edges", edge.id);
        renderAll();
      });
      groupEl.append(line, hit); els.edgeGroup.appendChild(groupEl);
    });
  }

  function syncSheetTitle() {
    const t = document.getElementById("sheetTitle");
    if (t) t.textContent = (workspace().meta.name || "").trim();
  }

  function renderMeta() {
    const ws = workspace();
    syncSheetTitle();
    if (document.activeElement !== els.name) els.name.value = ws.meta.name || "";
    els.snap.checked = !!ws.snap;
    setZoom(ws.zoom || 1, false);
    els.ziweiFrame.hidden = state.active !== "ziwei";
    $$("[data-line-kind]").forEach((button) => button.classList.toggle("active", button.dataset.lineKind === (ws.lineKind || "black")));
    $$("[data-line-style]").forEach((button) => button.classList.toggle("active", button.dataset.lineStyle === (ws.lineStyle || "straight")));
    const chartMeta = ws.chartMeta || defaultChartMeta();
    // migrate older center fields → new vertical layout
    if (!chartMeta.zao && chartMeta.trigram) {
      chartMeta.zao = chartMeta.trigram === "乾" || chartMeta.trigram === "乾造" ? "乾造"
        : chartMeta.trigram === "坤" || chartMeta.trigram === "坤造" ? "坤造" : "";
    }
    if ((!chartMeta.yearStem || !chartMeta.yearBranch) && chartMeta.year) {
      const m = String(chartMeta.year).match(/([甲乙丙丁戊己庚辛壬癸])?([子丑寅卯辰巳午未申酉戌亥])?/);
      if (m) {
        if (!chartMeta.yearStem && m[1]) chartMeta.yearStem = m[1];
        if (!chartMeta.yearBranch && m[2]) chartMeta.yearBranch = m[2];
      }
    }
    if (chartMeta.hour === "早子" || chartMeta.hour === "晚子") chartMeta.hour = "子";
    $$("[data-chart-field]").forEach((input) => {
      let value = chartMeta[input.dataset.chartField] || "";
      if (input.tagName === "SELECT" && value && ![...input.options].some((o) => o.value === value)) input.add(new Option(value, value));
      if (document.activeElement !== input) input.value = value;
    });
    $$(".ziwei-frame select").forEach((sel) => sel.classList.toggle("is-empty", !sel.value));
    fitCenterColumn();
    $$(".ziwei-cell[data-cell]").forEach((cell) => {
      const values = chartMeta.cells?.[cell.dataset.cell] || {};
      cell.querySelectorAll("[data-cell-field]").forEach((input) => { if (document.activeElement !== input) input.value = values[input.dataset.cellField] || ""; });
      const slot = cell.querySelector("[data-stem-slot]");
      slot.textContent = values.stem || "干";
      slot.classList.toggle("empty", !values.stem);
    });
    els.recordCount.textContent = state.records.length;
    const done = state.completedDates.includes(todayString());
    els.complete.classList.toggle("done", done);
    els.complete.textContent = done ? "✓ 今天已完成" : "✓ 今日完成";
    const month = todayString().slice(0, 7);
    const monthCount = state.completedDates.filter((d) => d.startsWith(month)).length;
    els.streakStatus.textContent = `本月完成 ${monthCount} 天`;
  }

  function renderStatus() {
    const ws = workspace();
    const modeText = {
      connect: connectStart ? "已選起點，請點擊終點" : "連線模式：先點擊起點",
      highlight: "螢光筆模式：在畫布上拖動塗畫（按 V 或 Esc 結束）",
      text: "文字模式：點擊畫布放置文字框",
      place: `放置模式：點擊畫布放置「${placeItem?.displayLabel || placeItem?.label || ""}」${placeItem?.type?.startsWith("free-arrow-") ? "，箭頭可按住拖出起點至終點" : ""}（Esc 取消）`,
      select: "選取模式：拖動空白處可框選多個元素，Shift+點擊可加選",
    };
    els.modeStatus.textContent = modeText[tool] || modeText.select;
    const count = selCount();
    els.itemStatus.textContent = `${ws.nodes.length} 個元素 · ${ws.edges.length} 條連線${ws.strokes?.length ? ` · ${ws.strokes.length} 筆螢光` : ""}${count ? ` · 已選 ${count}` : ""}`;
    els.undo.disabled = history[state.active].length === 0;
    els.redo.disabled = future[state.active].length === 0;
    els.duplicate.disabled = !(sel.nodes.size || sel.strokes.size);
    els.delete.disabled = !count;
    els.selectTool.classList.toggle("active", tool === "select" && !lassoOn); document.getElementById("lassoTool")?.classList.toggle("active", tool === "select" && lassoOn);
    els.connectTool.classList.toggle("active", tool === "connect");
    els.textTool.classList.toggle("active", tool === "text");
    els.board.classList.toggle("connecting", tool === "connect");
    els.board.classList.toggle("highlighting", tool === "highlight");
    els.board.classList.toggle("texting", tool === "text");
    els.board.classList.toggle("placing", tool === "place");
    if (tool !== "place") hidePlaceGhost();
    $$(".palette-item").forEach((b) => b.classList.toggle("armed", tool === "place" && !!placeItem && b.dataset.key === (placeItem.baseKey || itemKey(placeItem))));
    $$(".palette-item[data-type^='highlight-']").forEach((b) => b.classList.toggle("active", tool === "highlight" && b.dataset.type === highlightType));
  }

  function renderAll() {
    applyCanvasSize();
    renderNodes(); renderStrokes(); renderEdges(); renderMeta(); renderStatus();
    $$(".section-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.section === state.active));
  }

  function escapeHtml(value) {
    const div = document.createElement("div"); div.textContent = value; return div.innerHTML;
  }

  function pointerToCanvas(event) {
    const rect = els.board.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / workspace().zoom, y: (event.clientY - rect.top) / workspace().zoom };
  }

  function snapValue(value) { return value; } // snap-to-grid removed

  /* ---------- pointer interactions ---------- */

  // like drawing a line in Word: press = tail, then either drag and release, or release and click again for the head.
  // The arrow previews live while the pointer moves. Esc cancels.
  let arrowDrawing = null;
  function startArrowDraw(item, start) {
    const ws = workspace();
    const straight = /-(right|down|both)$/.test(item.type);
    const base = nodeDefaults(item, 0, 0);
    let node = null, host = null, awaiting = false;
    const update = (e) => {
      const p = pointerToCanvas(e);
      const dx = p.x - start.x, dy = p.y - start.y;
      if (!node && Math.hypot(dx, dy) < 6) return;
      if (!node) {
        pushHistory();
        node = nodeDefaults(item, start.x, start.y);
        ws.nodes.push(node);
        selectOnly("nodes", node.id);
        renderAll();
        host = els.nodeLayer.querySelector(`[data-id="${node.id}"]`);
        if (awaiting) els.modeStatus.textContent = "移動滑鼠預覽箭頭，再點擊放下箭頭（Esc 取消）";
      }
      if (straight) {
        let ang = Math.atan2(dy, dx);
        if (e.shiftKey) ang = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
        const len = Math.max(14, Math.hypot(dx, dy));
        const cx = start.x + Math.cos(ang) * len / 2, cy = start.y + Math.sin(ang) * len / 2;
        let deg = ang * 180 / Math.PI;
        if (item.type.endsWith("-down")) { node.w = base.w; node.h = len; deg -= 90; }
        else { node.w = len; node.h = base.h; }
        deg = Math.round(((deg % 360) + 360) % 360 * 10) / 10;
        node.rot = deg === 0 || deg === 360 ? 0 : deg;
        node.x = cx - node.w / 2; node.y = cy - node.h / 2;
      } else {
        node.w = Math.max(14, Math.abs(dx)); node.h = Math.max(14, Math.abs(dy));
        node.flipX = dx < 0; node.flipY = item.type.endsWith("-wave") ? dy > 0 : dy < 0;
        node.x = Math.min(start.x, p.x); node.y = Math.min(start.y, p.y);
      }
      if (host) { applyGeometry(host, node); fillNodeContent(host, node); }
    };
    const cleanup = () => {
      document.removeEventListener("pointermove", update);
      document.removeEventListener("pointerup", firstUp);
      document.removeEventListener("pointerdown", secondDown, true);
      els.board.classList.remove("arrow-drawing");
      arrowDrawing = null;
    };
    const finish = () => {
      cleanup();
      if (!node) { addNode(item, start.x, start.y, true); return; }
      renderAll(); persist();
    };
    const firstUp = (e) => {
      document.removeEventListener("pointerup", firstUp);
      if (node) { update(e); finish(); return; }
      // 忌出 is a preset: one click drops the standard curved arrow (dragging still draws a custom one)
      if (!straight) { finish(); return; }
      awaiting = true;
      els.modeStatus.textContent = "已定箭尾：移動滑鼠預覽，再點擊放下箭頭（Esc 取消）";
      document.addEventListener("pointerdown", secondDown, true);
    };
    const secondDown = (e) => {
      if (e.button > 0) return;
      e.preventDefault(); e.stopPropagation();
      update(e); finish();
    };
    arrowDrawing = {
      cancel() {
        cleanup();
        if (node) { ws.nodes = ws.nodes.filter((n) => n !== node); history[state.active].pop(); clearSel(); }
        renderAll();
      },
    };
    els.board.classList.add("arrow-drawing");
    hidePlaceGhost();
    document.addEventListener("pointermove", update);
    document.addEventListener("pointerup", firstUp);
  }

  function trackPointer(move, end) {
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

  function onNodePointerDown(event) {
    if (event.target.closest("[contenteditable='true']")) { event.stopPropagation(); return; }
    event.stopPropagation();
    if (event.target.classList.contains("resize-handle") || event.target.classList.contains("rotate-handle")) return;
    const id = event.currentTarget.dataset.id;
    if (tool === "connect") {
      if (!connectStart) {
        connectStart = id; selectOnly("nodes", id); renderAll();
      } else if (connectStart !== id) {
        const exists = workspace().edges.some((e) => e.from === connectStart && e.to === id);
        if (!exists) {
          const fromNode = workspace().nodes.find((node) => node.id === connectStart);
          const toNode = workspace().nodes.find((node) => node.id === id);
          pushHistory(); workspace().edges.push({
            id: uid("edge"), from: connectStart, to: id,
            kind: edgeKindForNodes(fromNode, toNode),
            style: workspace().lineStyle || "straight",
          });
 persist();
        }
        connectStart = null; clearSel(); renderAll();
      }
      return;
    }
    if (tool === "text") setTool("select");
    const clicked = workspace().nodes.find((n) => n.id === id);
    if (sel.edges.size === 1 && !sel.nodes.size && clicked?.type === "chain-star") {
      const edge = workspace().edges.find((e) => sel.edges.has(e.id));
      if (edge?.autoBranch) {
        if (edge.to !== id) { pushHistory(); edge.to = id; persist(); }
        clearSel(); renderAll();
        return;
      }
    }
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
      isSel("nodes", id) ? sel.nodes.delete(id) : sel.nodes.add(id);
      renderAll(); return;
    }
    if (!isSel("nodes", id)) selectOnly("nodes", id);
    renderAll();
    const ws = workspace();
    const moving = new Set(sel.nodes);
    ws.nodes.forEach((n) => { if (n.attachedTo && moving.has(n.attachedTo)) moving.add(n.id); });
    const movingNodes = ws.nodes.filter((n) => moving.has(n.id));
    const movingStrokes = ws.strokes.filter((s) => sel.strokes.has(s.id));
    const origins = new Map(movingNodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    const strokeOrigins = new Map(movingStrokes.map((s) => [s.id, s.points.map((p) => [...p])]));
    const lead = ws.nodes.find((n) => n.id === id);
    const start = pointerToCanvas(event);
    let recorded = false;
    trackPointer((moveEvent) => {
      const point = pointerToCanvas(moveEvent);
      let dx = point.x - start.x, dy = point.y - start.y;
      if (!recorded && Math.hypot(dx, dy) < 2) return;
      if (!recorded) { pushHistory(); recorded = true; }
      const leadOrigin = origins.get(lead.id);
      dx = snapValue(leadOrigin.x + dx) - leadOrigin.x;
      dy = snapValue(leadOrigin.y + dy) - leadOrigin.y;
      movingNodes.forEach((n) => {
        const o = origins.get(n.id);
        n.x = Math.max(0, Math.min(CANVAS_W - n.w, o.x + dx));
        n.y = Math.max(0, Math.min(CANVAS_H - n.h, o.y + dy));
        const host = els.nodeLayer.querySelector(`[data-id="${n.id}"]`);
        if (host) { host.style.left = `${n.x}px`; host.style.top = `${n.y}px`; }
      });
      movingStrokes.forEach((s) => { s.points = strokeOrigins.get(s.id).map(([x, y]) => [x + dx, y + dy]); });
      if (movingStrokes.length) renderStrokes();
      renderEdges();
    }, () => {
      if (recorded) { renderEdges(); persist(); }
      else if (!event.shiftKey && !event.metaKey && !event.ctrlKey) {
        const n = workspace().nodes.find((x) => x.id === id);
        if (n && n.type === "textbox") { renderAll(); startTextEdit(id); return; }
        if (n && state.active === "auspicious" && (n.type === "chain-palace-green" || n.type === "chain-palace-red")) { showPickBubble(n); }
        else if (n && /^free-arrow-(black|red)-/.test(n.type)) { showPickBubble(n); }
      }
      renderStatus();
    });
  }

  function onResizePointerDown(event) {
    event.preventDefault(); event.stopPropagation();
    const host = event.currentTarget.closest(".board-node");
    const cls = event.currentTarget.classList;
    const fromTopLeft = cls.contains("tl");
    const sideOnly = cls.contains("ml") || cls.contains("mr");
    const moveLeftEdge = cls.contains("tl") || cls.contains("ml");
    const node = workspace().nodes.find((n) => n.id === host.dataset.id);
    // keep text that is still being typed when the frame is resized mid-edit
    if (editingId === node.id) { const lbl = host.querySelector(".node-label"); if (lbl) node.label = lbl.innerText.replace(/\n+$/, ""); }
    const start = pointerToCanvas(event);
    const origin = { x: node.x, y: node.y, w: node.w, h: node.h, flipX: !!node.flipX, flipY: !!node.flipY, fs: node.fs || 1 };
    const isArrow = node.type.startsWith("free-arrow-") || node.type === "change-arrow";
    const minW = isArrow ? 14 : (node.type === "chain-star" ? 18 : 24), minH = isArrow ? 14 : 20;
    let recorded = false;
    trackPointer((moveEvent) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const point = pointerToCanvas(moveEvent);
      let dx = point.x - start.x, dy = point.y - start.y;
      if (isCircleType(node.type)) {
        const delta = fromTopLeft ? Math.min(dx, dy) : Math.max(dx, dy);
        const size = Math.max(22, Math.min(180, snapValue(origin.w + (fromTopLeft ? -delta : delta))));
        if (fromTopLeft) { node.x = origin.x + origin.w - size; node.y = origin.y + origin.h - size; }
        node.w = size; node.h = size;
      } else if (node.type.startsWith("free-arrow-")) {
        // free arrows can be dragged past the opposite edge to flip them
        const rawW = moveLeftEdge ? origin.w - dx : origin.w + dx;
        const rawH = sideOnly ? origin.h : (fromTopLeft ? origin.h - dy : origin.h + dy);
        const flipW = rawW < 0, flipH = rawH < 0;
        const w = Math.max(minW, Math.min(420, Math.abs(rawW)));
        const h = Math.max(minH, Math.min(420, Math.abs(rawH)));
        node.flipX = flipW ? !origin.flipX : !!origin.flipX;
        node.flipY = flipH ? !origin.flipY : !!origin.flipY;
        node.x = moveLeftEdge ? (flipW ? origin.x + origin.w : origin.x + origin.w - w) : (flipW ? origin.x - w : origin.x);
        if (sideOnly) node.y = origin.y;
        else node.y = fromTopLeft ? (flipH ? origin.y + origin.h : origin.y + origin.h - h) : (flipH ? origin.y - h : origin.y);
        node.w = w; node.h = h;
        clampNode(node);
      } else if (fromTopLeft) {
        const w = Math.max(minW, Math.min(420, origin.w - dx));
        const h = Math.max(minH, Math.min(320, origin.h - dy));
        node.x = origin.x + origin.w - w; node.y = origin.y + origin.h - h;
        node.w = w; node.h = h;
      } else {
        node.w = Math.max(minW, Math.min(420, snapValue(origin.w + dx)));
        node.h = Math.max(minH, Math.min(320, snapValue(origin.h + dy)));
      }
      // resizing the frame also scales the text inside it
      if (!node.type.startsWith("free-arrow-") && node.type !== "change-arrow" && !node.type.startsWith("highlight-")) {
        const k = isCircleType(node.type) ? node.w / origin.w : node.h / origin.h;
        node.fs = Math.round(origin.fs * k * 1000) / 1000;
        host.style.fontSize = "";
        const base = parseFloat(getComputedStyle(host).fontSize) || 16;
        if (node.fs !== 1) host.style.fontSize = `${base * node.fs}px`;
      }
      applyGeometry(host, node); fillNodeContent(host, node); renderEdges();
    }, () => { if (recorded) persist(); });
  }

  // straight arrows: drag either end freely (length + angle); the other end stays put
  function onEndHandleDown(event) {
    event.preventDefault(); event.stopPropagation();
    const host = event.currentTarget.closest(".board-node");
    const node = workspace().nodes.find((n) => n.id === host.dataset.id);
    const vertical = node.type.endsWith("-down");
    const r = (node.rot || 0) * Math.PI / 180;
    const u = vertical ? { x: -Math.sin(r), y: Math.cos(r) } : { x: Math.cos(r), y: Math.sin(r) };
    const L = vertical ? node.h : node.w;
    const c = { x: node.x + node.w / 2, y: node.y + node.h / 2 };
    const a = { x: c.x - u.x * L / 2, y: c.y - u.y * L / 2 }, b = { x: c.x + u.x * L / 2, y: c.y + u.y * L / 2 };
    const movingB = event.currentTarget.classList.contains("eb");
    const fixed = movingB ? a : b;
    let recorded = false;
    trackPointer((e) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const q = pointerToCanvas(e);
      const start = movingB ? fixed : q, end = movingB ? q : fixed;
      let ang = Math.atan2(end.y - start.y, end.x - start.x);
      if (e.shiftKey) ang = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
      const len = Math.max(14, Math.hypot(end.x - start.x, end.y - start.y));
      const s0 = movingB ? start : { x: end.x - Math.cos(ang) * len, y: end.y - Math.sin(ang) * len };
      const mx = s0.x + Math.cos(ang) * len / 2, my = s0.y + Math.sin(ang) * len / 2;
      let deg = ang * 180 / Math.PI - (vertical ? 90 : 0);
      deg = Math.round((((deg % 360) + 360) % 360) * 10) / 10;
      if (vertical) node.h = len; else node.w = len;
      node.rot = deg === 0 || deg === 360 ? 0 : deg;
      node.x = mx - node.w / 2; node.y = my - node.h / 2;
      applyGeometry(host, node); fillNodeContent(host, node); renderEdges();
    }, () => { if (recorded) persist(); });
  }

  function onRotatePointerDown(event) {
    event.preventDefault(); event.stopPropagation();
    const host = event.currentTarget.closest(".board-node");
    const node = workspace().nodes.find((n) => n.id === host.dataset.id);
    const cx = node.x + node.w / 2, cy = node.y + node.h / 2;
    let recorded = false;
    trackPointer((moveEvent) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const p = pointerToCanvas(moveEvent);
      let deg = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90;
      if (moveEvent.shiftKey) deg = Math.round(deg / 15) * 15;
      else {
        const nearest = Math.round(deg / 45) * 45;
        if (Math.abs(deg - nearest) < 4) deg = nearest;
      }
      deg = ((Math.round(deg) % 360) + 360) % 360;
      node.rot = deg;
      applyGeometry(host, node);
      els.modeStatus.textContent = `旋轉 ${deg}°`;
    }, () => { if (recorded) persist(); renderStatus(); });
  }

  /* ---------- group frame: scale a multi-selection proportionally ---------- */
  function selectionBox() {
    const ws = workspace();
    const ns = ws.nodes.filter((n) => sel.nodes.has(n.id));
    const ss = ws.strokes.filter((st) => sel.strokes.has(st.id));
    if (ns.length + ss.length < 2) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    ns.forEach((n) => { x1 = Math.min(x1, n.x); y1 = Math.min(y1, n.y); x2 = Math.max(x2, n.x + n.w); y2 = Math.max(y2, n.y + n.h); });
    ss.forEach((st) => st.points.forEach(([x, y]) => { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }));
    return { x1, y1, x2, y2, ns, ss };
  }
  function renderGroupFrame() {
    const b = selectionBox();
    if (!b) return;
    const f = document.createElement("div");
    f.className = "group-frame";
    Object.assign(f.style, { left: `${b.x1 - 6}px`, top: `${b.y1 - 6}px`, width: `${b.x2 - b.x1 + 12}px`, height: `${b.y2 - b.y1 + 12}px` });
    f.innerHTML = '<i class="gf-h tl"></i><i class="gf-h tr"></i><i class="gf-h bl"></i><i class="gf-h br"></i>';
    f.querySelectorAll(".gf-h").forEach((h) => h.addEventListener("pointerdown", onGroupScaleDown));
    f.addEventListener("pointerdown", onGroupMoveDown);
    els.nodeLayer.insertBefore(f, els.nodeLayer.firstChild);
  }
  function onGroupMoveDown(event) {
    if (event.button > 0 || event.target.classList.contains("gf-h")) return;
    event.preventDefault(); event.stopPropagation();
    const b = selectionBox(); if (!b) return;
    const start = pointerToCanvas(event);
    const orig = b.ns.map((n) => ({ n, x: n.x, y: n.y }));
    const origS = b.ss.map((st) => ({ st, pts: st.points.map((p) => [...p]) }));
    let recorded = false;
    trackPointer((e) => {
      const p = pointerToCanvas(e);
      let dx = p.x - start.x, dy = p.y - start.y;
      if (!recorded && Math.hypot(dx, dy) < 2) return;
      if (!recorded) { pushHistory(); recorded = true; }
      dx = Math.max(-b.x1, Math.min(CANVAS_W - b.x2, dx)); dy = Math.max(-b.y1, Math.min(CANVAS_H - b.y2, dy));
      orig.forEach((o) => { o.n.x = o.x + dx; o.n.y = o.y + dy; });
      origS.forEach((o) => { o.st.points = o.pts.map(([x, y]) => [x + dx, y + dy]); });
      renderAll();
    }, () => { if (recorded) persist(); renderStatus(); });
  }
  function onGroupScaleDown(event) {
    event.preventDefault(); event.stopPropagation();
    const b = selectionBox(); if (!b) return;
    const cls = event.currentTarget.classList;
    const left = cls.contains("tl") || cls.contains("bl"), top = cls.contains("tl") || cls.contains("tr");
    const ax = left ? b.x2 : b.x1, ay = top ? b.y2 : b.y1; // fixed opposite corner
    const w0 = Math.max(1, b.x2 - b.x1), h0 = Math.max(1, b.y2 - b.y1);
    const orig = b.ns.map((n) => ({ n, x: n.x, y: n.y, w: n.w, h: n.h, fs: n.fs || 1, topLen: n.topLen }));
    const origS = b.ss.map((st) => ({ st, pts: st.points.map((p) => [...p]) }));
    let recorded = false;
    trackPointer((e) => {
      if (!recorded) { pushHistory(); recorded = true; }
      const p = pointerToCanvas(e);
      // project the pointer onto the frame's diagonal so the scale follows the drag smoothly
      const dx0 = (left ? -1 : 1) * w0, dy0 = (top ? -1 : 1) * h0;
      const k = Math.max(0.2, Math.min(5, ((p.x - ax) * dx0 + (p.y - ay) * dy0) / (dx0 * dx0 + dy0 * dy0)));
      const map = (x, y) => [ax + (x - ax) * k, ay + (y - ay) * k];
      orig.forEach((o) => {
        const [nx, ny] = map(o.x, o.y);
        o.n.x = nx; o.n.y = ny; o.n.w = o.w * k; o.n.h = o.h * k; o.n.fs = Math.round(o.fs * k * 1000) / 1000;
        if (o.topLen != null) o.n.topLen = o.topLen * k;
      });
      origS.forEach((o) => { o.st.points = o.pts.map(([x, y]) => map(x, y)); });
      renderAll();
      els.modeStatus.textContent = `縮放 ${Math.round(k * 100)}%`;
    }, () => { if (recorded) persist(); renderStatus(); });
  }

  /* ---------- lasso select ---------- */
  let lassoOn = false;
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function startLasso(event) {
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const base = additive ? { nodes: new Set(sel.nodes), edges: new Set(sel.edges), strokes: new Set(sel.strokes) } : null;
    if (!additive) clearSel();
    const pts = [[pointerToCanvas(event).x, pointerToCanvas(event).y]];
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "lasso-layer"); svg.setAttribute("width", CANVAS_W); svg.setAttribute("height", CANVAS_H);
    const path = document.createElementNS(SVG_NS, "path"); svg.appendChild(path);
    els.nodeLayer.appendChild(svg);
    trackPointer((e) => {
      const p = pointerToCanvas(e); const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last[0], p.y - last[1]) < 3) return;
      pts.push([p.x, p.y]);
      path.setAttribute("d", "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L") + " Z");
    }, () => {
      svg.remove();
      if (pts.length > 2) {
        const next = base || { nodes: new Set(), edges: new Set(), strokes: new Set() };
        const ws = workspace();
        ws.nodes.forEach((n) => { if (pointInPoly(n.x + n.w / 2, n.y + n.h / 2, pts)) next.nodes.add(n.id); });
        ws.strokes.forEach((st) => { if (st.points.some(([x, y]) => pointInPoly(x, y, pts))) next.strokes.add(st.id); });
        ws.edges.forEach((ed) => { if (next.nodes.has(ed.from) && next.nodes.has(ed.to)) next.edges.add(ed.id); });
        sel = next;
      }
      renderAll();
    });
  }

  function startMarquee(event) {
    if (lassoOn) { startLasso(event); return; }
    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const base = additive ? { nodes: new Set(sel.nodes), edges: new Set(sel.edges), strokes: new Set(sel.strokes) } : null;
    if (!additive) clearSel();
    connectStart = null;
    const start = pointerToCanvas(event);
    const box = document.createElement("div");
    box.className = "marquee";
    els.nodeLayer.appendChild(box);
    let moved = false;
    trackPointer((e) => {
      const p = pointerToCanvas(e);
      const x = Math.min(p.x, start.x), y = Math.min(p.y, start.y);
      const w = Math.abs(p.x - start.x), h = Math.abs(p.y - start.y);
      if (w + h > 3) moved = true;
      Object.assign(box.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    }, (e) => {
      box.remove();
      const p = pointerToCanvas(e);
      if (moved) {
        const r = { x1: Math.min(p.x, start.x), y1: Math.min(p.y, start.y), x2: Math.max(p.x, start.x), y2: Math.max(p.y, start.y) };
        const next = base || { nodes: new Set(), edges: new Set(), strokes: new Set() };
        const ws = workspace();
        ws.nodes.forEach((n) => { if (n.x < r.x2 && n.x + n.w > r.x1 && n.y < r.y2 && n.y + n.h > r.y1) next.nodes.add(n.id); });
        ws.strokes.forEach((s) => { if (s.points.some(([x, y]) => x >= r.x1 && x <= r.x2 && y >= r.y1 && y <= r.y2)) next.strokes.add(s.id); });
        ws.edges.forEach((ed) => { if (next.nodes.has(ed.from) && next.nodes.has(ed.to)) next.edges.add(ed.id); });
        sel = next;
      }
      renderAll();
    });
  }

  /* ---------- text tool ---------- */

  function startTextEdit(id) {
    const host = els.nodeLayer.querySelector(`[data-id="${id}"]`);
    const node = workspace().nodes.find((n) => n.id === id);
    if (!host || !node) return;
    editingId = id;
    const label = host.querySelector(".node-label");
    const before = node.label;
    host.classList.add("editing");
    label.contentEditable = "true";
    label.focus();
    const range = document.createRange(); range.selectNodeContents(label);
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(range);
    const finish = () => {
      label.removeEventListener("blur", finish);
      label.contentEditable = "false";
      editingId = null;
      const text = label.innerText.replace(/\n+$/, "");
      const ws = workspace();
      if (!text.trim()) {
        ws.nodes = ws.nodes.filter((n) => n.id !== id); clearSel();
      } else if (text !== before) {
        node.label = text;
        node.h = Math.max(node.h, Math.ceil(label.scrollHeight) + 4);
      }
      renderAll(); persist();
    };
    label.addEventListener("blur", finish);
    label.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); label.blur(); }
    });
  }

  function addTextBoxAt(point) {
    const ws = workspace();
    pushHistory();
    const node = nodeDefaults({ type: "textbox", label: "" }, point.x, point.y - 15);
    if (window.__textColor && window.__textColor() !== "#111111") node.color = window.__textColor();
    clampNode(node);
    ws.nodes.push(node);
    selectOnly("nodes", node.id);
    setTool("select");
    startTextEdit(node.id);
  }

  /* ---------- commands ---------- */

  function setTool(next) {
    tool = next; connectStart = null; renderAll();
  }

  function deleteSelected() {
    if (!selCount()) return;
    pushHistory();
    const ws = workspace();
    const doomed = new Set(sel.nodes);
    ws.nodes.forEach((n) => { if (n.attachedTo && doomed.has(n.attachedTo)) doomed.add(n.id); });
    ws.edges.forEach((e) => {
      if (e.autoBranch && sel.edges.has(e.id)) { const from = ws.nodes.find((n) => n.id === e.from); if (from) from.autoEdgeOff = true; }
    });
    ws.nodes = ws.nodes.filter((n) => !doomed.has(n.id));
    ws.nodes.forEach((n) => { if (n.attachedTo && !ws.nodes.some((p) => p.id === n.attachedTo)) delete n.attachedTo; });
    ws.edges = ws.edges.filter((e) => !sel.edges.has(e.id) && !doomed.has(e.from) && !doomed.has(e.to));
    ws.strokes = ws.strokes.filter((s) => !sel.strokes.has(s.id));
    syncAutoBranchEdges();
    clearSel(); renderAll(); persist();
  }

  function copySelected() {
    const ws = workspace();
    if (!sel.nodes.size && !sel.strokes.size) return false;
    const ids = new Set(sel.nodes);
    ws.nodes.forEach((n) => { if (n.attachedTo && ids.has(n.attachedTo)) ids.add(n.id); });
    clipboard = {
      nodes: safeClone(ws.nodes.filter((n) => ids.has(n.id))),
      edges: safeClone(ws.edges.filter((e) => !e.autoBranch && ids.has(e.from) && ids.has(e.to))),
      strokes: safeClone(ws.strokes.filter((s) => sel.strokes.has(s.id))),
    };
    pasteCount = 0;
    return true;
  }

  function paste() {
    if (!clipboard) return;
    const ws = workspace();
    pasteCount += 1;
    const off = 24 * pasteCount;
    pushHistory();
    const map = new Map();
    clipboard.nodes.forEach((n) => map.set(n.id, uid("node")));
    const nodes = clipboard.nodes.map((n) => {
      const copy = { ...safeClone(n), id: map.get(n.id), x: n.x + off, y: n.y + off };
      if (copy.attachedTo) { if (map.has(copy.attachedTo)) copy.attachedTo = map.get(copy.attachedTo); else delete copy.attachedTo; }
      clampNode(copy);
      return copy;
    });
    const edges = clipboard.edges.map((e) => ({ ...safeClone(e), id: uid("edge"), from: map.get(e.from), to: map.get(e.to) }));
    const strokes = clipboard.strokes.map((s) => ({ ...safeClone(s), id: uid("stroke"), points: s.points.map(([x, y]) => [x + off, y + off]) }));
    ws.nodes.push(...nodes); ws.edges.push(...edges); ws.strokes.push(...strokes);
    syncAutoBranchEdges();
    sel = { nodes: new Set(nodes.map((n) => n.id)), edges: new Set(edges.map((e) => e.id)), strokes: new Set(strokes.map((s) => s.id)) };
    renderAll(); persist();
  }

  function duplicateSelected() {
    const saved = clipboard, savedCount = pasteCount;
    if (!copySelected()) return;
    paste();
    clipboard = saved; pasteCount = savedCount;
  }

  function selectAll() {
    const ws = workspace();
    sel = { nodes: new Set(ws.nodes.map((n) => n.id)), edges: new Set(ws.edges.map((e) => e.id)), strokes: new Set(ws.strokes.map((s) => s.id)) };
    renderAll();
  }

  /** 月／日直寫高度 + 若過高則縮小字級，保留中宮上下空白 */
  function fitCenterColumn() {
    const box = document.querySelector(".ziwei-center");
    const left = document.querySelector(".center-left");
    if (!box || !left || state.active !== "ziwei") return;
    const applyCharLens = () => {
      ["month", "day"].forEach((field) => {
        const sel = $(`select[data-chart-field="${field}"]`);
        if (!sel) return;
        const len = Math.max(1, Array.from(sel.value || "").length);
        sel.style.setProperty("--char-len", String(len));
      });
    };
    let fs = 22;
    box.style.setProperty("--center-fs", `${fs}px`);
    applyCharLens();
    const pad = 72; // 上下留白，中線也不頂格
    for (let i = 0; i < 10; i++) {
      const avail = box.clientHeight - pad;
      if (avail <= 0 || left.scrollHeight <= avail) break;
      fs -= 1;
      if (fs < 14) break;
      box.style.setProperty("--center-fs", `${fs}px`);
      applyCharLens();
    }
  }

  // "100%" = the whole sheet fits in the viewport; the label is relative to that fit
  let zoomFit = 0;
  const ZIWEI_FIT_BOOST = 1.75; // 預設把命盤框再放大，更貼螢幕
  function fitScale() {
    const vw = els.viewport.clientWidth - 24, vh = els.viewport.clientHeight - 32;
    if (vw <= 0 || vh <= 0) return 1;
    if (state.active !== "ziwei") return vw / CANVAS_W; // free canvas: 100% = fill the width
    return Math.min(vw / CANVAS_W, vh / CANVAS_H) * ZIWEI_FIT_BOOST;
  }
  const VIEW_FOCUS = { x: 500, y: 620 }; // 中宮附近為預設視覺中心

  function setZoom(value, shouldPersist = true) {
    const ws = workspace();
    const fit = fitScale(); zoomFit = fit;
    ws.zoom = Math.min(fit * 3, Math.max(fit * .35, Math.round(value * 1000) / 1000));
    els.board.style.transform = `scale(${ws.zoom})`;
    els.sizer.style.width = `${CANVAS_W * ws.zoom}px`; els.sizer.style.height = `${CANVAS_H * ws.zoom}px`;
    els.zoomLabel.textContent = `${Math.round(ws.zoom / fit * 100)}%`;
    if (shouldPersist) persist();
  }

  function stepZoom(delta) {
    const fit = fitScale();
    const rel = Math.round(workspace().zoom / fit * 10) / 10;
    setZoom(fit * Math.max(.4, rel + delta));
  }

  // every page opens with the whole sheet visible (= 100%)
  function fitZiweiFrame() {
    applyCanvasSize();
    els.sizer.style.transition = "none";
    if (state.active !== "ziwei") {
      setZoom(fitScale()); void els.sizer.offsetWidth;
      els.viewport.scrollTo({ left: 0, top: 0 });
      requestAnimationFrame(() => { els.sizer.style.transition = ""; });
      return;
    }
    setZoom(fitScale());
    void els.sizer.offsetWidth;
    const z = workspace().zoom;
    els.viewport.scrollTo({
      left: Math.max(0, els.sizer.offsetLeft + VIEW_FOCUS.x * z - els.viewport.clientWidth / 2),
      top: Math.max(0, els.sizer.offsetTop + VIEW_FOCUS.y * z - els.viewport.clientHeight / 2),
    });
    requestAnimationFrame(() => { els.sizer.style.transition = ""; });
  }

  function switchSection(section) {
    if (!SECTION_NAMES[section] || section === state.active) return;
    state.active = section; clearSel(); connectStart = null; tool = "select";
    els.search.value = ""; renderPalette(); renderAll(); persist();
    fitZiweiFrame();
  }

  function boardHasContent() {
    const ws = workspace();
    if (ws.nodes.length || ws.edges.length || ws.strokes.length || ws.meta.name) return true;
    const cm = ws.chartMeta || {};
    if (Object.entries(cm).some(([k, v]) => k !== "cells" && typeof v === "string" && v)) return true;
    return Object.values(cm.cells || {}).some((c) => Object.values(c || {}).some((v) => v));
  }

  function clearBoard() {
    pushHistory(); state.workspaces[state.active] = blankWorkspace(); clearSel(); connectStart = null;
    renderAll(); fitZiweiFrame(); persist();
  }

  function closeNewBoardPop() { document.getElementById("newBoardPop")?.remove(); }

  // eraser: wipe everything on the board (keeps homework name/date and record link), after asking
  function clearAllPrompt() {
    if (document.getElementById("newBoardPop")) { closeNewBoardPop(); return; }
    const ws = workspace();
    const cm = ws.chartMeta || {};
    const chartHas = Object.entries(cm).some(([k, v]) => k !== "cells" && typeof v === "string" && v) || Object.values(cm.cells || {}).some((c) => Object.values(c || {}).some((v) => v));
    if (!ws.nodes.length && !ws.edges.length && !ws.strokes.length && !chartHas) { showToast("畫布仍是空白的"); return; }
    const btn = document.getElementById("clearBoardBtn");
    const r = btn.getBoundingClientRect();
    const pop = document.createElement("div");
    pop.id = "newBoardPop"; pop.className = "newboard-pop"; pop.setAttribute("role", "dialog");
    pop.innerHTML = `<p>確定清除畫布上所有內容嗎？<br><small>作業名稱和日期會保留；清除後可按 ↶ 復原。</small></p><div class="newboard-pop-actions"><button data-act="wipe" class="danger-btn">是</button><button data-act="cancel" class="ghost-btn">否</button></div>`;
    document.body.appendChild(pop);
    const w = pop.offsetWidth;
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    pop.style.top = `${r.bottom + 8}px`;
    pop.style.setProperty("--arrow-x", `${r.left + r.width / 2 - parseFloat(pop.style.left)}px`);
    pop.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (!act) return;
      closeNewBoardPop();
      if (act === "wipe") {
        pushHistory();
        const cur = workspace();
        cur.nodes = []; cur.edges = []; cur.strokes = []; cur.chartMeta = defaultChartMeta();
        clearSel(); connectStart = null; renderAll(); fitZiweiFrame(); persist();
      }
    });
    setTimeout(() => {
      const away = (e) => {
        if (!document.getElementById("newBoardPop")) { document.removeEventListener("pointerdown", away, true); return; }
        if (e.target.closest("#newBoardPop, #newBoardBtn, #clearBoardBtn")) return;
        closeNewBoardPop(); document.removeEventListener("pointerdown", away, true);
      };
      document.addEventListener("pointerdown", away, true);
    }, 0);
  }

  // small pop-up just below the 新增版面 button asking whether the work has been saved
  function newBoard() {
    if (!boardHasContent()) { clearBoard(); return; }
    if (document.getElementById("newBoardPop")) { closeNewBoardPop(); return; }
    const btn = document.getElementById("newBoardBtn");
    const r = btn.getBoundingClientRect();
    const pop = document.createElement("div");
    pop.id = "newBoardPop"; pop.className = "newboard-pop"; pop.setAttribute("role", "dialog");
    pop.innerHTML = `<p>畫布上已有內容。<br>你確定已經儲存這份作業嗎？</p><div class="newboard-pop-actions"><button data-act="clear" class="primary-btn">是</button><button data-act="cancel" class="ghost-btn">否</button></div>`;
    document.body.appendChild(pop);
    const w = pop.offsetWidth;
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    pop.style.top = `${r.bottom + 8}px`;
    pop.style.setProperty("--arrow-x", `${r.left + r.width / 2 - parseFloat(pop.style.left)}px`);
    pop.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (!act) return;
      closeNewBoardPop();
      if (act === "save") { saveRecord(); clearBoard(); }
      if (act === "clear") clearBoard();
    });
    setTimeout(() => {
      const away = (e) => {
        if (!document.getElementById("newBoardPop")) { document.removeEventListener("pointerdown", away, true); return; }
        if (e.target.closest("#newBoardPop, #newBoardBtn, #clearBoardBtn")) return;
        closeNewBoardPop(); document.removeEventListener("pointerdown", away, true);
      };
      document.addEventListener("pointerdown", away, true);
    }, 0);
  }

  function saveRecord() {
    const ws = workspace();
    if (!ws.nodes.length && !ws.strokes.length && !(ws.meta.name || "").trim()) { showToast("畫布仍是空白的"); return; }
    ws.meta.date = todayString();
    const fallback = `${SECTION_NAMES[state.active]} ${ws.meta.date}`;
    const name = (ws.meta.name || fallback).trim();
    // the same board updates its own record; a new board (or one never saved) creates a new record
    const existing = ws.meta.recordId && state.records.find((r) => r.id === ws.meta.recordId && r.section === state.active);
    if (existing) {
      Object.assign(existing, { name, date: ws.meta.date, savedAt: new Date().toISOString(), workspace: safeClone(ws) });
      state.records = [existing, ...state.records.filter((r) => r !== existing)];
    } else {
      ws.meta.recordId = uid("record");
      const record = { id: ws.meta.recordId, section: state.active, name, date: ws.meta.date, savedAt: new Date().toISOString(), workspace: safeClone(ws) };
      state.records.unshift(record);
    }
    persist(); renderMeta();
  }

  function renderRecords() {
    els.recordList.innerHTML = "";
    if (!state.records.length) {
      els.recordList.innerHTML = '<div class="record-empty">尚未有練習紀錄。完成第一份作業後存入這裡吧。</div>';
      return;
    }
    state.records.forEach((record) => {
      const card = document.createElement("article"); card.className = "record-card";
      const count = record.workspace?.nodes?.length || 0;
      card.innerHTML = `<div><h3>${escapeHtml(record.name)}</h3><p>${escapeHtml(SECTION_NAMES[record.section] || record.section)} · ${escapeHtml(record.date)} · ${count} 個元素</p></div><div class="record-actions"><button data-load>載入</button><button data-remove class="remove">刪除</button></div>`;
      card.querySelector("[data-load]").addEventListener("click", () => {
        if (!window.confirm(`載入「${record.name}」？這會取代該區目前的畫布。`)) return;
        state.active = record.section; state.workspaces[record.section] = normalizeWorkspace(safeClone(record.workspace), blankWorkspace());
        state.workspaces[record.section].meta = { ...(state.workspaces[record.section].meta || {}), recordId: record.id };
        history[record.section] = []; future[record.section] = []; clearSel(); connectStart = null;
        renderPalette(); renderAll(); persist(); els.recordsDialog.close(); fitZiweiFrame();
      });
      card.querySelector("[data-remove]").addEventListener("click", () => {
        if (!window.confirm(`刪除「${record.name}」？`)) return;
        state.records = state.records.filter((r) => r.id !== record.id); persist(); renderRecords(); renderMeta();
      });
      els.recordList.appendChild(card);
    });
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ app: "紫微排盤練習板", version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = `飛星排盤練習備份_${todayString()}.json`; link.click(); URL.revokeObjectURL(url);

  }

  async function importBackup(file) {
    try {
      const parsed = JSON.parse(await file.text()); const data = parsed.data || parsed;
      if (!data.workspaces?.ziwei || !data.workspaces?.auspicious || !data.workspaces?.inauspicious) throw new Error("Invalid backup");
      if (!window.confirm("匯入備份會取代目前所有畫布及練習紀錄，是否繼續？")) return;
      const base = defaultState();
      state = {
        ...base, ...data,
        workspaces: {
          ziwei: normalizeWorkspace(data.workspaces?.ziwei, base.workspaces.ziwei),
          auspicious: normalizeWorkspace(data.workspaces?.auspicious, base.workspaces.auspicious),
          inauspicious: normalizeWorkspace(data.workspaces?.inauspicious, base.workspaces.inauspicious),
        },
      };
      clearSel(); connectStart = null;
      history = { ziwei: [], auspicious: [], inauspicious: [] }; future = { ziwei: [], auspicious: [], inauspicious: [] };
      renderPalette(); renderAll(); persist(); els.recordsDialog.close();
    } catch { showToast("這不是有效的練習板備份"); }
  }

  function toggleComplete() {
    const today = todayString(); const index = state.completedDates.indexOf(today);
    if (index >= 0) state.completedDates.splice(index, 1); else state.completedDates.push(today);
    persist(); renderMeta();
  }

  function clearStemDrop() { $$(".ziwei-cell.stem-drop").forEach((c) => c.classList.remove("stem-drop")); }

  /* ---------- wiring ---------- */

  $$(".section-tab").forEach((tab) => tab.addEventListener("click", () => switchSection(tab.dataset.section)));
  els.search.addEventListener("input", renderPalette);
  $("#collapsePalette").addEventListener("click", () => {
    { state.paletteCollapsed = !state.paletteCollapsed; els.layout.classList.toggle("palette-collapsed", state.paletteCollapsed); persist(); }
  });
  $("#addTextBtn").addEventListener("click", () => { pendingCustomPosition = null; els.textInput.value = ""; els.textDialog.showModal(); setTimeout(() => els.textInput.focus(), 40); });
  $("#textForm").addEventListener("submit", (event) => {
    if (event.submitter?.value === "cancel") return;
    event.preventDefault(); addCustomText(els.textInput.value, pendingCustomPosition); els.textDialog.close();
  });
  els.name.addEventListener("input", () => { workspace().meta.name = els.name.value; syncSheetTitle(); persist(); });
  const lassoBtn = document.getElementById("lassoTool");
  const syncLasso = () => { lassoBtn?.classList.toggle("active", lassoOn); els.selectTool.classList.toggle("active", tool === "select" && !lassoOn); };
  els.selectTool.addEventListener("click", () => { lassoOn = false; setTool("select"); syncLasso(); });
  lassoBtn?.addEventListener("click", () => { lassoOn = !lassoOn; setTool("select"); syncLasso(); });
  els.connectTool.addEventListener("click", () => setTool("connect"));
  els.textTool.addEventListener("click", () => setTool(tool === "text" ? "select" : "text"));
  $$("[data-line-kind]").forEach((button) => button.addEventListener("click", () => {
    workspace().lineKind = button.dataset.lineKind; setTool("connect"); persist();
  }));
  $$("[data-line-style]").forEach((button) => button.addEventListener("click", () => {
    workspace().lineStyle = button.dataset.lineStyle; setTool("connect"); persist();
  }));
  els.ziweiFrame.addEventListener("dblclick", (event) => {
    const slot = event.target.closest("[data-stem-slot]");
    if (!slot) return;
    event.stopPropagation();
    const key = slot.closest(".ziwei-cell[data-cell]").dataset.cell;
    if (!workspace().chartMeta.cells[key].stem) return;
    pushHistory(); workspace().chartMeta.cells[key].stem = ""; renderMeta(); persist();
  });
  els.ziweiFrame.addEventListener("input", (event) => {
    const input = event.target;
    if (input.matches("[data-chart-field]")) {
      if (input.value === "-") { input.value = ""; }
      input.classList.toggle("is-empty", !input.value);
      workspace().chartMeta[input.dataset.chartField] = input.value;
      fitCenterColumn();
      persist();
      return;
    }
    if (input.matches("[data-cell-field]")) {
      const cell = input.closest(".ziwei-cell[data-cell]");
      workspace().chartMeta.cells[cell.dataset.cell][input.dataset.cellField] = input.value; persist();
    }
  });
  els.ziweiFrame.addEventListener("change", (event) => {
    if (!event.target.matches("[data-chart-field]")) return;
    event.target.classList.toggle("is-empty", !event.target.value);
    fitCenterColumn();
  });
  els.undo.addEventListener("click", undo); els.redo.addEventListener("click", redo);
  els.duplicate.addEventListener("click", duplicateSelected); els.delete.addEventListener("click", deleteSelected);
  els.snap.addEventListener("change", () => { workspace().snap = els.snap.checked; persist(); });
  $("#zoomOutBtn").addEventListener("click", () => stepZoom(-.1));
  $("#zoomInBtn").addEventListener("click", () => stepZoom(.1));
  els.zoomLabel.addEventListener("click", () => fitZiweiFrame());
  let resizeT = 0;
  window.addEventListener("resize", () => {
    fitCenterColumn();
    if (!zoomFit) return;
    const z0 = workspace().zoom, vp = els.viewport;
    const fx = (vp.scrollLeft + vp.clientWidth / 2 - els.sizer.offsetLeft) / z0, fy = (vp.scrollTop + vp.clientHeight / 2 - els.sizer.offsetTop) / z0;
    els.sizer.style.transition = "none";
    setZoom(z0 / zoomFit * fitScale(), false);
    void els.sizer.offsetWidth;
    const z = workspace().zoom;
    vp.scrollTo({ left: Math.max(0, els.sizer.offsetLeft + fx * z - vp.clientWidth / 2), top: Math.max(0, els.sizer.offsetTop + fy * z - vp.clientHeight / 2) });
    clearTimeout(resizeT); resizeT = setTimeout(() => { els.sizer.style.transition = ""; persist(); }, 200);
  });
  $("#newBoardBtn").addEventListener("click", newBoard); $("#clearBoardBtn").addEventListener("click", clearAllPrompt); $("#saveRecordBtn").addEventListener("click", saveRecord);
  $("#recordsBtn").addEventListener("click", () => { renderRecords(); els.recordsDialog.showModal(); });
  $("#exportBackupBtn").addEventListener("click", exportBackup);
  $("#importBackupInput").addEventListener("change", (event) => { if (event.target.files[0]) importBackup(event.target.files[0]); event.target.value = ""; });
  $("#helpBtn").addEventListener("click", () => els.helpDialog.showModal());
  $$(".dialog-close").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
  els.complete.addEventListener("click", toggleComplete);

  els.board.addEventListener("dragover", (event) => {
    if (!event.dataTransfer.types.includes("application/x-board-element")) return;
    event.preventDefault(); event.dataTransfer.dropEffect = "copy";
    if (state.active === "ziwei" && draggingItem && stems.includes(draggingItem.label)) {
      const cell = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.matches(".ziwei-cell[data-cell]"));
      $$(".ziwei-cell").forEach((c) => c.classList.toggle("stem-drop", c === cell));
    }
  });
  els.board.addEventListener("drop", (event) => {
    event.preventDefault(); clearStemDrop();
    let item;
    try { item = JSON.parse(event.dataTransfer.getData("application/x-board-element")); } catch { return; }
    const cell = state.active === "ziwei" && stems.includes(item.label) ? document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.matches(".ziwei-cell[data-cell]")) : null;
    if (cell) {
      pushHistory();
      workspace().chartMeta.cells[cell.dataset.cell].stem = item.label;
      renderMeta(); persist(); return;
    }
    const p = pointerToCanvas(event);
    addNode(item, p.x, p.y, true);
  });

  els.board.addEventListener("pointermove", updatePlaceGhost);

  // screenshot mode: hide input frames, placeholders, handles and selection for a clean chart
  function setCleanView(on) {
    const panel = $(".board-panel");
    panel.classList.toggle("clean-view", on);
    $("#cleanViewBtn").classList.toggle("active", on);
    $("#cleanViewBtn").setAttribute("aria-pressed", on ? "true" : "false");
    if (on) {
      document.activeElement?.blur?.();
      if (tool !== "select") setTool("select");
      clearSel(); renderAll();
      $$(".ziwei-frame select").forEach((sel) => sel.classList.toggle("is-empty", !sel.value));
    }
  }
  $("#cleanViewBtn").addEventListener("click", () => setCleanView(!$(".board-panel").classList.contains("clean-view")));
  document.getElementById("autoArrowToggle").addEventListener("change", (e) => { state.autoArrows = e.target.checked; persist(); });
  els.board.addEventListener("pointerleave", hidePlaceGhost);

  // highlighter + text tool take over every press on the canvas
  els.board.addEventListener("pointerdown", (event) => {
    if (event.button > 0) return;
    if (tool === "place" && placeItem) {
      if (event.target.closest("input, select, [contenteditable='true']")) return;
      event.preventDefault(); event.stopPropagation();
      const item = placeItem; placeItem = null; tool = "select";
      const cell = state.active === "ziwei" && stems.includes(item.label) ? document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.matches(".ziwei-cell[data-cell]")) : null;
      if (cell) {
        pushHistory();
        workspace().chartMeta.cells[cell.dataset.cell].stem = item.label;
        renderAll(); persist(); return;
      }
      const p = pointerToCanvas(event);
      if (item.type.startsWith("free-arrow-")) { startArrowDraw(item, p); return; }
      addNode(item, p.x, p.y, true);
      return;
    }
    if (tool === "text") {
      if (event.target.closest("[contenteditable='true']")) return;
      if (event.target.closest("input, select, [data-stem-slot]")) return;
      event.preventDefault(); event.stopPropagation();
      addTextBoxAt(pointerToCanvas(event));
      return;
    }
    if (tool !== "highlight") return;
    event.preventDefault(); event.stopPropagation();
    const ws = workspace();
    const stroke = { id: uid("stroke"), type: highlightType, width: 18, points: [] };
    const addPoint = (e) => { const p = pointerToCanvas(e); stroke.points.push([Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]); };
    addPoint(event);
    pushHistory();
    ws.strokes.push(stroke);
    renderStrokes();
    trackPointer((e) => { addPoint(e); els.strokeGroup.lastChild?.setAttribute("d", strokePath(stroke.points)); }, () => { renderStatus(); renderNodes(); persist(); });
  }, true);

  // empty-area press in select mode → marquee
  els.board.addEventListener("pointerdown", (event) => {
    if (event.button > 0) return;
    const t = event.target;
    if (t.closest(".board-node") || t.closest("input, select, button, [data-stem-slot]")) return;
    const emptyArea = t === els.board || t.classList.contains("node-layer") || t.classList.contains("edge-layer") || t.closest(".ziwei-frame");
    if (!emptyArea) return;
    if (tool === "connect") { connectStart = null; clearSel(); renderAll(); return; }
    if (tool !== "select") return;
    startMarquee(event);
  });
  els.board.addEventListener("dblclick", (event) => {
    if (tool !== "select" || event.target.closest(".board-node") || event.target.closest("input, select")) return;
    addTextBoxAt(pointerToCanvas(event));
  });

  document.addEventListener("keydown", (event) => {
    const active = document.activeElement;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(active?.tagName) || active?.isContentEditable || document.querySelector("dialog[open]")) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); return; }
    if (mod && key === "d") { event.preventDefault(); duplicateSelected(); return; }
    if (mod && key === "c") { if (copySelected()) { event.preventDefault(); showToast(`已複製 ${clipboard.nodes.length + clipboard.strokes.length} 項`); } return; }
    if (mod && key === "v") { if (clipboard) { event.preventDefault(); paste(); } return; }
    if (mod && key === "a") { event.preventDefault(); selectAll(); return; }
    if (mod) return;
    if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); deleteSelected(); return; }
    if (key === "v") setTool("select");
    if (key === "t") setTool("text");
    if (event.key === "Escape" && document.getElementById("newBoardPop")) { closeNewBoardPop(); return; }
    if (event.key === "Escape" && $(".board-panel").classList.contains("clean-view")) { setCleanView(false); return; }
    if (event.key === "Escape") { if (arrowDrawing) { arrowDrawing.cancel(); return; } clearSel(); connectStart = null; setTool("select"); }
  });

  const fillSelect = (field, values, placeholder = "") => {
    const select = $(`select[data-chart-field="${field}"]`);
    if (!select) return;
    select.innerHTML = "";
    select.add(new Option(placeholder, ""));
    values.forEach((v) => select.add(new Option(v, v)));
  };
  fillSelect("yearStem", stems, "");
  fillSelect("yearBranch", branches, "");
  fillSelect("month", MONTHS, "");
  fillSelect("day", DAYS, "");
  fillSelect("hour", branches, "");

  if (state.paletteCollapsed) els.layout.classList.add("palette-collapsed");
  const applyBars = () => {
    const panel = $(".board-panel");
    state.barsCollapsed = false; // the ▴ button now folds the title bar, not the tool bar
    panel.classList.remove("bars-collapsed");
    const btn = $("#toggleBarsBtn");
    btn.textContent = state.headerFolded ? "▾" : "▴";
    btn.title = state.headerFolded ? "展開標題列" : "收起標題列";
  };
  applyBars();
  requestAnimationFrame(fitZiweiFrame);
  window.addEventListener("load", () => setTimeout(fitZiweiFrame, 60));
  $("#toggleBarsBtn").addEventListener("click", () => { state.headerFolded = !state.headerFolded; applyHeaderFold(); applyBars(); persist(); });
  // double-click the top header to fold it away (more room for the sheet); click the thin strip to unfold
  const topbar = $(".topbar");
  const applyHeaderFold = () => {
    document.querySelector(".app-shell").classList.toggle("header-folded", !!state.headerFolded);
    topbar.title = state.headerFolded ? "按一下展開頂部" : "雙擊空白處可收起頂部";
    if (zoomFit) setZoom(workspace().zoom / zoomFit * fitScale(), false);
    if (typeof applyBars === "function") applyBars();
  };
  topbar.addEventListener("dblclick", (e) => {
    if (state.headerFolded || e.target.closest("button, input, select, a")) return;
    state.headerFolded = true; applyHeaderFold(); persist();
  });
  topbar.addEventListener("click", () => {
    if (!state.headerFolded) return;
    state.headerFolded = false; applyHeaderFold(); persist();
  });
  renderPalette(); renderAll();
  applyHeaderFold();
  let textColor = "#111111";
  window.__setTextColor = (c) => {
    textColor = c;
    document.querySelectorAll("#textColors [data-color]").forEach((b) => b.classList.toggle("active", b.dataset.color === c));
    const ws = workspace();
    const boxes = ws.nodes.filter((n) => sel.nodes.has(n.id) && n.type === "textbox");
    if (boxes.length) { pushHistory(); boxes.forEach((n) => { n.color = c; }); renderAll(); persist(); }
  };
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || editingId || e.target.closest("input, textarea, select, [contenteditable=true]")) return;
    const ws = workspace();
    const ids = [...sel.nodes];
    const n = ids.length === 1 && ws.nodes.find((x) => x.id === ids[0]);
    if (n && n.type === "textbox") { e.preventDefault(); startTextEdit(n.id); }
  });
  window.__textColor = () => textColor;
  const bgSel = document.getElementById("bgPattern");
  const applyBg = () => { const v = state.bgPattern || "none"; els.board.dataset.bg = v; if (bgSel) bgSel.value = v; };
  if (bgSel) bgSel.addEventListener("change", () => { state.bgPattern = bgSel.value; applyBg(); persist(); });
  applyBg();
  // full-screen sheet: hides title bar and element panel, shows the whole sheet
  function showWholeSheet() {
    els.sizer.style.transition = "none";
    setZoom(fitScale() / ZIWEI_FIT_BOOST, false);
    void els.sizer.offsetWidth;
    const z = workspace().zoom, vp = els.viewport;
    vp.scrollTo({ left: Math.max(0, els.sizer.offsetLeft + CANVAS_W * z / 2 - vp.clientWidth / 2), top: Math.max(0, els.sizer.offsetTop + CANVAS_H * z / 2 - vp.clientHeight / 2) });
    requestAnimationFrame(() => { els.sizer.style.transition = ""; });
  }
  const shell = document.querySelector(".app-shell");
  const fullBtn = document.getElementById("fullSheetBtn");
  function setFullSheet(on) {
    shell.classList.toggle("sheet-full", on);
    fullBtn.setAttribute("aria-pressed", on ? "true" : "false");
    fullBtn.classList.toggle("active", on);
    if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    requestAnimationFrame(() => requestAnimationFrame(() => { if (on) showWholeSheet(); else fitZiweiFrame(); }));
  }
  fullBtn.addEventListener("click", () => setFullSheet(!shell.classList.contains("sheet-full")));
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && shell.classList.contains("sheet-full")) setFullSheet(false);
    else if (document.fullscreenElement) setTimeout(showWholeSheet, 60);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && shell.classList.contains("sheet-full") && !document.fullscreenElement) setFullSheet(false); });
})();

;(() => {
  const wrap = document.getElementById("textColors");
  if (!wrap) return;
  wrap.addEventListener("click", (e) => {
    const b = e.target.closest("[data-color]"); if (!b) return;
    window.__setTextColor && window.__setTextColor(b.dataset.color);
    const dot = document.querySelector("#textColorBtn i"); if (dot) dot.style.background = b.dataset.color;
    wrap.classList.remove("open");
  });
  const trig = document.getElementById("textColorBtn");
  trig && trig.addEventListener("click", (e) => { e.stopPropagation(); wrap.classList.toggle("open"); });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".color-picker")) wrap.classList.remove("open"); });
})();


;(() => {
  // the element palette can be dragged anywhere by its title; ↺ (or a refresh) puts it back
  const panel = document.querySelector(".palette-panel");
  const head = panel && panel.querySelector(".palette-head");
  const dock = document.getElementById("paletteDock");
  const layout = document.querySelector(".workspace-layout");
  if (!panel || !head || !dock || !layout) return;
  head.style.cursor = "move";
  panel.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button, input, select, textarea, label, a, .palette-item, [draggable='true']")) return;
    const t = e.target; if (t.clientWidth && e.offsetX > t.clientWidth) return; // scrollbar

    e.preventDefault();
    const r = panel.getBoundingClientRect();
    const ox = e.clientX - r.left, oy = e.clientY - r.top;
    let floated = panel.classList.contains("floating");
    const move = (ev) => {
      if (!floated) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return;
        floated = true;
        panel.style.width = `${r.width}px`; panel.style.height = `${Math.min(r.height, Math.round(window.innerHeight * 0.8))}px`;
        panel.classList.add("floating"); layout.classList.add("palette-floating"); dock.hidden = false; window.dispatchEvent(new Event("resize"));
      }
      const x = Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - ox));
      const y = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - oy));
      panel.style.left = `${x}px`; panel.style.top = `${y}px`;
    };
    const up = () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); };
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
  });
  dock.addEventListener("click", () => {
    panel.classList.remove("floating"); layout.classList.remove("palette-floating");
    ["left", "top", "width", "height"].forEach((k) => { panel.style[k] = ""; });
    dock.hidden = true; window.dispatchEvent(new Event("resize"));
  });
})();
