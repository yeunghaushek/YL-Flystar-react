import { CHART_PALACE_FS, CHART_STAR_FS, STAR_SLOT } from "../constants";
import { isRotatable, nodeInnerSvg, nodeLabelDir, nodeLabelText } from "../helpers";

export default function BoardNode({
  node,
  selected,
  single,
  editing,
  connectSource,
  ghost,
  onPointerDown,
  onDoubleClick,
  onResizeDown,
  onRotateDown,
  onEndHandleDown,
  onLoopHandleDown,
}) {
  const label = nodeLabelText(node);
  const dir = nodeLabelDir(node);
  const svg = nodeInnerSvg(node);
  const straightArrow = /^free-arrow-.*-(right|down|both)$/.test(node.type);
  const loop = node.type.endsWith("-loop");
  const freeArrow = node.type.startsWith("free-arrow-");
  const isPalace = node.type === "chart-palace";
  const isStar = node.type === "chart-star";
  const className = [
    "board-node",
    `type-${node.type}`,
    selected ? "selected" : "",
    single ? "single" : "",
    editing ? "editing" : "",
    connectSource ? "connect-source" : "",
    ghost ? "place-ghost" : "",
  ].filter(Boolean).join(" ");

  const style = {
    left: node.x,
    top: node.y,
    width: node.w,
    height: node.h,
    transform: node.rot ? `rotate(${node.rot}deg)` : undefined,
    color: node.type === "textbox" && node.color ? node.color : undefined,
    fontSize: isPalace ? `${CHART_PALACE_FS}px` : isStar ? `${CHART_STAR_FS}px` : undefined,
    lineHeight: isPalace ? 1 : isStar ? `${STAR_SLOT.lineH}px` : undefined,
    whiteSpace: isPalace ? "nowrap" : undefined,
  };

  const labelStyle = isPalace
    ? { fontSize: `${CHART_PALACE_FS}px`, lineHeight: 1, whiteSpace: "nowrap" }
    : isStar
      ? { fontSize: `${CHART_STAR_FS}px`, lineHeight: `${STAR_SLOT.lineH}px` }
      : undefined;

  const loopPos = () => {
    const pos = {
      top: [loopTipXSafe(node) - 9, 6],
      bot: [8, node.h - 2],
      hgt: [node.w - 2, node.h - 2],
      hgt2: [2, 2],
      wl: [2, node.h / 2],
      wr: [node.w - 2, node.h / 2],
    };
    const placed = {};
    Object.entries(pos).forEach(([k, [x, y]]) => {
      const fx = node.flipX ? node.w - x : x;
      const fy = node.flipY ? node.h - y : y;
      placed[k] = { left: fx - 6, top: fy - 6 };
    });
    return placed;
  };

  const lp = loop ? loopPos() : null;

  return (
    <div
      className={className}
      data-id={node.id}
      data-type={node.type}
      data-label={node.type === "change-arrow" ? node.label : undefined}
      style={style}
      aria-label={node.type.startsWith("free-arrow-") ? `${node.type.includes("red") ? "紅" : "黑"}色箭頭` : node.label}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
    >
      {svg ? <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: svg }} /> : null}
      <span className="node-label" data-dir={dir || undefined} style={labelStyle}>
        {label}
      </span>
      {straightArrow ? (
        <>
          <i className="end-handle ea" title="拖動箭尾（可自由改角度及長度）" onPointerDown={onEndHandleDown} />
          <i className="end-handle eb" title="拖動箭頭（可自由改角度及長度）" onPointerDown={onEndHandleDown} />
        </>
      ) : (
        <>
          <i className="connection-dot left" />
          <i className="connection-dot right" />
          <i className="resize-handle br" title="拖動改變大小" onPointerDown={onResizeDown} />
          <i className="resize-handle tl" title="拖動改變大小" onPointerDown={onResizeDown} />
          {freeArrow && !loop ? (
            <>
              <i className="resize-handle ml" title="拖動調整闊度／翻轉" onPointerDown={onResizeDown} />
              <i className="resize-handle mr" title="拖動調整闊度／翻轉" onPointerDown={onResizeDown} />
            </>
          ) : null}
          {loop ? (
            <>
              <i className="loop-handle top" title="拖動調整上方長度" style={lp.top} onPointerDown={onLoopHandleDown} />
              <i className="loop-handle bot" title="拖動調整下方長度" style={lp.bot} onPointerDown={onLoopHandleDown} />
              <i className="loop-handle hgt" title="拖動調整高度" style={lp.hgt} onPointerDown={onLoopHandleDown} />
              <i className="loop-handle hgt2" title="拖動調整高度（底部不動）" style={lp.hgt2} onPointerDown={onLoopHandleDown} />
              <i className="loop-handle wl" title="拖動調整闊度" style={lp.wl} onPointerDown={onLoopHandleDown} />
              <i className="loop-handle wr" title="拖動調整闊度" style={lp.wr} onPointerDown={onLoopHandleDown} />
            </>
          ) : null}
          {isRotatable(node.type) ? (
            <i className="rotate-handle" title="拖動旋轉（按住 Shift 以 15° 為單位）" onPointerDown={onRotateDown} />
          ) : null}
        </>
      )}
    </div>
  );
}

function loopTipXSafe(node) {
  const max = node.w - 10;
  const topLen = Math.max(14, Math.min(max, node.topLen ?? Math.round(node.w * 0.55)));
  return node.w - 2 - topLen;
}
