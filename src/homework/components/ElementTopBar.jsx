import { Fragment, useEffect, useRef, useState } from "react";
import { PALETTES } from "../constants";
import { arrowSvg, nodeDefaults } from "../helpers";

function MiniArrow({ item }) {
  const full = nodeDefaults(item, 0, 0);
  const k = Math.min(28 / full.w, 20 / full.h, 1);
  const mini = {
    ...full,
    w: Math.max(10, Math.round(full.w * k)),
    h: Math.max(10, Math.round(full.h * k)),
    topLen: undefined,
  };
  if (item.type?.endsWith("-loop")) {
    mini.w = 28;
    mini.h = 22;
  }
  return <span className="etb-arrow" dangerouslySetInnerHTML={{ __html: arrowSvg(mini) }} />;
}

function menuLabel(title) {
  if (title === "十二宮宮名" || title === "宮位") return "宮位";
  if (title === "其他標記" || title === "大運") return "大運";
  return title.replace(/^十二宮/, "");
}

function isDirectPick(group) {
  return group.title === "大運" || group.title === "其他標記"
    || (group.items.length === 1 && group.items[0]?.type === "dayun-oval");
}

export default function ElementTopBar({
  active,
  placeItem,
  onPick,
  projectName = "",
  onProjectName,
  onNewBoard,
  onSaveRecord,
  recordCount,
  onOpenRecords,
  canDelete = false,
  onDelete,
  cleanView,
  onCleanView,
  focusDraw = false,
  onFocusDraw,
}) {
  const [openTitle, setOpenTitle] = useState(null);
  const rootRef = useRef(null);
  const groups = (PALETTES[active] || []).filter((g) => g.title !== "天干");
  const centerMenus = openTitle === "宮位" || openTitle === "星曜" || openTitle === "四化"
    || openTitle === "十二宮宮名";

  useEffect(() => {
    if (!openTitle) return undefined;
    const onDown = (e) => {
      const t = e.target;
      // 點在選單／面板／方向泡泡外才關閉
      if (rootRef.current?.contains(t)) return;
      if (t?.closest?.(".dir-bubble, .pick-bubble")) return;
      setOpenTitle(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpenTitle(null);
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [openTitle]);

  useEffect(() => {
    if (!rootRef.current) return undefined;
    const syncTop = () => {
      if (!rootRef.current) return;
      const bottom = rootRef.current.getBoundingClientRect().bottom;
      const top = `${Math.round(bottom + 8)}px`;
      rootRef.current.style.setProperty("--etb-panel-top", top);
      document.documentElement.style.setProperty("--etb-panel-top", top);
    };
    syncTop();
    window.addEventListener("resize", syncTop);
    return () => {
      window.removeEventListener("resize", syncTop);
      document.documentElement.style.removeProperty("--etb-panel-top");
    };
  }, [openTitle, centerMenus]);

  return (
    <div className={`element-topbar${focusDraw ? " focus-draw" : ""}`} ref={rootRef}>
      {centerMenus ? (
        <button
          type="button"
          className="etb-backdrop"
          aria-label="關閉選單"
          onClick={() => setOpenTitle(null)}
        />
      ) : null}
      <div className="etb-project">
        <label className="etb-name-field">
          <span>作業名稱</span>
          <input
            id="homeworkName"
            type="text"
            placeholder="例如：L21 課後練習"
            value={projectName}
            onChange={(e) => onProjectName?.(e.target.value)}
          />
        </label>
        <div className="etb-doc-actions">
          <button
            type="button"
            id="saveRecordBtn"
            className="primary-btn"
            title="儲存 / 更新紀錄（首次儲存會新增一份紀錄；之後再按會更新同一份紀錄）"
            aria-label="儲存 / 更新紀錄"
            onClick={onSaveRecord}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <path d="M17 21v-8H7v8" />
              <path d="M7 3v5h8" />
            </svg>
          </button>
          <button type="button" className="etb-ghost etb-records" onClick={onOpenRecords} title="練習紀錄">
            紀錄 <span className="count-badge">{recordCount}</span>
          </button>
          <button
            type="button"
            id="newBoardBtn"
            className="tool-btn"
            title="刷新版面"
            aria-label="刷新版面"
            onClick={onNewBoard}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </button>
        </div>
      </div>

      <div className="etb-menus" role="menubar" aria-label="元素選單">
        {groups.map((group) => {
          const label = menuLabel(group.title);
          const direct = isDirectPick(group);
          const open = openTitle === group.title;

          if (direct) {
            const item = group.items[0];
            return (
              <div key={group.title} className="etb-menu">
                <button
                  type="button"
                  className={`etb-trigger etb-direct type-${item.type}`}
                  title={item.label}
                  onClick={() => {
                    onPick(item);
                    setOpenTitle(null);
                  }}
                >
                  {label}
                </button>
              </div>
            );
          }

          return (
            <div key={group.title} className={`etb-menu${open ? " open" : ""}`}>
              <button
                type="button"
                className={`etb-trigger${open ? " active" : ""}`}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpenTitle(open ? null : group.title)}
              >
                {label}
                <span className="etb-caret" aria-hidden="true">▾</span>
              </button>
              {open ? (
                <div
                  className={`etb-panel etb-xl${group.title === "四化" || group.title === "宮位" ? " cols-4" : ""}${group.title === "星曜" ? " stars" : ""}`}
                  role="menu"
                >
                  <div className="etb-panel-title">{label}</div>
                  <div className={`etb-items${group.title === "四化" || group.title === "宮位" ? " etb-items-4" : ""}${group.title === "宮位" ? " etb-items-palace" : ""}`}>
                    {group.items.map((item, idx) => {
                      const key = `${item.type}-${item.label}-${item.displayLabel || ""}-${idx}`;
                      const armed =
                        placeItem &&
                        placeItem.type === item.type &&
                        placeItem.label === item.label &&
                        (placeItem.displayLabel || "") === (item.displayLabel || "");
                      const isArrow = item.type?.startsWith("free-arrow-");
                      const useGrid = group.title === "四化" || group.title === "宮位";
                      return (
                        <Fragment key={key}>
                          {item.rowStart && !useGrid ? <span className="row-break" /> : null}
                          <button
                            type="button"
                            role="menuitem"
                            className={`etb-item type-${item.type}${armed ? " armed" : ""}`}
                            data-label={item.label || undefined}
                            title={item.displayLabel || item.label}
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              onPick(item, rect);
                              setOpenTitle(null);
                            }}
                          >
                            {isArrow ? <MiniArrow item={item} /> : item.displayLabel || item.label}
                          </button>
                        </Fragment>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
        <button
          type="button"
          className="etb-trigger etb-delete"
          title="刪除選取項目"
          aria-label="刪除選取項目"
          disabled={!canDelete}
          onClick={() => onDelete?.()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <line x1="10" y1="11" x2="10" y2="17" />
            <line x1="14" y1="11" x2="14" y2="17" />
          </svg>
        </button>
      </div>

      <div className="etb-actions">
        <button
          type="button"
          className={`tool-btn clean-btn etb-keep-focus${cleanView ? " active" : ""}`}
          title="截圖模式"
          aria-pressed={cleanView}
          onClick={onCleanView}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
        <button
          type="button"
          className={`tool-btn etb-focus-btn etb-keep-focus${focusDraw ? " active" : ""}`}
          title={focusDraw ? "顯示標題列" : "專注畫盤（隱藏標題列）"}
          aria-pressed={focusDraw}
          aria-label={focusDraw ? "顯示標題列" : "專注畫盤"}
          onClick={() => onFocusDraw?.(!focusDraw)}
        >
          {focusDraw ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="4 14 10 14 10 20" />
              <polyline points="20 10 14 10 14 4" />
              <line x1="14" y1="10" x2="21" y2="3" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 3 21 3 21 9" />
              <polyline points="9 21 3 21 3 15" />
              <line x1="21" y1="3" x2="14" y2="10" />
              <line x1="3" y1="21" x2="10" y2="14" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
