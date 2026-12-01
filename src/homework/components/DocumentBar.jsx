export default function DocumentBar({ name, onName, onNewBoard, onSaveRecord }) {
  return (
    <div className="document-bar">
      <div className="document-fields">
        <label className="name-field">
          <span>作業名稱</span>
          <input id="homeworkName" type="text" placeholder="例如：L21 課後練習" value={name} onChange={(e) => onName(e.target.value)} />
        </label>
      </div>
      <div className="document-actions">
        <button type="button" id="newBoardBtn" className="text-btn" onClick={onNewBoard}>新增版面</button>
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
      </div>
    </div>
  );
}
