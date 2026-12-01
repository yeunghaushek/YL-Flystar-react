import { useLayoutEffect, useRef } from "react";
import {
  BUREAU_ELEMENTS,
  BUREAU_NUMS,
  CELL_KEYS,
  CELL_LABELS,
  DAYS,
  MONTHS,
  branches,
  defaultChartMeta,
  stems,
  syncBureauFields,
} from "../constants";

export default function ZiweiFrame({ chartMeta, hidden, onChartField, onCellField, onStemDrop, onStemClear, stemDropCell }) {
  const rootRef = useRef(null);
  const meta = syncBureauFields({ ...(chartMeta || defaultChartMeta()) });

  useLayoutEffect(() => {
    if (hidden) return;
    const box = rootRef.current?.querySelector(".ziwei-center");
    const left = rootRef.current?.querySelector(".center-left");
    if (!box || !left) return;
    // 排位標準：「乾造甲子年十二月二十九日亥時生」
    // 月固定 2 字位、日固定 3 字位；字少則留空
    const applyCharLens = () => {
      const month = box.querySelector(`select[data-chart-field="month"]`);
      const day = box.querySelector(`select[data-chart-field="day"]`);
      if (month) month.style.setProperty("--char-len", "2");
      if (day) day.style.setProperty("--char-len", "3");
    };
    let fs = 22;
    box.style.setProperty("--center-fs", `${fs}px`);
    applyCharLens();
    const measureContent = () => [...left.children].reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
    // 與中線同高：扣除上下 padding（= rule inset）
    const styles = getComputedStyle(box);
    const avail = box.clientHeight - (parseFloat(styles.paddingTop) || 0) - (parseFloat(styles.paddingBottom) || 0);
    for (let i = 0; i < 12; i++) {
      if (avail <= 0 || measureContent() <= avail) break;
      fs -= 1;
      if (fs < 14) break;
      box.style.setProperty("--center-fs", `${fs}px`);
      applyCharLens();
    }
  }, [hidden, meta.zao, meta.yearStem, meta.yearBranch, meta.month, meta.day, meta.hour]);

  return (
    <div ref={rootRef} className="ziwei-frame" aria-label="紫微十二宮固定框架" hidden={hidden}>
      {CELL_KEYS.map((key) => {
        const values = meta.cells?.[key] || {};
        const label = CELL_LABELS[key];
        return (
          <div
            key={key}
            className={`ziwei-cell cell-${key}${stemDropCell === key ? " stem-drop" : ""}`}
            data-cell={key}
            onDragOver={(event) => onStemDrop?.(event, key, "over")}
            onDrop={(event) => onStemDrop?.(event, key, "drop")}
            onDragLeave={(event) => onStemDrop?.(event, key, "leave")}
          >
            <div className="cell-footer">
              <select
                className={`stem-slot${values.stem ? "" : " empty"}`}
                data-stem-slot=""
                aria-label={`${label}宮天干`}
                title="點選天干；選空白可清除"
                value={values.stem || ""}
                onChange={(e) => onCellField(key, "stem", e.target.value)}
                onDoubleClick={(e) => {
                  e.preventDefault();
                  onStemClear?.(key);
                }}
              >
                <option value="" />
                {stems.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <b>{label}</b>
              <input
                className="cell-corner"
                data-cell-field="corner"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={3}
                placeholder="流年"
                aria-label={`${label}宮流年`}
                title="流年：只可輸入數字"
                value={values.corner || ""}
                onChange={(e) => onCellField(key, "corner", e.target.value.replace(/\D/g, "").slice(0, 3))}
              />
              <div className="cell-dayun" aria-label={`${label}宮大運`}>
                <input
                  className="cell-dayun-num"
                  data-cell-field="rangeFrom"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  placeholder=""
                  aria-label={`${label}宮大運起`}
                  title="大運起始（數字）"
                  value={values.rangeFrom || ""}
                  onChange={(e) => onCellField(key, "rangeFrom", e.target.value.replace(/\D/g, "").slice(0, 3))}
                />
                <span className="cell-dayun-dash" aria-hidden="true">－</span>
                <input
                  className="cell-dayun-num"
                  data-cell-field="rangeTo"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  placeholder=""
                  aria-label={`${label}宮大運迄`}
                  title="大運結束（數字）"
                  value={values.rangeTo || ""}
                  onChange={(e) => onCellField(key, "rangeTo", e.target.value.replace(/\D/g, "").slice(0, 3))}
                />
              </div>
            </div>
          </div>
        );
      })}
      <div className="ziwei-center">
        <div className="center-left">
          <div className={`center-zao-wrap${meta.zao ? "" : " is-empty"}`}>
            {meta.zao ? (
              <span className="center-zao-text" aria-hidden="true">
                {[...meta.zao].map((ch, i) => (
                  <i key={`${ch}-${i}`}>{ch}</i>
                ))}
              </span>
            ) : null}
            <select
              className={`center-zao${meta.zao ? "" : " is-empty"}`}
              data-chart-field="zao"
              aria-label="乾造或坤造"
              value={meta.zao || ""}
              onChange={(e) => onChartField("zao", e.target.value)}
            >
              <option value="" />
              <option value="乾造">乾造</option>
              <option value="坤造">坤造</option>
            </select>
          </div>
          <div className="center-year-row">
            <select
              className={meta.yearStem ? "" : "is-empty"}
              data-chart-field="yearStem"
              aria-label="年天干"
              value={meta.yearStem || ""}
              onChange={(e) => onChartField("yearStem", e.target.value)}
            >
              <option value="" />
              {stems.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              className={meta.yearBranch ? "" : "is-empty"}
              data-chart-field="yearBranch"
              aria-label="年地支"
              value={meta.yearBranch || ""}
              onChange={(e) => onChartField("yearBranch", e.target.value)}
            >
              <option value="" />
              {branches.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <span>年</span>
          </div>
          <div className="center-row">
            <select
              className={meta.month ? "" : "is-empty"}
              data-chart-field="month"
              aria-label="出生月"
              value={meta.month || ""}
              onChange={(e) => onChartField("month", e.target.value)}
            >
              <option value="" />
              {MONTHS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <span>月</span>
          </div>
          <div className="center-row">
            <select
              className={meta.day ? "" : "is-empty"}
              data-chart-field="day"
              aria-label="出生日"
              value={meta.day || ""}
              onChange={(e) => onChartField("day", e.target.value)}
            >
              <option value="" />
              {DAYS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <span>日</span>
          </div>
          <div className="center-row">
            <select
              className={meta.hour ? "" : "is-empty"}
              data-chart-field="hour"
              aria-label="出生時辰"
              value={meta.hour || ""}
              onChange={(e) => onChartField("hour", e.target.value)}
            >
              <option value="" />
              {branches.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <span>時</span>
          </div>
          <span className="center-sheng">生</span>
        </div>
        <div className="center-rule" aria-hidden="true" />
        <div className="center-right">
          <div className="center-right-top">
            <select
              className={`center-pick${meta.polarity ? "" : " is-empty"}`}
              data-chart-field="polarity"
              aria-label="陰陽"
              value={meta.polarity || ""}
              onChange={(e) => onChartField("polarity", e.target.value)}
            >
              <option value="" />
              <option value="陽">陽</option>
              <option value="陰">陰</option>
            </select>
            <select
              className={`center-pick${meta.gender ? "" : " is-empty"}`}
              data-chart-field="gender"
              aria-label="男女"
              value={meta.gender || ""}
              onChange={(e) => onChartField("gender", e.target.value)}
            >
              <option value="" />
              <option value="男">男</option>
              <option value="女">女</option>
            </select>
          </div>
          <div className="center-right-bot">
            <select
              className={`center-pick${meta.bureauElement ? "" : " is-empty"}`}
              data-chart-field="bureauElement"
              aria-label="五行"
              value={meta.bureauElement || ""}
              onChange={(e) => onChartField("bureauElement", e.target.value)}
            >
              <option value="" />
              {BUREAU_ELEMENTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              className={`center-pick${meta.bureauNum ? "" : " is-empty"}`}
              data-chart-field="bureauNum"
              aria-label="局數"
              value={meta.bureauNum || ""}
              onChange={(e) => onChartField("bureauNum", e.target.value)}
            >
              <option value="" />
              {BUREAU_NUMS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <span>局</span>
          </div>
        </div>
      </div>
    </div>
  );
}
