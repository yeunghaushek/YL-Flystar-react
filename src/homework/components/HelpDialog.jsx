import { useEffect, useRef } from "react";

export default function HelpDialog({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="app-dialog help-dialog"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-head">
        <div>
          <span className="eyebrow">QUICK GUIDE</span>
          <h2>怎樣使用</h2>
        </div>
        <button type="button" className="icon-btn dialog-close" aria-label="關閉" onClick={onClose}>×</button>
      </div>
      <div className="help-grid">
        <article><b>1</b><h3>紫微起盤</h3><p>十二宮框架和地支位置固定。先在左側點選宮名、星曜、四化或其他資料，再點擊畫布放置；移到畫布上會先看到預覽。把天干放入宮格即自動嵌入（雙擊可清除）。每宮左上角小框可輸入 2–3 位數字或文字。</p></article>
        <article><b>2</b><h3>吉化／凶化</h3><p>宮位用圓圈、星曜用單字。點選元素後點擊畫布任意位置放置，按 PPT 的方式自行排成主幹或橫向串連。箭頭：點選後在畫布上按住拖出起點至終點，或點一下起點、再點一下終點（Shift 可鎖定 15° 角）。左側「自動附加箭頭」開啟時，宮位會連同預設箭頭一起放置。</p></article>
        <article><b>3</b><h3>自己串連</h3><p>綠圈、紅圈宮位放入時會自動以箭頭連到當時最近的星曜（沒有星曜就不會出現），之後移動也不會改變。想改指向：先點選箭頭，再點想指向的星曜；亦可點選後刪除。黑圈宮位放入時會自動附上黑色箭頭（吉化向下、凶化向右），可單獨刪除或旋轉。</p></article>
        <article><b>4</b><h3>文字及修改</h3><p>按 T（或工具列「T 文字」）再點擊畫布，即可輸入黑色文字框；雙擊空白處亦可。雙擊任何元素可修改文字。</p></article>
        <article><b>5</b><h3>保存作業</h3><p>畫布會即時自動保存；按「儲存 / 更新紀錄」存入練習紀錄，同一份作業再按會更新該紀錄，日後可重新載入。「新增版面」開始新作業；橡皮擦清除畫布上所有內容（兩者都會先詢問）。按眼睛圖示進入截圖模式。</p></article>
        <article><b>6</b><h3>多選及快捷鍵</h3><p>在空白處拖出方框可多選，Shift+點擊加選；多選後可一起移動、複製或刪除。箭頭選取後拖動上方圓點可旋轉，兩個角落可調整大小。V 選取、T 文字、Delete 刪除、Ctrl/Cmd+A 全選、Ctrl/Cmd+C／V 複製貼上、Ctrl/Cmd+D 複製、Ctrl/Cmd+Z 復原。</p></article>
      </div>
    </dialog>
  );
}
