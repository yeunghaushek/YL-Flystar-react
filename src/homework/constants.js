export const STORAGE_KEY = "ziwei-homework-board-v2";

/** 無 sheet：畫布；框 860×1040，左右留 40；上方多留標題與命盤頂線距離 */
export const ZIWEI_FRAME = { left: 40, top: 72, w: 860, h: 1040 };
export const CANVAS_ZIWEI = { w: 940, h: ZIWEI_FRAME.top + ZIWEI_FRAME.h + 40 };
export const CANVAS_FREE = { w: 1600, h: 1200 };
/** 100% = 完整命盤入鏡 */
export const ZIWEI_FIT_BOOST = 1;
/** 手機／窄屏：自由畫布以約此寬度入鏡（勿塞進整張 1600，否則元素過細） */
export const MOBILE_FREE_FOCUS_W = 520;
export const MOBILE_VP_MAX = 760;
export const VIEW_FOCUS = {
  x: ZIWEI_FRAME.left + ZIWEI_FRAME.w / 2,
  y: ZIWEI_FRAME.top + ZIWEI_FRAME.h / 2,
};

export function canvasSize(active) {
  return active === "ziwei" ? CANVAS_ZIWEI : CANVAS_FREE;
}

export const SECTION_NAMES = {
  ziwei: "紫微起盤",
  auspicious: "吉化串連",
  inauspicious: "凶化串連",
};

/** 目前開放選擇的分頁（凶化串連暫不開放） */
export const SELECTABLE_SECTIONS = ["ziwei", "auspicious"];

export const palaces = ["命宮", "兄弟宮", "夫妻宮", "子女宮", "財帛宮", "疾厄宮", "遷移宮", "交友宮", "事業宮", "田宅宮", "福德宮", "父母宮"];
export const palaceShort = ["命", "兄", "夫", "子", "財", "疾", "遷", "友", "事", "田", "福", "父", "生"].map((label) => ({
  label,
  rowStart: label === "遷",
  gapBefore: label === "生",
}));
export const majorStars = ["紫微", "天機", "太陽", "武曲", "天同", "廉貞", "天府", "太陰", "貪狼", "巨門", "天相", "天梁", "七殺", "破軍"];
export const starShort = ["機", "陽", "武", "同", "廉", "陰", "貪", "巨", "相", "梁", "破", "曲", "昌"];
export const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
export const CELL_KEYS = ["si", "wu", "wei", "shen", "chen", "you", "mao", "xu", "yin", "chou", "zi", "hai"];
export const CELL_LABELS = {
  si: "巳", wu: "午", wei: "未", shen: "申",
  chen: "辰", you: "酉", mao: "卯", xu: "戌",
  yin: "寅", chou: "丑", zi: "子", hai: "亥",
};
/** 十二宮在 4×4 格的 (row, col)；中間 2×2 為中宮 */
export const CELL_GRID = {
  si: [0, 0], wu: [0, 1], wei: [0, 2], shen: [0, 3],
  chen: [1, 0], you: [1, 3],
  mao: [2, 0], xu: [2, 3],
  yin: [3, 0], chou: [3, 1], zi: [3, 2], hai: [3, 3],
};

/** 依畫布座標找出十二宮格（比 DOM hit-test 穩） */
export function hitPalaceCell(canvasX, canvasY) {
  const { left, top, w, h } = ZIWEI_FRAME;
  if (canvasX < left || canvasY < top || canvasX >= left + w || canvasY >= top + h) return null;
  const cw = w / 4;
  const ch = h / 4;
  const col = Math.min(3, Math.floor((canvasX - left) / cw));
  const row = Math.min(3, Math.floor((canvasY - top) / ch));
  // 中宮不是十二宮
  if (col >= 1 && col <= 2 && row >= 1 && row <= 2) return null;
  const key = CELL_KEYS.find((k) => CELL_GRID[k][0] === row && CELL_GRID[k][1] === col);
  if (!key) return null;
  return palaceBoxByKey(key);
}

export function palaceBoxByKey(key) {
  const pos = CELL_GRID[key];
  if (!pos) return null;
  const [row, col] = pos;
  const cw = ZIWEI_FRAME.w / 4;
  const ch = ZIWEI_FRAME.h / 4;
  return {
    key,
    left: ZIWEI_FRAME.left + col * cw,
    top: ZIWEI_FRAME.top + row * ch,
    w: cw,
    h: ch,
  };
}

/** 星曜字級（board 座標 px）；上下／左右字距見 STAR_SLOT */
export const CHART_STAR_FS = 25;
/** 十二宮宮名印章字級（board 座標 px） */
export const CHART_PALACE_FS = 32;
/** bump 以重算已存宮名框寬（避免字被折成直排） */
export const CHART_PALACE_LAYOUT = `${CHART_PALACE_FS}-h`;

export const STAR_SLOT = {
  max: 6,
  colW: 30,
  gap: 0,
  lineH: 30,
  padR: 6,
  padT: 2,
};

export function chartStarSize(label = "") {
  const chars = Math.max(1, [...String(label)].length);
  return { w: STAR_SLOT.colW, h: chars * STAR_SLOT.lineH + 8 };
}

/** slot 0 = 右上起第一粒；回傳左上角座標 */
export function starSlotRect(box, slot, label = "") {
  const { w, h } = chartStarSize(label);
  const step = STAR_SLOT.colW + STAR_SLOT.gap;
  return {
    x: box.left + box.w - STAR_SLOT.padR - w - slot * step,
    y: box.top + STAR_SLOT.padT,
    w,
    h,
  };
}

export function isSihuaType(type) {
  return type === "change" || type === "change-blue";
}

/** 大運印章錨點：流年框上方偏右（footer 之上）；略偏左以免越界進右宮 */
export function dayunSlotRect(box, index = 0) {
  const w = 68;
  const h = 33;
  // 流年 right:7、寬 39；再左移 28；貼在大運數字／流年框上方
  const cx = box.left + box.w - 7 - 19.5 - 28;
  const cy = box.top + box.h - 78 - h / 2 - 2 + index * (h + 4);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

const SIHUA_GAP = 2;
const SIHUA_SNAP_DIST = 72;

/** 找出落點最近的星曜（優先同欄／貼近星底） */
export function findNearestStar(board, canvasX, canvasY, maxDist = SIHUA_SNAP_DIST) {
  if (!board?.nodes) return null;
  let best = null;
  let bestScore = maxDist;
  board.nodes.forEach((n) => {
    if (n.type !== "chart-star") return;
    const sx = n.x + n.w / 2;
    const bottom = n.y + n.h;
    const inCol = canvasX >= n.x - 12 && canvasX <= n.x + n.w + 12;
    const nearBody =
      canvasX >= n.x - 8 && canvasX <= n.x + n.w + 8
      && canvasY >= n.y - 8 && canvasY <= bottom + maxDist;
    const d = Math.hypot(canvasX - sx, canvasY - bottom);
    const score = nearBody || inCol ? d * 0.55 : d;
    if (score < bestScore) {
      bestScore = score;
      best = n;
    }
  });
  return best;
}

/** 將四化疊在指定星曜下方（可多顆垂直排列） */
export function reflowSihuaOnStar(board, starId) {
  if (!board?.nodes || !starId) return;
  const star = board.nodes.find((n) => n.id === starId && n.type === "chart-star");
  if (!star) {
    board.nodes.forEach((n) => {
      if (isSihuaType(n.type) && n.hostStarId === starId) delete n.hostStarId;
    });
    return;
  }
  const list = board.nodes
    .filter((n) => isSihuaType(n.type) && n.hostStarId === starId)
    .sort((a, b) => a.y - b.y || a.x - b.x);
  list.forEach((n, i) => {
    n.x = star.x + (star.w - n.w) / 2;
    n.y = star.y + star.h + SIHUA_GAP + i * (n.h + SIHUA_GAP);
  });
}

export function attachSihuaToStar(board, sihua, star) {
  if (!sihua || !star) return;
  const prev = sihua.hostStarId;
  sihua.hostStarId = star.id;
  if (prev && prev !== star.id) reflowSihuaOnStar(board, prev);
  reflowSihuaOnStar(board, star.id);
}

/** 依 cellKey（或中心點）重排該宮星曜：右→左 slot 0..n */
export function reflowStarsInCell(board, key) {
  if (!board || !key) return;
  const box = palaceBoxByKey(key);
  if (!box) return;
  const stars = board.nodes
    .filter((n) => n.type === "chart-star" && n.cellKey === key)
    .sort((a, b) => (b.x + b.w / 2) - (a.x + a.w / 2));
  stars.forEach((n, i) => {
    const rect = starSlotRect(box, i, n.label);
    n.starSlot = i;
    n.cellKey = key;
    n.x = rect.x;
    n.y = rect.y;
    n.w = rect.w;
    n.h = rect.h;
  });
  stars.forEach((n) => reflowSihuaOnStar(board, n.id));
}

/** 重排盤上所有已入宮的星曜（貼頂／間距更新後用） */
export function reflowAllStars(board) {
  if (!board?.nodes) return;
  const keys = new Set(
    board.nodes.filter((n) => n.type === "chart-star" && n.cellKey).map((n) => n.cellKey),
  );
  // 無 cellKey 但中心落在宮格內的也歸位
  board.nodes.forEach((n) => {
    if (n.type !== "chart-star" || n.cellKey) return;
    const hit = hitPalaceCell(n.x + n.w / 2, n.y + n.h / 2);
    if (hit) {
      n.cellKey = hit.key;
      keys.add(hit.key);
    }
  });
  keys.forEach((key) => reflowStarsInCell(board, key));
}
export const FOUR = ["祿", "權", "科", "忌"];
/** 祿綠、權紅、科黃、忌藍 */
export const HUA_COLORS = {
  祿: "#22a35a",
  權: "#ef4444",
  科: "#d4a017",
  忌: "#2563aa",
};
export const DIRS = [
  { dir: "nw", glyph: "↖" },
  { dir: "ne", glyph: "↗" },
  { dir: "sw", glyph: "↙" },
  { dir: "se", glyph: "↘" },
];

export const HIGHLIGHT_COLORS = {
  "highlight-green": "#7be495",
  "highlight-blue": "#7cc4ff",
  "highlight-pink": "#ff9ad5",
  "highlight-yellow": "#ffe600",
  "highlight-purple": "#b388ff",
  "highlight-orange": "#ff9f43",
  "highlight-red": "#ff5c5c",
};

export const INK = { black: "#333333", red: "#ef4444", green: "#22a35a", blue: "#2563aa" };

export const TEXT_COLORS = ["#111111", "#dc3434", "#16884a", "#2563aa", "#7b3fbf", "#e07b00"];

export const cnNum = (n) => {
  const d = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  if (n <= 10) return n === 10 ? "十" : d[n];
  if (n < 20) return `十${d[n - 10]}`;
  return `${d[Math.floor(n / 10)]}十${d[n % 10]}`;
};

export const MONTHS = Array.from({ length: 12 }, (_, i) => cnNum(i + 1));
export const DAYS = Array.from({ length: 30 }, (_, i) => cnNum(i + 1));

const group = (title, items, type) => ({
  title,
  items: items.map((item) => (typeof item === "string" ? { label: item, type } : (item.type ? item : { ...item, type }))),
});

const arrowItem = (color, shape, label, displayLabel) => ({
  label,
  displayLabel,
  type: `free-arrow-${color}-${shape}`,
});

const commonChanges = [
  ...FOUR.map((label) => ({ label, type: "change" })),
  ...FOUR.map((label, i) => ({ label, type: "change-blue", rowStart: i === 0 })),
  // 第三行：箭咀四化 → 選後彈出左上／右上／左下／右下
  ...FOUR.map((label, i) => ({
    label,
    type: "change-arrow",
    pickDir: true,
    displayLabel: `→${label}`,
    rowStart: i === 0,
  })),
];

export const PALETTES = {
  ziwei: [
    group("宮位", palaces.map((label, i) => ({
      label,
      type: "chart-palace",
      rowStart: i > 0 && i % 4 === 0, // 四個四個，三行
    })), "chart-palace"),
    group("星曜", [...majorStars, "左輔", "右弼", "文曲", "文昌"].map((label) => ({
      label,
      type: "chart-star",
      // 原側欄：6（紫微…廉貞）+ 8（天府…破軍）+ 4（左輔…文昌）
      rowStart: label === "天府" || label === "左輔",
    })), "chart-star"),
    group("四化", commonChanges), // 紅／藍兩行
    group("大運", [{ label: "大運", type: "dayun-oval" }]),
  ],
  auspicious: [
    group("化祿宮位", palaceShort, "chain-palace-green"),
    group("化權宮位", palaceShort, "chain-palace-red"),
    group("星曜", starShort.map((label) => ({ label, rowStart: label === "陰" || label === "曲" })), "chain-star"),
    group("自化祿", [{ label: "祿", type: "self-change-green" }]),
    group("自化權", [{ label: "權", type: "self-change-red" }]),
    group("自化忌", [{ label: "自化忌出", type: "self-change-ji" }]),
    group("重複", [{ label: "(重複)", type: "palace-repeat" }]),
    group("螢光", [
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
      { ...arrowItem("black", "down", "↑", "黑 ↑"), rot: 180 },
      { ...arrowItem("red", "down", "↑", "紅 ↑"), rot: 180 },
      arrowItem("red", "both", "↔", "紅 ↔"),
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

export const todayString = () => {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export const BUREAU_ELEMENTS = ["金", "木", "水", "火", "土"];
export const BUREAU_NUMS = ["二", "三", "四", "五", "六"];

export const defaultChartMeta = () => ({
  zao: "",
  polarity: "",
  gender: "",
  yearStem: "",
  yearBranch: "",
  month: "",
  day: "",
  hour: "",
  bureauElement: "",
  bureauNum: "",
  bureau: "",
  trigram: "",
  year: "",
  calendar: "",
  cells: Object.fromEntries(CELL_KEYS.map((key) => [key, {
    stem: "",
    range: "",
    rangeFrom: "",
    rangeTo: "",
    corner: "",
  }])),
});

/** Sync legacy bureau string ↔ element + num */
export function syncBureauFields(meta) {
  if (!meta) return meta;
  if ((!meta.bureauElement || !meta.bureauNum) && meta.bureau) {
    const m = String(meta.bureau).match(/^([金木水火土])([二三四五六])局$/);
    if (m) {
      if (!meta.bureauElement) meta.bureauElement = m[1];
      if (!meta.bureauNum) meta.bureauNum = m[2];
    }
  }
  if (meta.bureauElement && meta.bureauNum) {
    meta.bureau = `${meta.bureauElement}${meta.bureauNum}局`;
  } else if (!meta.bureauElement && !meta.bureauNum) {
    meta.bureau = meta.bureau || "";
  }
  return meta;
}

export const blankWorkspace = () => ({
  nodes: [],
  edges: [],
  strokes: [],
  zoom: 1,
  panX: 0,
  panY: 0,
  snap: false,
  lineKind: "black",
  lineStyle: "straight",
  chartMeta: defaultChartMeta(),
  meta: { name: "", date: todayString() },
});

export const defaultState = () => ({
  active: "ziwei",
  workspaces: {
    ziwei: blankWorkspace(),
    auspicious: blankWorkspace(),
    inauspicious: blankWorkspace(),
  },
  records: [],
  completedDates: [],
  paletteCollapsed: false,
  autoArrows: true,
  foldedGroups: {},
  bgPattern: "none",
  headerFolded: false,
  focusDraw: false,
  barsCollapsed: false,
});
