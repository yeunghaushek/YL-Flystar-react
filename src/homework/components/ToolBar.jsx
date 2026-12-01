import { TEXT_COLORS } from "../constants";

export default function ToolBar({
  tool,
  lassoOn,
  canUndo,
  canRedo,
  canDuplicate,
  canDelete,
  zoomLabel,
  cleanView,
  fullSheet,
  bgPattern,
  showBg,
  textColor,
  colorOpen,
  onSelectTool,
  onLasso,
  onTextTool,
  onUndo,
  onRedo,
  onDuplicate,
  onDelete,
  onClearBoard,
  onToggleColor,
  onTextColor,
  onBgPattern,
  onFullSheet,
  onCleanView,
  onZoomOut,
  onZoomIn,
  onZoomFit,
  onHelp,
}) {
  return (
    <div className="tool-bar" role="toolbar" aria-label="畫布工具">
      <div className="tool-group">
        <button type="button" className={`tool-btn${tool === "select" && !lassoOn ? " active" : ""}`} title="選取及移動 (V)" onClick={onSelectTool}>↖ <span>選取</span></button>
        <button type="button" id="lassoTool" className={`tool-btn${lassoOn ? " active" : ""}`} title="繩索選取：按住拖出任意形狀，圈內元素會被選取" onClick={onLasso}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 15.5C4.6 14.4 3 12.6 3 10.5 3 6.9 7 4 12 4s9 2.9 9 6.5S17 17 12 17c-1 0-2-.1-2.9-.3" />
            <circle cx="7.5" cy="17.5" r="2" />
            <path d="M7 19.5c0 1.5-1 2.5-2.5 2.5" />
          </svg>
        </button>
        <button type="button" className={`tool-btn text-tool${tool === "text" ? " active" : ""}`} title="文字框：點擊畫布放置文字 (T)" onClick={onTextTool}><b>T</b> <span>文字</span></button>
      </div>
      <div className="tool-separator" />
      <div className="tool-group compact">
        <button type="button" className="tool-btn" title="復原 (Ctrl/Cmd+Z)" disabled={!canUndo} onClick={onUndo}>↶</button>
        <button type="button" className="tool-btn" title="重做 (Ctrl/Cmd+Shift+Z)" disabled={!canRedo} onClick={onRedo}>↷</button>
        <button type="button" className="tool-btn" title="複製已選元素 (Ctrl/Cmd+D；亦可 Ctrl/Cmd+C 再 Ctrl/Cmd+V)" disabled={!canDuplicate} onClick={onDuplicate}>⧉</button>
        <button type="button" className="tool-btn danger" title="刪除已選內容 (Delete)" disabled={!canDelete} onClick={onDelete}>⌫</button>
        <button type="button" id="clearBoardBtn" className="tool-btn danger" title="清除畫布上所有內容（會先詢問）" aria-label="清除畫布" onClick={onClearBoard}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 21h10" />
            <path d="M5.5 15.5 14.6 6.4a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 19H8.8a2 2 0 0 1-1.4-.6l-1.9-1.9a1 1 0 0 1 0-1z" />
            <path d="m10 11 5 5" />
          </svg>
        </button>
        <span className="color-picker">
          <button type="button" id="textColorBtn" className="color-trigger" title="文字顏色" aria-label="文字顏色" onClick={onToggleColor}>
            <i style={{ background: textColor }} />
          </button>
          <span id="textColors" className={`text-colors${colorOpen ? " open" : ""}`} title="文字顏色：先選取文字框再點顏色；亦是新文字框的顏色">
            {TEXT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                data-color={c}
                title={c}
                className={textColor === c ? "active" : ""}
                style={{ background: c }}
                onClick={() => onTextColor(c)}
              />
            ))}
          </span>
        </span>
        <select id="bgPattern" className="bg-pattern" title="畫布底紋" hidden={!showBg} value={bgPattern} onChange={(e) => onBgPattern(e.target.value)}>
          <option value="none">無底紋</option>
          <option value="lines">橫線</option>
          <option value="grid">方格</option>
          <option value="dots">點陣</option>
        </select>
        <button type="button" id="fullSheetBtn" className={`tool-btn${fullSheet ? " active" : ""}`} title="全螢幕顯示整張盤（再按或 Esc 返回）" aria-pressed={fullSheet} onClick={onFullSheet}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
          </svg>
        </button>
        <button type="button" id="cleanViewBtn" className={`tool-btn clean-btn${cleanView ? " active" : ""}`} title="截圖模式：隱藏輸入框框線及提示，方便截圖提交（再按或 Esc 返回）" aria-pressed={cleanView} onClick={onCleanView}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>
      <div className="tool-separator" />
      <div className="tool-spacer" />
      <div className="zoom-control">
        <button type="button" aria-label="縮小" onClick={onZoomOut}>−</button>
        <button type="button" id="zoomLabel" title="按一下回到 100%" onClick={onZoomFit}>{zoomLabel}</button>
        <button type="button" aria-label="放大" onClick={onZoomIn}>＋</button>
      </div>
      <button type="button" className="tool-btn" title="使用方法" onClick={onHelp}>?</button>
    </div>
  );
}
