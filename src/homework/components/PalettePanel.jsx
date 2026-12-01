import { PALETTES, SECTION_NAMES } from "../constants";
import { arrowSvg, itemKey, nodeDefaults } from "../helpers";

function miniArrowHtml(item) {
  const full = nodeDefaults(item, 0, 0);
  const k = Math.min(40 / full.w, 26 / full.h, 1);
  const mini = { ...full, w: Math.max(12, Math.round(full.w * k)), h: Math.max(12, Math.round(full.h * k)), topLen: undefined };
  if (item.type.endsWith("-loop")) { mini.w = 34; mini.h = 26; }
  return arrowSvg(mini);
}

export default function PalettePanel({
  active,
  search,
  onSearch,
  floating,
  onDock,
  onToggleCollapse,
  foldedGroups,
  onToggleGroup,
  autoArrows,
  onAutoArrows,
  recordCount,
  onOpenRecords,
  saveStatus,
  placeItem,
  tool,
  highlightType,
  onArmItem,
  onHighlight,
  onDragStart,
  onDragEnd,
  onPalettePointerDown,
}) {
  const query = search.trim().toLowerCase();
  const groups = PALETTES[active] || [];

  return (
    <aside className={`palette-panel${floating ? " floating" : ""}`} onPointerDown={onPalettePointerDown}>
      <div className="palette-head">
        <div>
          <span className="eyebrow">ELEMENTS</span>
          <h2>{SECTION_NAMES[active]}元素</h2>
        </div>
        <button
          type="button"
          id="paletteDock"
          className="icon-btn palette-dock"
          title="放回原位"
          aria-label="放回原位"
          hidden={!floating}
          onClick={onDock}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-15-6.7L3 13" /></svg>
        </button>
        <button type="button" id="collapsePalette" className="icon-btn" aria-label="收起元素欄" title="收起元素欄" onClick={onToggleCollapse}>‹</button>
      </div>

      <label className="search-box">
        <span aria-hidden="true">⌕</span>
        <input type="search" placeholder="搜尋宮位、星曜或標記" value={search} onChange={(e) => onSearch(e.target.value)} />
      </label>

      <div className="palette-tip">
        先點選元素，再點擊畫布放置（中心對準點擊位置）；亦可直接拖入。相同元素可重複使用。
      </div>

      <label className="auto-arrow-toggle" hidden={active === "ziwei"} title="黑圈自動加箭頭；紅／綠圈自動連到最近的星曜">
        <input type="checkbox" checked={autoArrows} onChange={(e) => onAutoArrows(e.target.checked)} />
        <span className="switch" />自動附加箭頭
      </label>

      <div id="paletteGroups" className="palette-groups" data-page={active}>
        {groups.map((g) => {
          const items = g.items.filter((item) => `${item.label} ${item.displayLabel || ""}`.toLowerCase().includes(query));
          if (!items.length) return null;
          const foldKey = `${active}|${g.title}`;
          const folded = !!foldedGroups[foldKey] && !query;
          return (
            <section key={g.title} className={`palette-group${folded ? " folded" : ""}`}>
              <h3>
                <span>{g.title}</span>
                <button
                  type="button"
                  className="group-fold"
                  title={folded ? "展開" : "收起"}
                  aria-label={folded ? "展開" : "收起"}
                  onClick={() => onToggleGroup(foldKey)}
                >
                  {folded ? "+" : "−"}
                </button>
              </h3>
              <div className="element-grid">
                {items.map((item, idx) => {
                  const key = itemKey(item);
                  const isHighlight = item.type.startsWith("highlight-");
                  const armed = tool === "place" && placeItem && (placeItem.baseKey || itemKey(placeItem)) === key;
                  const hlActive = tool === "highlight" && highlightType === item.type;
                  const isArrow = item.type.startsWith("free-arrow-");
                  return (
                    <span key={`${key}-${idx}`} style={{ display: "contents" }}>
                      {item.rowStart && !query ? <span className="row-break" /> : null}
                      <button
                        type="button"
                        className={[
                          "palette-item",
                          item.gapBefore ? "gap-before" : "",
                          isArrow ? "arrow-icon" : "",
                          armed ? "armed" : "",
                          isHighlight && hlActive ? "active" : "",
                        ].filter(Boolean).join(" ")}
                        data-type={item.type}
                        data-label={item.label}
                        data-key={key}
                        draggable={!isHighlight}
                        title={isHighlight ? `${item.label}：點選後在畫布上自由塗畫` : `點選後再點擊畫布放置，或直接拖入：${item.displayLabel || item.label}`}
                        aria-label={item.displayLabel || item.label}
                        onDragStart={(event) => onDragStart(event, item)}
                        onDragEnd={onDragEnd}
                        onClick={(event) => {
                          if (isHighlight) onHighlight(item);
                          else onArmItem(item, event.currentTarget.getBoundingClientRect());
                        }}
                      >
                        {isArrow ? (
                          <span
                            dangerouslySetInnerHTML={{ __html: miniArrowHtml(item) }}
                            style={item.rot ? { transform: `rotate(${item.rot}deg)`, display: "block" } : undefined}
                          />
                        ) : item.type === "chart-star" ? [...item.label].join("\n") : (item.displayLabel || item.label)}
                      </button>
                    </span>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="palette-footer">
        <button type="button" className="ghost-btn wide-btn records-btn" title="查看已儲存的練習" onClick={onOpenRecords}>
          <span className="rec-label">練習紀錄</span>
          <span className="count-badge">{recordCount}</span>
        </button>
        <p><span className="autosave-dot" /><span>{saveStatus}</span></p>
      </div>
    </aside>
  );
}
