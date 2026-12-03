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

function isPalaceMenu(title) {
  return title === "宮位" || title === "化祿宮位" || title === "化權宮位"
    || title === "化出-祿宮" || title === "化出-權宮";
}

const HUA_OUT_TITLES = new Set(["化祿宮位", "化權宮位", "自化祿", "自化權"]);
const JI_REPEAT_TITLES = new Set(["自化忌", "重複"]);

function isDirectPick(group) {
  return group.title === "大運" || group.title === "其他標記"
    || (group.items.length === 1 && group.items[0]?.type === "dayun-oval");
}

/** 化祿／化權／自化祿／自化權 →「化出」；自化忌／重複 →「結束」 */
function buildToolbarMenus(groups) {
  const menus = [];
  let huaOutInserted = false;
  let jiRepeatInserted = false;
  groups.forEach((group) => {
    if (HUA_OUT_TITLES.has(group.title)) {
      if (!huaOutInserted) {
        menus.push({
          kind: "hua-out",
          title: "化出",
          luPalaces: groups.find((g) => g.title === "化祿宮位")?.items || [],
          quanPalaces: groups.find((g) => g.title === "化權宮位")?.items || [],
          selfLu: groups.find((g) => g.title === "自化祿")?.items?.[0] || { label: "祿", type: "self-change-green" },
          selfQuan: groups.find((g) => g.title === "自化權")?.items?.[0] || { label: "權", type: "self-change-red" },
        });
        huaOutInserted = true;
      }
      return;
    }
    if (JI_REPEAT_TITLES.has(group.title)) {
      if (!jiRepeatInserted) {
        menus.push({
          kind: "ji-repeat",
          title: "結束",
          selfJi: groups.find((g) => g.title === "自化忌")?.items?.[0] || { label: "自化忌出", type: "self-change-ji" },
          repeat: groups.find((g) => g.title === "重複")?.items?.[0] || { label: "(重複)", type: "palace-repeat" },
        });
        jiRepeatInserted = true;
      }
      return;
    }
    menus.push({ kind: "group", group });
  });
  return menus;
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
  selectBoxArmed = false,
  onToggleSelectBox,
  highlightType = null,
  highlightActive = false,
  cleanView,
  onCleanView,
  focusDraw = false,
  onFocusDraw,
}) {
  const [openTitle, setOpenTitle] = useState(null);
  const rootRef = useRef(null);
  const groups = (PALETTES[active] || []).filter((g) => g.title !== "天干");
  const menus = buildToolbarMenus(groups);
  const centerMenus = openTitle === "宮位" || openTitle === "星曜" || openTitle === "四化"
    || openTitle === "十二宮宮名" || openTitle === "化祿宮位" || openTitle === "化權宮位"
    || openTitle === "化出" || openTitle === "化出-祿宮" || openTitle === "化出-權宮"
    || openTitle === "結束";

  useEffect(() => {
    if (!openTitle) return undefined;
    const onDown = (e) => {
      const t = e.target;
      // 點在選單／面板／方向泡泡外才關閉
      if (rootRef.current?.contains(t)) return;
      if (t?.closest?.(".dir-bubble, .pick-bubble, .star-palace-bubble")) return;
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
        <button
          type="button"
          className={`etb-trigger etb-select-box${selectBoxArmed ? " active" : ""}`}
          title={selectBoxArmed ? "框選中（再按關閉）" : "框選"}
          aria-label="框選"
          aria-pressed={selectBoxArmed}
          onClick={() => onToggleSelectBox?.()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 6V4h2" />
            <path d="M18 4h2v2" />
            <path d="M20 18v2h-2" />
            <path d="M6 20H4v-2" />
            <rect x="7" y="7" width="10" height="10" rx="1" strokeDasharray="3 2" />
          </svg>
        </button>
        {menus.map((menu) => {
          if (menu.kind === "ji-repeat") {
            const open = openTitle === "結束";
            return (
              <div key="結束" className={`etb-menu${open ? " open" : ""}`}>
                <button
                  type="button"
                  className={`etb-trigger${open ? " active" : ""}`}
                  aria-haspopup="true"
                  aria-expanded={open}
                  onClick={() => setOpenTitle(open ? null : "結束")}
                >
                  結束
                  <span className="etb-caret" aria-hidden="true">▾</span>
                </button>
                {open ? (
                  <div className="etb-panel etb-xl etb-ji-repeat" role="menu">
                    <div className="etb-panel-title">結束</div>
                    <div className="etb-items etb-items-ji-repeat">
                      <button
                        type="button"
                        role="menuitem"
                        className={`etb-item type-self-change-ji${placeItem?.type === "self-change-ji" ? " armed" : ""}`}
                        onClick={() => {
                          onPick(menu.selfJi);
                          setOpenTitle(null);
                        }}
                      >
                        自化忌
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className={`etb-item type-palace-repeat${placeItem?.type === "palace-repeat" ? " armed" : ""}`}
                        onClick={() => {
                          onPick(menu.repeat);
                          setOpenTitle(null);
                        }}
                      >
                        重複
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }

          if (menu.kind === "hua-out") {
            const openChoice = openTitle === "化出";
            const openLu = openTitle === "化出-祿宮";
            const openQuan = openTitle === "化出-權宮";
            const open = openChoice || openLu || openQuan;
            const palaceItems = openLu ? menu.luPalaces : openQuan ? menu.quanPalaces : null;
            const palaceTitle = openLu ? "化祿" : openQuan ? "化權" : "";
            return (
              <div key="化出" className={`etb-menu${open ? " open" : ""}`}>
                <button
                  type="button"
                  className={`etb-trigger${open ? " active" : ""}`}
                  aria-haspopup="true"
                  aria-expanded={open}
                  onClick={() => setOpenTitle(open ? null : "化出")}
                >
                  化出
                  <span className="etb-caret" aria-hidden="true">▾</span>
                </button>
                {openChoice ? (
                  <div className="etb-panel etb-xl etb-hua-out" role="menu">
                    <div className="etb-panel-title">化出</div>
                    <div className="etb-items etb-items-hua-out">
                      <button
                        type="button"
                        role="menuitem"
                        className="etb-item type-chain-palace-red"
                        onClick={() => setOpenTitle("化出-權宮")}
                      >
                        化權
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="etb-item type-chain-palace-green"
                        onClick={() => setOpenTitle("化出-祿宮")}
                      >
                        化祿
                      </button>
                      <span className="row-break" />
                      <button
                        type="button"
                        role="menuitem"
                        className={`etb-item type-self-change-red${placeItem?.type === "self-change-red" ? " armed" : ""}`}
                        onClick={() => {
                          onPick(menu.selfQuan);
                          setOpenTitle(null);
                        }}
                      >
                        自化權
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className={`etb-item type-self-change-green${placeItem?.type === "self-change-green" ? " armed" : ""}`}
                        onClick={() => {
                          onPick(menu.selfLu);
                          setOpenTitle(null);
                        }}
                      >
                        自化祿
                      </button>
                    </div>
                  </div>
                ) : null}
                {palaceItems ? (
                  <div className="etb-panel etb-xl cols-4" role="menu">
                    <div className="etb-panel-title">
                      <button type="button" className="etb-back" onClick={() => setOpenTitle("化出")}>‹ 化出</button>
                      {" · "}
                      {palaceTitle}宮位
                    </div>
                    <div className="etb-items etb-items-4 etb-items-palace">
                      {palaceItems.map((item, idx) => {
                        const key = `${item.type}-${item.label}-${idx}`;
                        const armed = placeItem
                          && placeItem.type === item.type
                          && placeItem.label === item.label;
                        return (
                          <button
                            key={key}
                            type="button"
                            role="menuitem"
                            className={`etb-item type-${item.type}${armed ? " armed" : ""}`}
                            title={item.displayLabel || item.label}
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              onPick(item, rect);
                              setOpenTitle(null);
                            }}
                          >
                            {item.displayLabel || item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }

          const group = menu.group;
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
                  className={`etb-panel etb-xl${group.title === "四化" || isPalaceMenu(group.title) ? " cols-4" : ""}${group.title === "星曜" ? " stars" : ""}${group.title === "螢光" || group.title === "高亮標示" ? " etb-hl" : ""}`}
                  role="menu"
                >
                  <div className="etb-panel-title">{label}</div>
                  <div className={`etb-items${group.title === "四化" || isPalaceMenu(group.title) ? " etb-items-4" : ""}${group.title === "宮位" ? " etb-items-palace" : ""}${group.title === "螢光" || group.title === "高亮標示" ? " etb-items-hl" : ""}`}>
                    {group.items.map((item, idx) => {
                      const key = `${item.type}-${item.label}-${item.displayLabel || ""}-${idx}`;
                      const isHighlight = item.type?.startsWith("highlight-");
                      const armed =
                        (isHighlight && highlightActive && highlightType === item.type)
                        || (!isHighlight && placeItem
                          && placeItem.type === item.type
                          && placeItem.label === item.label
                          && (placeItem.displayLabel || "") === (item.displayLabel || ""))
                        || (placeItem?.type === "chain-star-palace"
                          && item.type === "chain-star"
                          && placeItem.starLabel === item.label);
                      const isArrow = item.type?.startsWith("free-arrow-");
                      const useGrid = group.title === "四化" || isPalaceMenu(group.title);
                      return (
                        <Fragment key={key}>
                          {item.rowStart && !useGrid ? <span className="row-break" /> : null}
                          <button
                            type="button"
                            role="menuitem"
                            className={`etb-item type-${item.type}${armed ? " armed" : ""}${isHighlight ? " etb-swatch" : ""}`}
                            data-label={isHighlight ? undefined : (item.label || undefined)}
                            title={item.displayLabel || item.label}
                            aria-label={item.displayLabel || item.label}
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              onPick(item, rect);
                              setOpenTitle(null);
                            }}
                          >
                            {isArrow ? <MiniArrow item={item} /> : isHighlight ? null : (item.displayLabel || item.label)}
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
