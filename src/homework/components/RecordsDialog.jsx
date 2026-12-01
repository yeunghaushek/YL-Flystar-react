import { useEffect, useRef } from "react";
import { SECTION_NAMES } from "../constants";

export default function RecordsDialog({
  open,
  records,
  onClose,
  onLoad,
  onRemove,
  onExport,
  onImport,
}) {
  const ref = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="app-dialog records-dialog"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // 點 backdrop／對話框外空白關閉
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-head">
        <div>
          <span className="eyebrow">ARCHIVE</span>
          <h2>練習紀錄</h2>
        </div>
        <button type="button" className="icon-btn dialog-close" aria-label="關閉" onClick={onClose}>×</button>
      </div>
      <div className="dialog-tools">
        <p>載入紀錄後，會取代該區目前的畫布。</p>
        <button type="button" className="ghost-btn" onClick={onExport}>匯出全部備份</button>
        <label className="ghost-btn file-label">
          匯入備份
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={(e) => {
              if (e.target.files[0]) onImport(e.target.files[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <div className="record-list">
        {!records.length ? (
          <div className="record-empty">尚未有練習紀錄。完成第一份作業後存入這裡吧。</div>
        ) : records.map((record) => {
          const count = record.workspace?.nodes?.length || 0;
          return (
            <article key={record.id} className="record-card">
              <div>
                <h3>{record.name}</h3>
                <p>{SECTION_NAMES[record.section] || record.section} · {record.date} · {count} 個元素</p>
              </div>
              <div className="record-actions">
                <button type="button" onClick={() => onLoad(record)}>載入</button>
                <button type="button" className="remove" onClick={() => onRemove(record)}>刪除</button>
              </div>
            </article>
          );
        })}
      </div>
    </dialog>
  );
}
