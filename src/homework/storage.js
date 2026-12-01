import {
  CELL_KEYS,
  CHART_PALACE_FS,
  CHART_PALACE_LAYOUT,
  STORAGE_KEY,
  blankWorkspace,
  defaultState,
} from "./constants";

export function safeClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function palaceBoxSize(label = "") {
  const chars = Math.max(1, [...String(label)].length);
  return {
    w: Math.max(CHART_PALACE_FS * 2, Math.ceil(chars * CHART_PALACE_FS * 1.15)),
    h: CHART_PALACE_FS + 8,
  };
}

export function normalizeWorkspace(data, base) {
  const raw = data || {};
  const chartMeta = { ...base.chartMeta, ...(raw.chartMeta || {}) };
  chartMeta.cells = Object.fromEntries(CELL_KEYS.map((key) => {
    const cell = { ...base.chartMeta.cells[key], ...(raw.chartMeta?.cells?.[key] || {}) };
    // 流年只保留數字
    if (cell.corner) cell.corner = String(cell.corner).replace(/\D/g, "").slice(0, 3);
    // 大運：舊單一 range → rangeFrom／rangeTo
    if ((!cell.rangeFrom && !cell.rangeTo) && cell.range) {
      const m = String(cell.range).match(/(\d+)\D+(\d+)/) || String(cell.range).match(/^(\d+)$/);
      if (m) {
        cell.rangeFrom = m[1] || "";
        cell.rangeTo = m[2] || "";
      }
    }
    cell.rangeFrom = String(cell.rangeFrom || "").replace(/\D/g, "").slice(0, 3);
    cell.rangeTo = String(cell.rangeTo || "").replace(/\D/g, "").slice(0, 3);
    cell.range = [cell.rangeFrom, cell.rangeTo].filter(Boolean).join("－");
    return [key, cell];
  }));
  if (!chartMeta.zao && chartMeta.trigram) {
    chartMeta.zao = chartMeta.trigram === "乾" || chartMeta.trigram === "乾造"
      ? "乾造"
      : chartMeta.trigram === "坤" || chartMeta.trigram === "坤造"
        ? "坤造"
        : "";
  }
  if ((!chartMeta.yearStem || !chartMeta.yearBranch) && chartMeta.year) {
    const m = String(chartMeta.year).match(/([甲乙丙丁戊己庚辛壬癸])?([子丑寅卯辰巳午未申酉戌亥])?/);
    if (m) {
      if (!chartMeta.yearStem && m[1]) chartMeta.yearStem = m[1];
      if (!chartMeta.yearBranch && m[2]) chartMeta.yearBranch = m[2];
    }
  }
  if (chartMeta.hour === "早子" || chartMeta.hour === "晚子") chartMeta.hour = "子";
  (raw.nodes || []).forEach((n) => {
    // 全面清掉舊 em 縮放欄位，字級改由常數／CSS 決定
    if (n.fs != null) delete n.fs;

    if (n.type === "chain-star" && n.w === 34 && n.h === 34) {
      n.x += 6;
      n.y += 5;
      n.w = 22;
      n.h = 24;
    }

    // 宮名框跟字級常數同步
    if (n.type === "chart-palace" && n.palaceFs !== CHART_PALACE_LAYOUT) {
      n.palaceFs = CHART_PALACE_LAYOUT;
      const next = palaceBoxSize(n.label);
      n.x += ((n.w || next.w) - next.w) / 2;
      n.y += ((n.h || next.h) - next.h) / 2;
      n.w = next.w;
      n.h = next.h;
    }
  });
  return { ...base, ...raw, strokes: Array.isArray(raw.strokes) ? raw.strokes : [], chartMeta };
}

export function loadState() {
  const base = defaultState();
  if (typeof window === "undefined") return base;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const loaded = JSON.parse(raw);
    return {
      ...base,
      ...loaded,
      workspaces: {
        ziwei: normalizeWorkspace(loaded.workspaces?.ziwei, base.workspaces.ziwei),
        auspicious: normalizeWorkspace(loaded.workspaces?.auspicious, base.workspaces.auspicious),
        inauspicious: normalizeWorkspace(loaded.workspaces?.inauspicious, base.workspaces.inauspicious),
      },
    };
  } catch (error) {
    console.warn("Unable to load board", error);
    return base;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
