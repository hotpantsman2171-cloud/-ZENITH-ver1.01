import { useState, useEffect, createContext, useContext } from "react";

// ── APIキー管理 ──
const ApiKeyContext = createContext({ apiKey: "", setApiKey: () => {} });
const useApiKey = () => useContext(ApiKeyContext);

const SAMPLE = {
  budget: { categories: { 食費: 30000, 外食: 15000, 娯楽: 20000, ショッピング: 20000, 交通費: 15000 } },
  spent:  { 食費: 32500, 外食: 8400, 娯楽: 22800, ショッピング: 6800, 交通費: 3200 },
  lastMonth: { 食費: 22000, 外食: 18000, 娯楽: 9800, ショッピング: 8200, 交通費: 4100 },
  month: "2026年2月",
  card: "三井住友プラチナプリファード",
  today: 14,
  daysInMonth: 28,
  monthlyData: [
    { month: "10月", total: 198000, spent: { 食費: 18000, 外食: 7200, 娯楽: 8500, ショッピング: 5200, 交通費: 2800 } },
    { month: "11月", total: 210000, spent: { 食費: 21000, 外食: 9800, 娯楽: 12000, ショッピング: 7400, 交通費: 3100 } },
    { month: "12月", total: 245000, spent: { 食費: 24000, 外食: 14000, 娯楽: 18000, ショッピング: 11000, 交通費: 4200 } },
    { month: "1月",  total: 220000, spent: { 食費: 20000, 外食: 10000, 娯楽: 11000, ショッピング: 8500, 交通費: 3800 } },
    { month: "2月",  total: 254683, spent: { 食費: 19200, 外食: 8400, 娯楽: 14300, ショッピング: 6800, 交通費: 3200 } },
  ],
  heatmap: [
    [0,800,0,1200,0,0,5100],[1540,0,650,650,0,2000,0],[1224,4266,0,0,0,7030,580],
    [0,0,0,0,0,1760,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0,0,0,0],
  ],
  recentTx: [
    { date: "02/13", name: "マイニンテンドーストア", amount: 7030, cat: "娯楽" },
    { date: "02/13", name: "ダイソー", amount: 330, cat: "ショッピング" },
    { date: "02/13", name: "ダイソー", amount: 280, cat: "ショッピング" },
    { date: "02/12", name: "セブンイレブン", amount: 481, cat: "食費" },
    { date: "02/12", name: "大東建託パートナーズ", amount: 58556, cat: "住居費" },
    { date: "02/11", name: "ローソン", amount: 1224, cat: "食費" },
    { date: "02/11", name: "楽天モバイル通信料", amount: 4266, cat: "通信費" },
    { date: "02/09", name: "AMAZON.CO.JP", amount: 982, cat: "ショッピング" },
    { date: "02/09", name: "ファミリーマート", amount: 747, cat: "食費" },
    { date: "02/09", name: "スシロー テイクアウト", amount: 5140, cat: "外食" },
    { date: "02/08", name: "ダイソー", amount: 2750, cat: "ショッピング" },
    { date: "02/08", name: "GOOGLE PLAY JAPAN", amount: 650, cat: "娯楽" },
    { date: "02/07", name: "セブンイレブン", amount: 287, cat: "食費" },
    { date: "02/07", name: "マクドナルド", amount: 1540, cat: "外食" },
    { date: "02/06", name: "ローソン", amount: 1117, cat: "食費" },
  ],
};

const CAT_COLORS = {
  食費:        { from: "#0e6e2a", to: "#3ecf6e", bg: "#0e2a14", text: "#3ecf6e", pct: "#1e4a28" },
  外食:        { from: "#086660", to: "#4ecdc4", bg: "#0a1e1c", text: "#4ecdc4", pct: "#1e4a46" },
  娯楽:        { from: "#7a4d00", to: "#f7b731", bg: "#251e10", text: "#f7b731", pct: "#4a3a10" },
  ショッピング:  { from: "#3d2fb0", to: "#a29bfe", bg: "#1a1535", text: "#a29bfe", pct: "#2e2860" },
  交通費:      { from: "#5a1a6e", to: "#d884f7", bg: "#1e0f2a", text: "#d884f7", pct: "#3a1a50" },
};
const DEFAULT_COLOR = { from: "#5a1a6e", to: "#d884f7", bg: "#1e0f2a", text: "#d884f7", pct: "#3a1a50" };

// ── GaugeBar（修正版）──
// 通常時：左から使用済みゲージ（緑〜黄〜赤グラデ）、右は暗いグレー
// 超過時：ゲージ全体を使用済み扱い（100%）で埋め、さらに0地点から右に赤ゲージが伸びる
function GaugeBar({ pct, carryOver, totalBudget, remaining: remainingAmt }) {
  const isOver = pct > 100;
  // 超過分の%（最大100%表示にクランプ）
  const overPct = isOver ? Math.min(pct - 100, 100) : 0;

  // 通常ゲージの幅（超過時は100%固定）
  const normalWidth = isOver ? 100 : pct;

  const [filledWidth, setFilledWidth] = useState(0);
  const [overWidth, setOverWidth] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setFilledWidth(normalWidth), 150);
    return () => clearTimeout(t);
  }, [normalWidth]);

  useEffect(() => {
    const t = setTimeout(() => setOverWidth(overPct), 400);
    return () => clearTimeout(t);
  }, [overPct]);

  // 通常ゲージの色：残り割合（残り = 100 - pct）で判定
  const remaining = 100 - pct;
  const normalColor = remaining < 20
    ? { from: "#8a1515", to: "#fc5c65" }
    : remaining < 40
    ? { from: "#7a4d00", to: "#f7b731" }
    : { from: "#086660", to: "#4ecdc4" };

  // 超過時のサブゲージ繰越
  const isPlus = carryOver >= 0;
  const subPct = totalBudget > 0 ? Math.min(Math.abs(carryOver) / totalBudget * 100, 100) : 0;
  const [subWidth, setSubWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setSubWidth(subPct), 400);
    return () => clearTimeout(t);
  }, [subPct]);

  return (
    <div>
      {/* メインゲージ */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ flex: 1, position: "relative", height: 22, borderRadius: "4px 4px 0 0", overflow: "hidden", background: "#0d1020" }}>

          {/* 通常使用済みゲージ（左から） */}
          <div style={{
            position: "absolute", left: 0, top: 0, bottom: 0,
            width: `${filledWidth}%`,
            background: isOver
              ? "linear-gradient(90deg,#6a0808,#c03030)"
              : `linear-gradient(90deg,${normalColor.from},${normalColor.to})`,
            borderRadius: "4px 0 0 0", zIndex: 2,
            transition: "width 1s cubic-bezier(0.22,1,0.36,1)",
          }} />

          {/* 超過ゲージ（0地点から右に赤く伸びる、通常ゲージの上に重なる） */}
          {isOver && (
            <div style={{
              position: "absolute", left: 0, top: 0, bottom: 0,
              width: `${overWidth}%`,
              background: "linear-gradient(90deg,#a00000,#ff3030)",
              zIndex: 3,
              opacity: 0.75,
              transition: "width 0.9s cubic-bezier(0.22,1,0.36,1) 0.3s",
            }} />
          )}

          {/* 使用率%ラベル（内側左端に表示） */}
          {pct >= 20 && (
            <span style={{
              position: "absolute", left: 8, top: "50%",
              transform: "translateY(-50%)",
              fontSize: 11, color: "rgba(255,255,255,0.55)",
              fontFamily: "monospace", whiteSpace: "nowrap", zIndex: 4,
            }}>
              {pct}%{isOver ? " ⚠" : ""}
            </span>
          )}
        </div>

        {/* %ラベル（ゲージ外・使用率が低い場合） */}
        {pct < 20 && (
          <span style={{
            fontSize: 13,
            color: isOver ? "#fc5c65" : normalColor.to,
            fontFamily: "monospace", whiteSpace: "nowrap", flexShrink: 0,
          }}>
            {pct}%
          </span>
        )}
      </div>

      {/* サブゲージ（前月繰越） */}
      <div style={{ position: "relative", height: 8, borderRadius: "0 0 0 4px", overflow: "hidden", background: "#090b12" }}>
        <div style={{
          position: "absolute", left: 0, top: 0, bottom: 0,
          width: `${subWidth}%`,
          background: isPlus
            ? "linear-gradient(90deg,#0a4a38,#2aaa7a)"
            : "linear-gradient(90deg,#6a0808,#e03e3e)",
          borderRadius: "0 0 0 4px",
          transition: "width 0.9s cubic-bezier(0.22,1,0.36,1) 0.3s",
        }} />
      </div>

      {/* 前月繰越ラベル */}
      <div style={{ fontSize: 11, color: isPlus ? "#2a8060" : "#a03030", fontFamily: "monospace", marginTop: 3, paddingLeft: 2 }}>
        前月繰越 {isPlus ? "+" : "−"}¥{Math.abs(carryOver).toLocaleString()}
      </div>
    </div>
  );
}

function FlipCard({ cat, budget, spent, daysLeft, colors, onGoToSettings }) {
  const { apiKey } = useApiKey();
  const [flipped, setFlipped] = useState(false);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const rem = budget - spent;
  const daily = Math.max(0, Math.round(rem / daysLeft));
  const pct = Math.round(spent / budget * 100);

  const handleFlip = () => {
    if (!apiKey) { return; }
    setFlipped(f => !f);
    if (!comment && !loading) {
      setLoading(true);
      fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 60,
          messages: [{ role: "user", content: `家計簿アプリのカテゴリ別アドバイスを一言で。カテゴリ：${cat}、予算：¥${budget.toLocaleString()}、使用済：¥${spent.toLocaleString()}（${pct}%）、残り日数：${daysLeft}日、1日使える額：¥${daily.toLocaleString()}。25文字以内の日本語で具体的に。` }]
        })
      })
      .then(r => r.json())
      .then(d => setComment(d.content?.[0]?.text || "いいペースです"))
      .catch(() => setComment("いいペースです"))
      .finally(() => setLoading(false));
    }
  };

  return (
    <div onClick={apiKey ? handleFlip : undefined} style={{ cursor: apiKey ? "pointer" : "default", perspective: "800px", height: 160 }}>
      {!apiKey ? (
        <div style={{
          width: "100%", height: "100%", background: "#13161f", borderRadius: 4,
          border: `1px solid ${colors.from}33`,
          display: "flex", flexDirection: "column", overflow: "hidden",
        }}>
          <div style={{ height: 6, background: `linear-gradient(90deg, ${colors.from}44, ${colors.to}44)` }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 10 }}>
            <div style={{ fontSize: 18, opacity: 0.25 }}>🔒</div>
            <div style={{ fontSize: 11, color: colors.text, opacity: 0.4, textAlign: "center" }}>{cat}</div>
            <div style={{ fontSize: 9, color: "#2a3550", textAlign: "center", lineHeight: 1.4 }}>AIアドバイスは<br/>APIキーが必要</div>
            <button onClick={onGoToSettings} style={{ fontSize: 9, color: "#4ecdc4", background: "none", border: "1px solid #1e2235", borderRadius: 6, padding: "4px 8px", cursor: "pointer", marginTop: 2 }}>設定 ›</button>
          </div>
        </div>
      ) : (
      <div style={{
        position: "relative", width: "100%", height: "100%",
        transformStyle: "preserve-3d",
        transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
        transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
      }}>
        {/* 表面 */}
        <div style={{
          position: "absolute", inset: 0, backfaceVisibility: "hidden",
          background: "#13161f", borderRadius: 4, border: `1px solid ${colors.from}55`,
          display: "flex", flexDirection: "column", overflow: "hidden"
        }}>
          <div style={{ height: 6, background: `linear-gradient(90deg, ${colors.from}, ${colors.to})` }} />
          <div style={{ flex: 1, padding: "12px 12px 10px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 7, height: 7, borderRadius: 2, background: colors.to }} />
              <div style={{ fontSize: 13, color: colors.text, opacity: 0.85, fontWeight: 500 }}>{cat}</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 9, color: "#3a3d4a", letterSpacing: 2, marginBottom: 4 }}>1日あたり</div>
              <div style={{ fontSize: 26, fontWeight: 500, fontFamily: "monospace", color: colors.text, lineHeight: 1 }}>¥{daily.toLocaleString()}</div>
            </div>
            <div style={{ borderTop: `1px solid ${colors.from}33`, paddingTop: 8 }}>
              <div style={{ fontSize: 9, color: "#3a3d4a", letterSpacing: 1, marginBottom: 3 }}>残り / 予算</div>
              <div style={{ fontSize: 11, fontFamily: "monospace", color: colors.text, opacity: 0.7 }}>
                ¥{rem.toLocaleString()}<span style={{ color: "#3a3d4a" }}> / ¥{budget.toLocaleString()}</span>
              </div>
              <div style={{ fontSize: 9, color: "#3a3d4a", marginTop: 2 }}>{pct}% 使用</div>
            </div>
          </div>
          <div style={{ padding: "4px 12px 8px", textAlign: "right" }}>
            <span style={{ fontSize: 8, color: "#1e2235" }}>tap ▸</span>
          </div>
        </div>
        {/* 裏面 */}
        <div style={{
          position: "absolute", inset: 0, backfaceVisibility: "hidden",
          transform: "rotateY(180deg)",
          background: `linear-gradient(160deg, ${colors.bg}, #0d0f16)`,
          borderRadius: 4, border: `1px solid ${colors.to}44`,
          display: "flex", flexDirection: "column", overflow: "hidden"
        }}>
          <div style={{ height: 6, background: `linear-gradient(90deg, ${colors.from}, ${colors.to})` }} />
          <div style={{ flex: 1, padding: "12px 12px 10px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 7, height: 7, borderRadius: 2, background: colors.to }} />
              <div style={{ fontSize: 9, color: colors.text, opacity: 0.5, letterSpacing: 2 }}>AI ADVICE</div>
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center", padding: "8px 0" }}>
              {loading ? (
                <div style={{ fontSize: 10, color: "#2a3550", fontFamily: "monospace" }}>分析中...</div>
              ) : (
                <div style={{ fontSize: 14, color: colors.text, lineHeight: 1.6 }}>"{comment}"</div>
              )}
            </div>
            <div style={{ borderTop: `1px solid ${colors.from}33`, paddingTop: 8 }}>
              <div style={{ fontSize: 11, color: colors.text, opacity: 0.5 }}>{cat}</div>
            </div>
          </div>
          <div style={{ padding: "4px 12px 8px", textAlign: "right" }}>
            <span style={{ fontSize: 8, color: "#1e2235" }}>◂ tap</span>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

function CategoryGaugeBar({ spent, budget, lastMonthSpent, colors, delay }) {
  const pct = Math.round(spent / budget * 100);
  const [width, setWidth] = useState(0);
  const [subWidth, setSubWidth] = useState(0);

  const carryOver = lastMonthSpent !== undefined ? budget - lastMonthSpent : null;
  const isPlus = carryOver !== null && carryOver >= 0;
  const subPct = carryOver !== null && budget > 0 ? Math.min(Math.abs(carryOver) / budget * 100, 100) : 0;

  const pctInside = pct >= 20;
  const pctOutside = !pctInside;

  useEffect(() => { const t = setTimeout(() => setWidth(pct), 200 + delay); return () => clearTimeout(t); }, [pct, delay]);
  useEffect(() => { const t = setTimeout(() => setSubWidth(subPct), 400 + delay); return () => clearTimeout(t); }, [subPct, delay]);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ flex: 1, position: "relative", height: 18, borderRadius: "4px 4px 0 0", overflow: "hidden", background: `linear-gradient(90deg,${colors.bg},${colors.bg}cc)` }}>
          <div style={{
            height: 18, width: `${width}%`,
            background: `linear-gradient(90deg,${colors.from},${colors.to})`,
            borderRadius: "4px 0 0 0", position: "absolute", zIndex: 2,
            transition: "width 0.9s cubic-bezier(0.22,1,0.36,1)",
          }} />
          {pctInside && (
            <span style={{ position: "absolute", left: 6, top: "50%", transform: "translateY(-50%)", fontSize: 11, color: "rgba(255,255,255,0.55)", fontFamily: "monospace", whiteSpace: "nowrap", zIndex: 3 }}>
              {pct}%
            </span>
          )}
        </div>
        {pctOutside && (
          <span style={{ fontSize: 12, color: colors.pct, fontFamily: "monospace", whiteSpace: "nowrap", flexShrink: 0 }}>
            {pct}%
          </span>
        )}
      </div>
      {carryOver !== null && (
        <>
          <div style={{ position: "relative", height: 7, borderRadius: "0 0 0 4px", overflow: "hidden", background: "#090b12" }}>
            {isPlus ? (
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${subWidth}%`, background: "linear-gradient(90deg,#0a4a38,#2aaa7a)", borderRadius: "0 0 0 4px", transition: "width 0.9s cubic-bezier(0.22,1,0.36,1) 0.3s" }} />
            ) : (
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${subWidth}%`, background: "linear-gradient(90deg,#6a0808,#e03e3e)", borderRadius: "0 0 0 4px", transition: "width 0.9s cubic-bezier(0.22,1,0.36,1) 0.3s" }} />
            )}
          </div>
          <div style={{ fontSize: 10, color: isPlus ? "#2a8060" : "#a03030", fontFamily: "monospace", marginTop: 3, paddingLeft: 2 }}>
            前月繰越 {isPlus ? "+" : "−"}¥{Math.abs(carryOver).toLocaleString()}
          </div>
        </>
      )}
    </div>
  );
}

function AIComment({ totalSpent, totalBudget, topCat, daysLeft, daysInMonth, today, onGoToSettings }) {
  const { apiKey } = useApiKey();
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);

  const dailyAvg = today > 0 ? Math.round(totalSpent / today) : 0;
  const projectedTotal = dailyAvg * daysInMonth;
  const onTrack = projectedTotal <= totalBudget;
  const projectedDiff = Math.abs(projectedTotal - totalBudget);
  const pct = Math.round(totalSpent / totalBudget * 100);

  useEffect(() => {
    if (!apiKey) { setLoading(false); return; }
    const key = `zenith_comment_${totalSpent}`;
    const cached = sessionStorage.getItem(key);
    if (cached) { setComment(cached); setLoading(false); return; }
    fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514", max_tokens: 80,
        messages: [{ role: "user", content: `家計簿アプリのAIコメント。予算消化${pct}%、残り${daysLeft}日、このペースだと月末に予算を${onTrack ? `¥${projectedDiff.toLocaleString()}下回る` : `¥${projectedDiff.toLocaleString()}超過する`}見込み、最多支出は${topCat}。25文字以内の日本語で具体的アドバイスを一言。` }]
      })
    })
    .then(r => r.json())
    .then(d => { const t = d.content?.[0]?.text || ""; sessionStorage.setItem(key, t); setComment(t); })
    .catch(() => setComment(""))
    .finally(() => setLoading(false));
  }, [totalSpent, apiKey]);

  if (!apiKey) {
    return <AILock label="AI INSIGHT" onGoToSettings={onGoToSettings} />;
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <div style={{
          padding: "5px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700,
          background: onTrack ? "#071a12" : "#1a0808",
          color: onTrack ? "#3ecf6e" : "#fc5c65",
          border: `1px solid ${onTrack ? "#1e5a30" : "#5a1515"}`
        }}>
          {onTrack ? "✓ 予算内ペース" : "⚠ 超過ペース"}
        </div>
        <div style={{ fontSize: 12, color: "#556677", fontFamily: "monospace" }}>
          予測：{onTrack ? "-" : "+"}¥{projectedDiff.toLocaleString()}
        </div>
      </div>
      <div style={{ fontSize: 14, color: loading ? "#2a3550" : "#4ecdc4", fontFamily: "monospace", letterSpacing: 0.5, lineHeight: 1.5 }}>
        {loading ? "AI分析中..." : `"${comment}"`}
      </div>
    </div>
  );
}

// ── AIロックバナー（APIキーなし時に表示） ──
function AILock({ label = "AI機能", onGoToSettings }) {
  return (
    <div style={{
      background: "#0d0f16", borderRadius: 10, padding: "14px 16px",
      border: "1px dashed #252a3a",
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <div style={{ fontSize: 20, flexShrink: 0, opacity: 0.4 }}>🔒</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, color: "#556677", marginBottom: 3 }}>{label}はAPIキーが必要です</div>
        <div style={{ fontSize: 11, color: "#2a3550" }}>設定画面でAnthropicのAPIキーを入力すると使えます</div>
      </div>
      <button onClick={onGoToSettings} style={{
        background: "none", border: "1px solid #252a3a", borderRadius: 8,
        color: "#4ecdc4", fontSize: 11, padding: "6px 12px", cursor: "pointer",
        whiteSpace: "nowrap", flexShrink: 0,
      }}>設定 ›</button>
    </div>
  );
}

// ── App本体をラップするProvider ──
export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("zenith_api_key") || "");
  const saveApiKey = (key) => {
    setApiKey(key);
    if (key) localStorage.setItem("zenith_api_key", key);
    else localStorage.removeItem("zenith_api_key");
  };
  return (
    <ApiKeyContext.Provider value={{ apiKey, setApiKey: saveApiKey }}>
      <AppInner />
    </ApiKeyContext.Provider>
  );
}

function AppInner() {
  const [tab, setTab] = useState("home");
  const [showAllTx, setShowAllTx] = useState(false);
  const [themeColor, setThemeColor] = useState("#4ecdc4");

  const cats = Object.entries(SAMPLE.budget.categories);
  const totalBudget    = cats.reduce((s, [, v]) => s + v, 0);
  const totalSpent     = Object.values(SAMPLE.spent).reduce((s, v) => s + v, 0);
  const totalRemaining = totalBudget - totalSpent;
  const totalPct       = Math.round(totalSpent / totalBudget * 100);
  const lastMonthTotal = Object.values(SAMPLE.lastMonth).reduce((s, v) => s + v, 0);
  const lastMonthCarryOver = totalBudget - lastMonthTotal;
  const diffAmt        = totalSpent - lastMonthTotal;
  const diffPct        = Math.round(Math.abs(diffAmt) / lastMonthTotal * 100);
  const daysLeft       = SAMPLE.daysInMonth - SAMPLE.today;
  const dailyAvg       = Math.round(totalSpent / SAMPLE.today);
  const dailyBudget    = Math.round(totalRemaining / daysLeft);
  const topCat         = Object.entries(SAMPLE.spent).sort((a, b) => b[1] - a[1])[0];

  const st = {
    app:      { background: "#0d0f16", minHeight: "100vh", color: "#e2e8f0", fontFamily: "'DM Sans', system-ui, sans-serif", paddingBottom: 80 },
    header:   { padding: "20px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
    card:     { background: "#13161f", borderRadius: 18, padding: 20, border: "1px solid #1e2235", margin: "0 16px 14px" },
    lbl:      { fontSize: 9, color: "#3a3d4a", letterSpacing: 2, marginBottom: 4 },
    divider:  { border: "none", borderTop: "1px solid #1a1d2a", margin: "14px 0" },
    nav:      { position: "fixed", bottom: 0, left: 0, right: 0, background: "#0d0f16", borderTop: "1px solid #1a1d2a", display: "flex", padding: "10px 0 16px" },
    navItem:  (a) => ({ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", opacity: a ? 1 : 0.3 }),
    navLabel: (a) => ({ fontSize: 9, color: a ? "#4ecdc4" : "#444", letterSpacing: 1, fontFamily: "monospace" }),
  };

  return (
    <div style={st.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500&family=DM+Mono:wght@400;500&display=swap');
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        .fu { animation: fadeUp 0.45s ease forwards; opacity: 0; }
      `}</style>

      {/* ヘッダー */}
      <div style={st.header}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontSize: 13, color: "#4ecdc4", fontWeight: 600, letterSpacing: 1 }}>銭</span>
          <span style={{ fontSize: 18, fontWeight: 600, color: "#c8cdd8", letterSpacing: 3 }}>ZENITH</span>
        </div>
        <div style={{ fontSize: 10, color: "#3a3d4a", background: "#151820", padding: "4px 10px", borderRadius: 20, border: "1px solid #1e2235", fontFamily: "monospace" }}>
          {SAMPLE.month}
        </div>
      </div>

      {tab === "home" && (<>
        {/* カード情報 */}
        <div className="fu" style={{ ...st.card, padding: "10px 20px", animationDelay: "0ms" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 12, color: "#8899aa" }}>{SAMPLE.card}</div>
            <div style={{ fontSize: 9, color: "#556677", fontFamily: "monospace", background: "#0d0f16", padding: "3px 8px", borderRadius: 4, border: "1px solid #1a1d2a" }}>**** 1234</div>
          </div>
        </div>

        {/* 全体ゲージ */}
        <div className="fu" style={{ ...st.card, animationDelay: "60ms" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }}>
            <div>
              <div style={st.lbl}>REMAINING</div>
              <div style={{ fontSize: 38, fontWeight: 500, fontFamily: "monospace", color: "#4ecdc4", lineHeight: 1, marginBottom: 2 }}>¥{totalRemaining.toLocaleString()}</div>
              <div style={{ fontSize: 10, color: "#2a2d38", fontFamily: "monospace" }}>/ ¥{totalBudget.toLocaleString()}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={st.lbl}>USED</div>
              <div style={{ fontSize: 24, fontWeight: 500, fontFamily: "monospace", color: "#8899aa" }}>
                ¥{totalSpent.toLocaleString()}<span style={{ fontSize: 13, color: "#2a3550" }}>/¥{totalBudget.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <GaugeBar pct={totalPct} carryOver={lastMonthCarryOver} totalBudget={totalBudget} remaining={totalRemaining} />
        </div>

        {/* AIコメント */}
        <div className="fu" style={{ ...st.card, animationDelay: "100ms", padding: "14px 20px" }}>
          <div style={{ fontSize: 10, color: "#1e4a46", letterSpacing: 1.5, marginBottom: 8 }}>AI INSIGHT</div>
          <AIComment totalSpent={totalSpent} totalBudget={totalBudget} topCat={topCat[0]} daysLeft={daysLeft} daysInMonth={SAMPLE.daysInMonth} today={SAMPLE.today} onGoToSettings={() => setTab("settings")} />
        </div>

        {/* カテゴリ別ゲージ */}
        <div className="fu" style={{ ...st.card, animationDelay: "120ms" }}>
          <div style={st.lbl}>CATEGORY</div>
          <hr style={st.divider} />
          {cats.map(([cat, budget], i) => {
            const spent   = SAMPLE.spent[cat] || 0;
            const pct     = Math.round(spent / budget * 100);
            const remaining = budget - spent;
            const colors  = CAT_COLORS[cat] || DEFAULT_COLOR;
            return (
              <div key={cat} style={{ marginBottom: i === cats.length - 1 ? 0 : 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ fontSize: 14, color: colors.text, opacity: 0.85, flexShrink: 0 }}>{cat}</div>
                  <div style={{ fontSize: 13, color: colors.text, fontFamily: "monospace", opacity: 0.55, flexShrink: 0 }}>¥{remaining.toLocaleString()}</div>
                  <div style={{ flex: 1 }} />
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                    <div style={{ fontSize: 9, color: "#3a3d4a", letterSpacing: 1.5 }}>USED</div>
                    <div style={{ fontSize: 14, fontFamily: "monospace", color: colors.text, whiteSpace: "nowrap" }}>
                      ¥{spent.toLocaleString()}<span style={{ color: "#556677", fontSize: 11 }}>/¥{budget.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <CategoryGaugeBar spent={spent} budget={budget} lastMonthSpent={SAMPLE.lastMonth[cat]} colors={colors} delay={i * 80} />
              </div>
            );
          })}
        </div>

        {/* インサイトカード */}
        <div className="fu" style={{ ...st.card, animationDelay: "180ms" }}>
          <div style={st.lbl}>INSIGHTS</div>
          <hr style={st.divider} />

          <div style={{ background: "#0d0f16", borderRadius: 10, padding: "14px 14px", border: "1px solid #1a1d2a", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid #1a1d2a" }}>
              <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5 }}>残り日数</div>
              <div style={{ fontSize: 32, fontWeight: 500, fontFamily: "monospace", color: "#8899aa", lineHeight: 1 }}>{daysLeft}</div>
              <div style={{ fontSize: 13, color: "#3a3d4a" }}>日</div>
            </div>
            <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 12 }}>1日あたり使える額 <span style={{color:"#1e4a46"}}>— タップでAIアドバイス</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {cats.map(([cat, budget]) => {
                const spent = SAMPLE.spent[cat] || 0;
                const colors = CAT_COLORS[cat] || DEFAULT_COLOR;
                return (
                  <FlipCard key={cat} cat={cat} budget={budget} spent={spent} daysLeft={daysLeft} colors={colors} onGoToSettings={() => setTab("settings")} />
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
            <div style={{ flex: 1, background: "#0d0f16", borderRadius: 10, padding: "10px 12px", border: "1px solid #1a1d2a" }}>
              <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 6 }}>日平均支出</div>
              <div style={{ fontSize: 24, fontWeight: 500, fontFamily: "monospace", color: "#8899aa", lineHeight: 1 }}>¥{dailyAvg.toLocaleString()}</div>
            </div>
            <div style={{ flex: 1, background: "#0d0f16", borderRadius: 10, padding: "10px 12px", border: "1px solid #1a1d2a" }}>
              <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 6 }}>先月比</div>
              <div style={{ fontSize: 22, fontWeight: 500, fontFamily: "monospace", color: diffAmt > 0 ? "#fc5c65" : "#3ecf6e", lineHeight: 1, marginBottom: 2 }}>
                {diffAmt > 0 ? "+" : "-"}¥{Math.abs(diffAmt).toLocaleString()}
              </div>
              <div style={{ fontSize: 11, color: diffAmt > 0 ? "#5a2020" : "#1e4a28", fontFamily: "monospace" }}>先月 ¥{lastMonthTotal.toLocaleString()}</div>
            </div>
          </div>

          <div style={{ background: "#0d0f16", borderRadius: 10, padding: "10px 12px", border: "1px solid #1a1d2a", marginBottom: 10 }}>
            <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 8 }}>今月最多カテゴリ</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: 2, background: (CAT_COLORS[topCat[0]] || DEFAULT_COLOR).to, flexShrink: 0 }} />
              <div style={{ fontSize: 20, fontWeight: 500, color: (CAT_COLORS[topCat[0]] || DEFAULT_COLOR).text }}>{topCat[0]}</div>
              <div style={{ flex: 1 }} />
              <div style={{ fontSize: 20, fontFamily: "monospace", color: "#8899aa" }}>¥{topCat[1].toLocaleString()}</div>
            </div>
          </div>

          <div style={{ background: "#0d0f16", borderRadius: 10, padding: "10px 12px", border: "1px solid #1a1d2a", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5 }}>直近の取引</div>
              <button onClick={() => setShowAllTx(true)} style={{
                background: "none", border: "1px solid #1e2235", borderRadius: 6,
                color: "#4ecdc4", fontSize: 11, padding: "4px 10px", cursor: "pointer",
                fontFamily: "monospace", letterSpacing: 0.5
              }}>すべてを見る ›</button>
            </div>
            {SAMPLE.recentTx.map((tx, i) => {
              const c = (CAT_COLORS[tx.cat] || DEFAULT_COLOR);
              return (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "10px 0",
                  borderBottom: i === SAMPLE.recentTx.length - 1 ? "none" : "1px solid #1a1d2a"
                }}>
                  <div style={{ fontSize: 12, color: "#3a3d4a", fontFamily: "monospace", width: 40, flexShrink: 0 }}>{tx.date}</div>
                  <div style={{ flex: 1, fontSize: 14, color: "#8899aa", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tx.name}</div>
                  <div style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: c.bg, color: c.text, flexShrink: 0 }}>{tx.cat}</div>
                  <div style={{ fontSize: 14, fontFamily: "monospace", color: c.text, flexShrink: 0 }}>¥{tx.amount.toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        </div>
      </>)}

      {tab === "graph" && (
        <GraphScreen monthlyData={SAMPLE.monthlyData} heatmap={SAMPLE.heatmap} cats={Object.keys(SAMPLE.budget.categories)} catColors={CAT_COLORS} defaultColor={DEFAULT_COLOR} card={st.card} lbl={st.lbl} divider={st.divider} onGoToSettings={() => setTab("settings")} />
      )}
      {tab === "scan" && (
        <ScanScreen card={st.card} lbl={st.lbl} divider={st.divider} />
      )}
      {tab === "settings" && (
        <SettingsScreen card={st.card} lbl={st.lbl} divider={st.divider} themeColor={themeColor} setThemeColor={setThemeColor} />
      )}

      <AllTransactions
        open={showAllTx}
        onClose={() => setShowAllTx(false)}
        transactions={SAMPLE.recentTx}
        catColors={CAT_COLORS}
        defaultColor={DEFAULT_COLOR}
      />

      {/* ボトムナビ */}
      <div style={st.nav}>
        {[
          { id: "home",     icon: "⊞", label: "HOME" },
          { id: "graph",    icon: "◎", label: "GRAPH" },
          { id: "scan",     icon: "⊕", label: "SCAN" },
          { id: "settings", icon: "◈", label: "SET" },
        ].map(({ id, icon, label }) => (
          <div key={id} style={st.navItem(tab === id)} onClick={() => setTab(id)}>
            <div style={{ fontSize: 18 }}>{icon}</div>
            <div style={st.navLabel(tab === id)}>{label}</div>
            {tab === id && <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#4ecdc4" }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── AIInsightCard ──
function AIInsightCard({ point, prompt, color, onGoToSettings }) {
  const { apiKey } = useApiKey();
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!apiKey) { setLoading(false); return; }
    fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 60,
        messages: [{ role: "user", content: prompt }] })
    })
    .then(r => r.json()).then(d => setComment(d.content?.[0]?.text || ""))
    .catch(() => setComment("")).finally(() => setLoading(false));
  }, [prompt, apiKey]);

  if (!apiKey) {
    return <AILock label="AI INSIGHT" onGoToSettings={onGoToSettings} />;
  }
  return (
    <div style={{ background: "#0d0f16", borderRadius: 10, padding: "12px 14px", border: `1px solid ${color}33`, marginTop: 14 }}>
      <div style={{ fontSize: 9, color: color, opacity: 0.6, letterSpacing: 1.5, marginBottom: 5 }}>AI INSIGHT</div>
      <div style={{ fontSize: 12, color: "#556677", marginBottom: 5 }}>{point}</div>
      <div style={{ fontSize: 13, color: color, lineHeight: 1.5 }}>
        {loading ? <span style={{ color: "#2a3550", fontFamily: "monospace" }}>分析中...</span> : `"${comment}"`}
      </div>
    </div>
  );
}

// ── InteractiveDonut ──
function InteractiveDonut({ cats, catColors, defaultColor }) {
  const [hovered, setHovered] = useState(null);
  const size = 220, cx = 110, cy = 110, r = 80, sw = 28;
  const circ = 2 * Math.PI * r;
  const total = cats.reduce((s, [, v]) => s + v, 0);
  let off = 0;
  const slices = cats.map(([cat, amt]) => {
    const c = catColors[cat] || defaultColor;
    const dash = (amt / total) * circ;
    const isHov = hovered === cat;
    const slice = (
      <circle key={cat} cx={cx} cy={cy} r={r} fill="none"
        stroke={isHov ? c.to : c.from + "99"}
        strokeWidth={isHov ? sw + 8 : sw}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={-off}
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: "all 0.2s", cursor: "pointer" }}
        onMouseEnter={() => setHovered(cat)}
        onMouseLeave={() => setHovered(null)}
      />
    );
    off += dash;
    return slice;
  });
  const hCat = hovered ? cats.find(([c]) => c === hovered) : null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        <div style={{ flexShrink: 0, position: "relative" }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1a1d27" strokeWidth={sw} />
            {slices}
            <text x={cx} y={cy - 8} textAnchor="middle" fontSize="11" fill="#3a3d4a" fontFamily="monospace">
              {hCat ? hCat[0] : "合計"}
            </text>
            <text x={cx} y={cy + 14} textAnchor="middle" fontSize="15" fill="#c8cdd8" fontFamily="monospace" fontWeight="500">
              ¥{(hCat ? hCat[1] : total).toLocaleString()}
            </text>
            {hCat && (
              <text x={cx} y={cy + 30} textAnchor="middle" fontSize="10" fill="#556677" fontFamily="monospace">
                {Math.round(hCat[1] / total * 100)}%
              </text>
            )}
          </svg>
        </div>
        <div style={{ flex: 1 }}>
          {[...cats].sort((a,b) => b[1]-a[1]).map(([cat, amt]) => {
            const c = catColors[cat] || defaultColor;
            const pct = Math.round(amt / total * 100);
            return (
              <div key={cat} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: c.to, flexShrink: 0 }} />
                <div style={{ fontSize: 16, color: c.text, opacity: 0.9 }}>{cat}</div>
                <div style={{ flex: 1, borderBottom: "1px dotted #1e2235", marginBottom: 2, marginLeft: 4, marginRight: 4 }} />
                <div style={{ fontSize: 13, color: c.pct, fontFamily: "monospace" }}>{pct}%</div>
                <div style={{ fontSize: 16, fontFamily: "monospace", color: "#778899", marginLeft: 3 }}>¥{amt.toLocaleString()}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── LineChart ──
function LineChart({ monthlyData, monthIdx, setMonthIdx }) {
  const W = 320, H = 200, PL = 72, PR = 12, PT = 32, PB = 28;
  const iW = W - PL - PR, iH = H - PT - PB;
  const totals = monthlyData.map(m => Object.values(m.spent).reduce((s, v) => s + v, 0));
  const rawMax = Math.max(...totals);
  const rawMin = Math.min(...totals);
  const step = rawMax > 100000 ? 50000 : rawMax > 50000 ? 20000 : rawMax > 20000 ? 10000 : 5000;
  const maxV = Math.ceil(rawMax / step) * step;
  const minV = Math.floor(rawMin * 0.9 / step) * step;
  const range = maxV - minV;
  const gridLines = [];
  for (let v = minV; v <= maxV; v += step) gridLines.push(v);
  const pts = totals.map((v, i) => ({
    x: PL + (i / (monthlyData.length - 1)) * iW,
    y: PT + iH - ((v - minV) / range) * iH,
    v, i
  }));
  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaD = `${pathD} L ${pts[pts.length-1].x} ${PT+iH} L ${pts[0].x} ${PT+iH} Z`;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="lg2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ecdc4" stopOpacity="0.2"/>
          <stop offset="100%" stopColor="#4ecdc4" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {gridLines.map((v, i) => {
        const y = PT + iH - ((v - minV) / range) * iH;
        return (
          <g key={i}>
            <line x1={PL} y1={y} x2={W-PR} y2={y} stroke="#1e2235" strokeWidth="1"/>
            <text x={PL-6} y={y+4} textAnchor="end" fontSize="9" fill="#2a3550" fontFamily="monospace">
              ¥{v.toLocaleString()}
            </text>
          </g>
        );
      })}
      <path d={areaD} fill="url(#lg2)"/>
      <path d={pathD} fill="none" stroke="#4ecdc4" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
      {pts.map((p, i) => (
        <text key={`lbl-${i}`} x={p.x} y={p.y - 10} textAnchor="middle" fontSize="9"
          fill={i === monthIdx ? "#4ecdc4" : "#2a4a5a"} fontFamily="monospace">
          ¥{p.v.toLocaleString()}
        </text>
      ))}
      {pts.map((p, i) => (
        <g key={i} onClick={() => setMonthIdx(i)} style={{ cursor: "pointer" }}>
          <circle cx={p.x} cy={p.y} r={i === monthIdx ? 7 : 4}
            fill={i === monthIdx ? "#4ecdc4" : "#0d0f16"}
            stroke={i === monthIdx ? "#4ecdc4" : "#2a4a5a"}
            strokeWidth="2"
            style={{ transition: "all 0.2s" }}/>
          <text x={p.x} y={PT+iH+18} textAnchor="middle" fontSize="10"
            fill={i === monthIdx ? "#4ecdc4" : "#3a3d4a"} fontFamily="monospace">
            {monthlyData[i].month}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── SingleCategoryChart ──
function SingleCategoryChart({ monthlyData, monthIdx, setMonthIdx, cats, catColors, defaultColor }) {
  const [catIdx, setCatIdx] = useState(0);
  const selCat = cats[catIdx];
  const c = catColors[selCat] || defaultColor;
  const prevCat = () => setCatIdx(i => (i - 1 + cats.length) % cats.length);
  const nextCat = () => setCatIdx(i => (i + 1) % cats.length);
  const values = monthlyData.map(m => m.spent[selCat] || 0);
  const maxV = Math.max(...values, 1);
  const W = 320, H = 180, PL = 60, PR = 12, PT = 32, PB = 28;
  const iW = W - PL - PR, iH = H - PT - PB;
  const step = maxV > 50000 ? 20000 : maxV > 20000 ? 10000 : maxV > 10000 ? 5000 : 2000;
  const gridMax = Math.ceil(maxV / step) * step;
  const arrowBtn = (onClick, label) => (
    <button onClick={onClick} style={{
      width: 36, background: "none", border: "1px solid #1e2235",
      borderRadius: 8, cursor: "pointer", color: "#8899aa", fontSize: 22,
      display: "flex", alignItems: "center", justifyContent: "center",
      alignSelf: "stretch", padding: 0, flexShrink: 0,
    }}>{label}</button>
  );
  return (
    <div>
      <div style={{ display: "flex", alignItems: "stretch", gap: 6 }}>
        {arrowBtn(prevCat, "‹")}
        <div style={{ flex: 1, overflow: "hidden" }}>
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
            {[0, 0.5, 1].map((t, i) => {
              const y = PT + iH * t;
              const v = Math.round(gridMax * (1 - t));
              return (
                <g key={i}>
                  <line x1={PL} y1={y} x2={W-PR} y2={y} stroke="#1e2235" strokeWidth="1"/>
                  <text x={PL-6} y={y+4} textAnchor="end" fontSize="9" fill="#2a3550" fontFamily="monospace">¥{v.toLocaleString()}</text>
                </g>
              );
            })}
            {monthlyData.map((m, i) => {
              const v = values[i];
              const bh = (v / gridMax) * iH;
              const totalBW = iW / monthlyData.length;
              const bw = totalBW * 0.55;
              const x = PL + i * totalBW + (totalBW - bw) / 2;
              const isActive = i === monthIdx;
              return (
                <g key={i} onClick={() => setMonthIdx(i)} style={{ cursor: "pointer" }}>
                  <rect x={x} y={PT + iH - bh} width={bw} height={bh}
                    fill={isActive ? c.to : c.from + "44"}
                    rx="3" style={{ transition: "all 0.3s" }}/>
                  <text x={x + bw/2} y={PT + iH - bh - 6} textAnchor="middle" fontSize="9"
                    fill={isActive ? c.text : "#2a4a5a"} fontFamily="monospace">
                    ¥{v.toLocaleString()}
                  </text>
                  <text x={x + bw/2} y={PT+iH+18} textAnchor="middle" fontSize="9"
                    fill={isActive ? c.text : "#3a3d4a"} fontFamily="monospace">
                    {m.month}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        {arrowBtn(nextCat, "›")}
      </div>
      <div style={{ display: "flex", gap: 0, marginTop: 14 }}>
        {cats.map((cat, idx) => {
          const cc = catColors[cat] || defaultColor;
          const isActive = cat === selCat;
          return (
            <button key={cat} onClick={() => setCatIdx(idx)} style={{
              flex: 1, padding: "14px 0", border: "none", cursor: "pointer",
              background: isActive ? cc.to : cc.bg,
              color: isActive ? "#0d0f14" : cc.text,
              fontSize: 12, fontWeight: isActive ? 700 : 400,
              borderRadius: idx === 0 ? "8px 0 0 8px" : idx === cats.length - 1 ? "0 8px 8px 0" : "0",
              borderRight: idx < cats.length - 1 ? `1px solid #0d0f14` : "none",
              transition: "all 0.2s", opacity: isActive ? 1 : 0.7,
            }}>{cat}</button>
          );
        })}
      </div>
    </div>
  );
}

// ── HeatMap ──
function HeatMap({ heatmap, year, month }) {
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const txByDay = {};
  heatmap.flat().forEach((amt, i) => { if (amt > 0) txByDay[i + 1] = amt; });
  const allAmts = Object.values(txByDay);
  const maxAmt = Math.max(...allAmts, 1);
  const getStyle = (amt) => {
    if (!amt) return { bg: "#0d0f16", border: "#141720", textColor: "#1e2235" };
    const r = amt / maxAmt;
    if (r < 0.15) return { bg: "#0a1f12", border: "#1a4028", textColor: "#2a7040" };
    if (r < 0.35) return { bg: "#0d3a1c", border: "#1a6035", textColor: "#3ecf6e" };
    if (r < 0.6)  return { bg: "#0a5530", border: "#4ecdc4aa", textColor: "#4ecdc4" };
    if (r < 0.8)  return { bg: "#5a3a00", border: "#f7b731aa", textColor: "#f7b731" };
    return             { bg: "#5a0f0f", border: "#fc5c65aa", textColor: "#fc5c65" };
  };
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return (
    <div>
      <div style={{ display: "flex", gap: 4, marginBottom: 6 }}>
        {days.map((d, i) => (
          <div key={d} style={{ flex: 1, fontSize: 10, color: i === 0 ? "#fc5c6588" : i === 6 ? "#4ecdc488" : "#3a3d4a", textAlign: "center", fontFamily: "monospace" }}>{d}</div>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} style={{ display: "flex", gap: 4, marginBottom: 4 }}>
          {week.map((day, di) => {
            if (!day) return <div key={di} style={{ flex: 1, height: 44 }} />;
            const amt = txByDay[day] || 0;
            const s = getStyle(amt);
            return (
              <div key={di} style={{
                flex: 1, height: 44, borderRadius: 4,
                background: s.bg, border: `1px solid ${s.border}`,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: 1
              }}>
                <span style={{ fontSize: 9, color: amt > 0 ? s.textColor : "#2a2d38", fontFamily: "monospace" }}>{day}</span>
                {amt > 0 && (
                  <span style={{ fontSize: 8, color: s.textColor, fontFamily: "monospace", fontWeight: 500, lineHeight: 1 }}>
                    ¥{amt.toLocaleString()}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ))}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
        {[
          { bg: "#0d0f16", border: "#141720", label: "¥0" },
          { bg: "#0a1f12", border: "#1a4028", label: "〜低" },
          { bg: "#0d3a1c", border: "#1a6035", label: "〜中" },
          { bg: "#0a5530", border: "#4ecdc4aa", label: "〜高" },
          { bg: "#5a3a00", border: "#f7b731aa", label: "〜多" },
          { bg: "#5a0f0f", border: "#fc5c65aa", label: "最多" },
        ].map((c, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div style={{ width: 14, height: 14, borderRadius: 3, background: c.bg, border: `1px solid ${c.border}` }} />
            <span style={{ fontSize: 10, color: "#3a3d4a" }}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── GraphScreen ──
function GraphScreen({ monthlyData, heatmap, cats, catColors, defaultColor, card, lbl, divider, onGoToSettings }) {
  const [monthIdx, setMonthIdx] = useState(monthlyData.length - 1);
  const [touchStart, setTouchStart] = useState(null);
  const current = monthlyData[monthIdx];
  const catEntries = cats.map(cat => [cat, current.spent[cat] || 0]);
  const total = catEntries.reduce((s, [, v]) => s + v, 0);
  const sortedCats = [...catEntries].sort((a, b) => b[1] - a[1]);
  const topCat = sortedCats[0];
  const prevMonth = monthIdx > 0 ? monthlyData[monthIdx - 1] : null;
  const prevTotal = prevMonth ? Object.values(prevMonth.spent).reduce((s, v) => s + v, 0) : null;
  const baseYear = 2025, baseMonth = 10;
  const curYear = baseYear + Math.floor((baseMonth - 1 + monthIdx) / 12);
  const curMonth = ((baseMonth - 1 + monthIdx) % 12) + 1;
  const handleTouchStart = (e) => setTouchStart(e.touches[0].clientX);
  const handleTouchEnd = (e) => {
    if (touchStart === null) return;
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0 && monthIdx < monthlyData.length - 1) setMonthIdx(i => i + 1);
      if (diff < 0 && monthIdx > 0) setMonthIdx(i => i - 1);
    }
    setTouchStart(null);
  };
  const st2 = { section: { background: "#13161f", borderRadius: 18, padding: 20, border: "1px solid #1e2235", margin: "0 16px 14px" } };
  return (
    <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "0 16px 14px", scrollbarWidth: "none" }}>
        {monthlyData.map((m, i) => (
          <button key={i} onClick={() => setMonthIdx(i)} style={{
            flexShrink: 0, padding: "10px 20px", borderRadius: 20, border: "none", cursor: "pointer",
            background: i === monthIdx ? "#4ecdc4" : "#151820",
            color: i === monthIdx ? "#0d0f14" : "#3a3d4a",
            fontSize: 13, fontWeight: i === monthIdx ? 700 : 400, fontFamily: "monospace",
            outline: i === monthIdx ? "none" : "1px solid #1e2235",
          }}>{m.month}</button>
        ))}
      </div>
      <div style={st2.section}>
        <div style={lbl}>カテゴリ別内訳 — {current.month}</div>
        <hr style={divider} />
        <InteractiveDonut cats={catEntries} catColors={catColors} defaultColor={defaultColor} />
        <AIInsightCard
          point={`${topCat[0]}が全体の${Math.round(topCat[1]/total*100)}%を占めています`}
          prompt={`家計簿。${topCat[0]}が${Math.round(topCat[1]/total*100)}%と最多。25文字以内の日本語でアドバイスを一言。`}
          color={(catColors[topCat[0]] || defaultColor).to}
          onGoToSettings={onGoToSettings}
        />
      </div>
      <div style={st2.section}>
        <div style={lbl}>カテゴリ別推移</div>
        <hr style={divider} />
        <SingleCategoryChart
          monthlyData={monthlyData} monthIdx={monthIdx} setMonthIdx={setMonthIdx}
          cats={cats} catColors={catColors} defaultColor={defaultColor}
        />
        <AIInsightCard
          point={`今月は${topCat[0]}の支出が最多です`}
          prompt={`家計簿カテゴリ別推移。今月最多は${topCat[0]}で¥${topCat[1].toLocaleString()}。25文字以内の日本語でアドバイスを一言。`}
          color={(catColors[topCat[0]] || defaultColor).to}
          onGoToSettings={onGoToSettings}
        />
      </div>
      <div style={st2.section}>
        <div style={lbl}>日別支出 ヒートMAP</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 14 }}>
          <button onClick={() => setMonthIdx(i => Math.max(0, i - 1))} disabled={monthIdx === 0} style={{
            width: 48, height: 48, background: "none", border: "1px solid #1e2235",
            borderRadius: 10, cursor: monthIdx === 0 ? "default" : "pointer",
            color: monthIdx === 0 ? "#1e2235" : "#8899aa", fontSize: 26,
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>‹</button>
          <div style={{ fontSize: 22, fontWeight: 500, color: "#c8cdd8", fontFamily: "monospace", letterSpacing: 1 }}>
            {curYear}年{curMonth}月
          </div>
          <button onClick={() => setMonthIdx(i => Math.min(monthlyData.length - 1, i + 1))} disabled={monthIdx === monthlyData.length - 1} style={{
            width: 48, height: 48, background: "none", border: "1px solid #1e2235",
            borderRadius: 10, cursor: monthIdx === monthlyData.length - 1 ? "default" : "pointer",
            color: monthIdx === monthlyData.length - 1 ? "#1e2235" : "#8899aa", fontSize: 26,
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>›</button>
        </div>
        <HeatMap heatmap={heatmap} year={curYear} month={curMonth} />
        <AIInsightCard
          point="支出が多い日と少ない日のパターンを確認できます"
          prompt="家計簿日別ヒートマップ。支出パターンから25文字以内の日本語でアドバイスを一言。"
          color="#4ecdc4"
          onGoToSettings={onGoToSettings}
        />
      </div>
      <div style={st2.section}>
        <div style={lbl}>月別推移</div>
        <hr style={divider} />
        <LineChart monthlyData={monthlyData} monthIdx={monthIdx} setMonthIdx={setMonthIdx} />
        {prevTotal && (
          <AIInsightCard
            point={total > prevTotal ? `先月より¥${(total-prevTotal).toLocaleString()}増加` : `先月より¥${(prevTotal-total).toLocaleString()}節約`}
            prompt={`家計簿月別推移。今月¥${total.toLocaleString()}、先月¥${prevTotal.toLocaleString()}。25文字以内の日本語でアドバイスを一言。`}
            color={total > prevTotal ? "#fc5c65" : "#3ecf6e"}
            onGoToSettings={onGoToSettings}
          />
        )}
      </div>
    </div>
  );
}

// ── AllTransactions ──
function AllTransactions({ open, onClose, transactions: initTx, catColors, defaultColor }) {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [txList, setTxList] = useState(initTx.map((t, i) => ({ ...t, id: i, memo: "" })));
  const [editingMemo, setEditingMemo] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [catMode, setCatMode] = useState("once");
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterMin, setFilterMin] = useState("");
  const [filterMax, setFilterMax] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const cats = Object.keys(catColors);
  const filtered = txList.filter(tx => {
    if (search && !tx.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterCat !== "all" && tx.cat !== filterCat) return false;
    if (filterMin && tx.amount < Number(filterMin)) return false;
    if (filterMax && tx.amount > Number(filterMax)) return false;
    return true;
  });
  useEffect(() => {
    if (open) { setMounted(true); setTimeout(() => setVisible(true), 10); }
    else { setVisible(false); setTimeout(() => setMounted(false), 400); }
  }, [open]);
  const saveMemo = (id, memo) => {
    setTxList(list => list.map(t => t.id === id ? { ...t, memo } : t));
    setEditingMemo(null);
  };
  const saveCat = (id, newCat) => {
    const tx = txList.find(t => t.id === id);
    setTxList(list => list.map(t => {
      if (catMode === "always" && t.name === tx.name) return { ...t, cat: newCat };
      if (t.id === id) return { ...t, cat: newCat };
      return t;
    }));
    setEditingCat(null);
  };
  if (!mounted) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100,
      background: "rgba(0,0,0,0.5)",
      opacity: visible ? 1 : 0,
      transition: "opacity 0.35s ease",
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        position: "absolute", top: 0, right: 0, bottom: 0, width: "100%",
        background: "#0d0f16",
        transform: visible ? "translateX(0)" : "translateX(100%)",
        transition: "transform 0.4s cubic-bezier(0.22,1,0.36,1)",
        display: "flex", flexDirection: "column", overflowY: "auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 12px", flexShrink: 0, borderBottom: "1px solid #1a1d2a" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ fontSize: 13, color: "#4ecdc4", fontWeight: 600, letterSpacing: 1 }}>銭</span>
            <span style={{ fontSize: 15, fontWeight: 600, color: "#c8cdd8", letterSpacing: 3 }}>ZENITH</span>
            <span style={{ fontSize: 11, color: "#3a3d4a", marginLeft: 6, fontFamily: "monospace" }}>/ 明細 · {txList.length}件</span>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "1px solid #1e2235", borderRadius: 8, color: "#8899aa", fontSize: 13, padding: "8px 16px", cursor: "pointer", fontFamily: "monospace" }}>✕ 閉じる</button>
        </div>
        <div style={{ padding: "12px 16px", flexShrink: 0, borderBottom: "1px solid #1a1d2a" }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="店名で検索..."
              style={{ flex: 1, background: "#13161f", border: "1px solid #252a3a", borderRadius: 8, padding: "10px 12px", color: "#c8cdd8", fontSize: 14, fontFamily: "inherit", outline: "none" }} />
            <button onClick={() => setShowFilter(v => !v)} style={{
              padding: "10px 14px", background: showFilter ? "#4ecdc4" : "#13161f",
              border: "1px solid #1e2235", borderRadius: 8, color: showFilter ? "#0d0f14" : "#556677",
              fontSize: 13, cursor: "pointer"
            }}>⊟</button>
          </div>
          {showFilter && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button onClick={() => setFilterCat("all")} style={{ padding: "6px 12px", borderRadius: 16, border: "none", cursor: "pointer", background: filterCat === "all" ? "#4ecdc4" : "#151820", color: filterCat === "all" ? "#0d0f14" : "#556677", fontSize: 11, outline: filterCat === "all" ? "none" : "1px solid #1e2235" }}>すべて</button>
                {cats.map(cat => {
                  const cc = catColors[cat] || defaultColor;
                  return <button key={cat} onClick={() => setFilterCat(cat)} style={{ padding: "6px 12px", borderRadius: 16, border: "none", cursor: "pointer", background: filterCat === cat ? cc.to : cc.bg, color: filterCat === cat ? "#0d0f14" : cc.text, fontSize: 11 }}>{cat}</button>;
                })}
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input value={filterMin} onChange={e => setFilterMin(e.target.value)} placeholder="¥ 最小" type="number"
                  style={{ flex: 1, background: "#13161f", border: "1px solid #252a3a", borderRadius: 8, padding: "8px 10px", color: "#c8cdd8", fontSize: 13, fontFamily: "monospace", outline: "none" }} />
                <span style={{ color: "#3a3d4a" }}>〜</span>
                <input value={filterMax} onChange={e => setFilterMax(e.target.value)} placeholder="¥ 最大" type="number"
                  style={{ flex: 1, background: "#13161f", border: "1px solid #252a3a", borderRadius: 8, padding: "8px 10px", color: "#c8cdd8", fontSize: 13, fontFamily: "monospace", outline: "none" }} />
              </div>
            </div>
          )}
          <div style={{ fontSize: 11, color: "#3a3d4a", fontFamily: "monospace", marginTop: 8 }}>{filtered.length}/{txList.length}件</div>
        </div>
        <div style={{ flex: 1, padding: "12px 16px 80px" }}>
          {txList.map((tx, i) => {
            const c = catColors[tx.cat] || defaultColor;
            const isEditMemo = editingMemo === tx.id;
            const isEditCat = editingCat === tx.id;
            return (
              <div key={tx.id} style={{ background: "#13161f", borderRadius: 14, border: "1px solid #1e2235", marginBottom: 10, overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px" }}>
                  <div style={{ fontSize: 12, color: "#3a3d4a", fontFamily: "monospace", width: 40, flexShrink: 0 }}>{tx.date}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, color: "#c8cdd8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 5 }}>{tx.name}</div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <button onClick={() => setEditingCat(isEditCat ? null : tx.id)} style={{
                        fontSize: 11, padding: "3px 10px", borderRadius: 6,
                        background: isEditCat ? c.to : c.bg,
                        color: isEditCat ? "#0d0f14" : c.text,
                        border: `1px solid ${c.from}44`, cursor: "pointer", fontFamily: "inherit"
                      }}>{tx.cat} ✎</button>
                      {tx.memo && <span style={{ fontSize: 11, color: "#556677", fontStyle: "italic" }}>"{tx.memo}"</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <div style={{ fontSize: 16, fontFamily: "monospace", color: c.text }}>¥{tx.amount.toLocaleString()}</div>
                    <button onClick={() => setEditingMemo(isEditMemo ? null : tx.id)} style={{
                      fontSize: 10, padding: "3px 8px", borderRadius: 6,
                      background: isEditMemo ? "#4ecdc4" : "#151820",
                      color: isEditMemo ? "#0d0f14" : "#556677",
                      border: "1px solid #1e2235", cursor: "pointer"
                    }}>✎ メモ</button>
                  </div>
                </div>
                {isEditCat && (
                  <div style={{ borderTop: "1px solid #1a1d2a", padding: "12px 16px", background: "#0d0f16" }}>
                    <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 10 }}>カテゴリ変更</div>
                    <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                      {[{ id: "once", label: "一度だけ" }, { id: "always", label: "永続的に（同じ店名すべて）" }].map(opt => (
                        <button key={opt.id} onClick={() => setCatMode(opt.id)} style={{
                          flex: 1, padding: "8px", border: "none", borderRadius: 8, cursor: "pointer",
                          background: catMode === opt.id ? "#4ecdc4" : "#151820",
                          color: catMode === opt.id ? "#0d0f14" : "#556677",
                          fontSize: 11, fontWeight: catMode === opt.id ? 700 : 400,
                          outline: catMode === opt.id ? "none" : "1px solid #1e2235"
                        }}>{opt.label}</button>
                      ))}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {cats.map(cat => {
                        const cc = catColors[cat] || defaultColor;
                        const isActive = cat === tx.cat;
                        return (
                          <button key={cat} onClick={() => saveCat(tx.id, cat)} style={{
                            padding: "8px 14px", borderRadius: 20, border: "none", cursor: "pointer",
                            background: isActive ? cc.to : cc.bg,
                            color: isActive ? "#0d0f14" : cc.text,
                            fontSize: 12, fontWeight: isActive ? 700 : 400,
                            outline: isActive ? "none" : `1px solid ${cc.from}44`,
                          }}>{cat}</button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {isEditMemo && (
                  <div style={{ borderTop: "1px solid #1a1d2a", padding: "12px 16px", background: "#0d0f16" }}>
                    <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 8 }}>メモを追加</div>
                    <MemoInput defaultValue={tx.memo} onSave={memo => saveMemo(tx.id, memo)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MemoInput({ defaultValue, onSave }) {
  const [val, setVal] = useState(defaultValue || "");
  return (
    <div style={{ display: "flex", gap: 8 }}>
      <input
        value={val}
        onChange={e => setVal(e.target.value)}
        placeholder="メモを入力..."
        style={{
          flex: 1, background: "#13161f", border: "1px solid #252a3a",
          borderRadius: 8, padding: "10px 12px", color: "#c8cdd8",
          fontSize: 14, fontFamily: "inherit", outline: "none"
        }}
      />
      <button onClick={() => onSave(val)} style={{
        padding: "10px 18px", background: "linear-gradient(135deg,#4ecdc4,#38b2ac)",
        border: "none", borderRadius: 8, color: "#0d0f14",
        fontSize: 14, fontWeight: 700, cursor: "pointer"
      }}>保存</button>
    </div>
  );
}

// ── HistorySlideIn ──
function HistorySlideIn({ open, onClose, history }) {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (open) { setMounted(true); setTimeout(() => setVisible(true), 10); }
    else { setVisible(false); setTimeout(() => setMounted(false), 400); }
  }, [open]);
  if (!mounted) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.5)", opacity: visible ? 1 : 0, transition: "opacity 0.35s ease" }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        position: "absolute", top: 0, right: 0, bottom: 0, width: "100%",
        background: "#0d0f16",
        transform: visible ? "translateX(0)" : "translateX(100%)",
        transition: "transform 0.4s cubic-bezier(0.22,1,0.36,1)",
        display: "flex", flexDirection: "column", overflowY: "auto",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 12px", flexShrink: 0, borderBottom: "1px solid #1a1d2a" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ fontSize: 13, color: "#4ecdc4", fontWeight: 600, letterSpacing: 1 }}>銭</span>
            <span style={{ fontSize: 15, fontWeight: 600, color: "#c8cdd8", letterSpacing: 3 }}>ZENITH</span>
            <span style={{ fontSize: 11, color: "#3a3d4a", marginLeft: 6, fontFamily: "monospace" }}>/ インポート履歴</span>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "1px solid #1e2235", borderRadius: 8, color: "#8899aa", fontSize: 13, padding: "8px 16px", cursor: "pointer", fontFamily: "monospace" }}>✕ 閉じる</button>
        </div>
        <div style={{ padding: "16px" }}>
          {history.map((h, i) => (
            <div key={i} style={{ background: "#13161f", borderRadius: 14, border: "1px solid #1e2235", padding: "16px", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#3ecf6e", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 17, color: "#c8cdd8", fontWeight: 500, marginBottom: 4 }}>{h.period}</div>
                  <div style={{ fontSize: 12, color: "#3a3d4a" }}>{h.card}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 24, fontWeight: 500, fontFamily: "monospace", color: "#4ecdc4", lineHeight: 1 }}>
                    {h.count}<span style={{ fontSize: 13, color: "#1e4a46", marginLeft: 3 }}>件</span>
                  </div>
                  <div style={{ fontSize: 11, color: "#3a3d4a", fontFamily: "monospace", marginTop: 4 }}>{h.date}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── ScanScreen ──
function ScanScreen({ card, lbl, divider }) {
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [manualForm, setManualForm] = useState({ date: "", name: "", amount: "", cat: "食費" });
  const [manualSaved, setManualSaved] = useState(false);
  const [history] = useState([
    { date: "2026/02/25", card: "三井住友プラチナ", count: 89, period: "2026年2月" },
    { date: "2026/01/20", card: "三井住友プラチナ", count: 74, period: "2026年1月" },
    { date: "2025/12/18", card: "三井住友プラチナ", count: 61, period: "2025年12月" },
    { date: "2025/11/22", card: "三井住友プラチナ", count: 55, period: "2025年11月" },
    { date: "2025/10/19", card: "三井住友プラチナ", count: 48, period: "2025年10月" },
  ]);
  const fileRef = React.useRef();
  const cats = ["食費", "外食", "娯楽", "ショッピング", "交通費"];
  const handleFile = (f) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const decoder = new TextDecoder("shift-jis");
        const text = decoder.decode(e.target.result);
        const dataLines = text.split(/\r?\n/).filter(l => /^\d{4}\/\d{2}\/\d{2}/.test(l));
        const seen = {};
        const duplicates = [];
        const anomalies = [];
        dataLines.forEach(line => {
          const parts = line.split(",");
          const key = `${parts[0]}_${parts[1]}_${parts[2]}`;
          if (seen[key]) duplicates.push(parts[1]?.trim());
          else seen[key] = true;
          const amt = parseInt(parts[2]);
          if (amt > 100000) anomalies.push({ name: parts[1]?.trim(), amt });
        });
        setPreview({
          lines: dataLines.length, filename: f.name, size: (f.size / 1024).toFixed(1),
          duplicates: [...new Set(duplicates)], anomalies
        });
      } catch {
        setPreview({ lines: "?", filename: f.name, size: (f.size / 1024).toFixed(1), duplicates: [], anomalies: [] });
      }
    };
    reader.readAsArrayBuffer(f);
  };
  const handleImport = () => {
    if (!preview) return;
    setImporting(true);
    setTimeout(() => {
      setImported({ count: preview.lines, period: "2026年3月" });
      setImporting(false);
      setPreview(null);
    }, 1800);
  };
  const handleManualSave = () => {
    if (!manualForm.date || !manualForm.name || !manualForm.amount) return;
    setManualSaved(true);
    setTimeout(() => {
      setManualSaved(false);
      setManualForm({ date: "", name: "", amount: "", cat: "食費" });
      setShowManual(false);
    }, 1500);
  };
  const inputStyle = {
    width: "100%", background: "#0a0c12", border: "1px solid #252a3a",
    borderRadius: 8, padding: "12px 14px", color: "#c8cdd8",
    fontSize: 15, fontFamily: "inherit", outline: "none", boxSizing: "border-box"
  };
  return (
    <div>
      <div className="fu" style={{ ...card, animationDelay: "0ms" }}>
        <div style={lbl}>CSV インポート</div>
        <hr style={divider} />
        <div
          onClick={() => fileRef.current.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
          style={{
            border: `2px dashed ${preview ? "#4ecdc4" : "#252a3a"}`,
            borderRadius: 14, padding: "36px 20px", textAlign: "center",
            cursor: "pointer", background: preview ? "#071a18" : "#0a0c12",
            transition: "all 0.3s"
          }}>
          <input ref={fileRef} type="file" accept=".csv" style={{ display: "none" }}
            onChange={e => handleFile(e.target.files[0])} />
          <div style={{ fontSize: 38, marginBottom: 12, color: preview ? "#4ecdc4" : "#2a3550" }}>⊕</div>
          <div style={{ fontSize: 17, color: preview ? "#4ecdc4" : "#8899aa", marginBottom: 6, fontWeight: 500 }}>
            {preview ? preview.filename : "タップしてCSVを選択"}
          </div>
          <div style={{ fontSize: 12, color: "#3a3d4a", fontFamily: "monospace" }}>
            {preview ? `${preview.size} KB · ${preview.lines}件検出` : "Vpass形式対応 · ドラッグ&ドロップも可"}
          </div>
        </div>
        {preview && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <div style={{ flex: 1, background: "#071a18", borderRadius: 12, padding: "18px", border: "1px solid #0e3a28", textAlign: "center" }}>
                <div style={{ fontSize: 10, color: "#1e6040", letterSpacing: 1.5, marginBottom: 8 }}>取引件数</div>
                <div style={{ fontSize: 38, fontWeight: 500, fontFamily: "monospace", color: "#4ecdc4", lineHeight: 1 }}>{preview.lines}</div>
                <div style={{ fontSize: 13, color: "#1e6040", marginTop: 6 }}>件</div>
              </div>
              <div style={{ flex: 1, background: preview.duplicates?.length ? "#1a0808" : "#0a1e12", borderRadius: 12, padding: "18px", border: `1px solid ${preview.duplicates?.length ? "#5a1515" : "#1a4a28"}`, textAlign: "center" }}>
                <div style={{ fontSize: 10, color: preview.duplicates?.length ? "#a03030" : "#1e6040", letterSpacing: 1.5, marginBottom: 8 }}>重複チェック</div>
                <div style={{ fontSize: 28, color: preview.duplicates?.length ? "#fc5c65" : "#3ecf6e", lineHeight: 1 }}>{preview.duplicates?.length ? "⚠" : "✓"}</div>
                <div style={{ fontSize: 13, color: preview.duplicates?.length ? "#fc5c65" : "#3ecf6e", marginTop: 6, fontWeight: 500 }}>{preview.duplicates?.length ? `${preview.duplicates.length}件重複` : "重複なし"}</div>
              </div>
            </div>
            {preview.anomalies?.length > 0 && (
              <div style={{ background: "#1a0e00", borderRadius: 10, padding: "12px 14px", border: "1px solid #4a3000", marginBottom: 14 }}>
                <div style={{ fontSize: 12, color: "#f7b731", fontWeight: 500, marginBottom: 6 }}>⚠ 高額取引が含まれています</div>
                {preview.anomalies.map((a, i) => (
                  <div key={i} style={{ fontSize: 12, color: "#8899aa" }}>{a.name} · <span style={{ color: "#f7b731", fontFamily: "monospace" }}>¥{a.amt.toLocaleString()}</span></div>
                ))}
              </div>
            )}
            <button onClick={handleImport} disabled={importing} style={{
              display: "block", width: "100%", padding: "18px", border: "none", borderRadius: 12,
              cursor: importing ? "default" : "pointer",
              background: importing ? "#1a2535" : "linear-gradient(135deg,#4ecdc4,#38b2ac)",
              color: importing ? "#3a3d4a" : "#0d0f14",
              fontSize: 16, fontWeight: 700, transition: "all 0.2s"
            }}>
              {importing ? "インポート中..." : "インポート実行 ›"}
            </button>
          </div>
        )}
        {imported && (
          <div style={{ marginTop: 16, background: "#071a12", borderRadius: 12, padding: "18px", border: "1px solid #1e5a30" }}>
            <div style={{ fontSize: 15, color: "#3ecf6e", marginBottom: 8, fontWeight: 500 }}>✓ インポート完了</div>
            <div style={{ fontSize: 15, color: "#8899aa" }}>
              <span style={{ color: "#4ecdc4" }}>{imported.period}</span> · <span style={{ color: "#4ecdc4", fontFamily: "monospace" }}>{imported.count}件</span>を追加しました
            </div>
          </div>
        )}
      </div>
      <div className="fu" style={{ ...card, animationDelay: "60ms" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={lbl}>手動入力</div>
          <button onClick={() => setShowManual(v => !v)} style={{
            background: showManual ? "#4ecdc4" : "none", border: "1px solid #1e2235",
            borderRadius: 8, color: showManual ? "#0d0f14" : "#556677",
            fontSize: 12, padding: "6px 14px", cursor: "pointer"
          }}>{showManual ? "閉じる" : "＋ 追加"}</button>
        </div>
        {showManual && (
          <>
            <hr style={divider} />
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 6 }}>日付</div>
                <input type="date" value={manualForm.date}
                  onChange={e => setManualForm(f => ({ ...f, date: e.target.value }))}
                  style={inputStyle} />
              </div>
              <div>
                <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 6 }}>店名・用途</div>
                <input type="text" value={manualForm.name} placeholder="例：コンビニ、ガソリン代"
                  onChange={e => setManualForm(f => ({ ...f, name: e.target.value }))}
                  style={inputStyle} />
              </div>
              <div>
                <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 6 }}>金額</div>
                <input type="number" value={manualForm.amount} placeholder="0"
                  onChange={e => setManualForm(f => ({ ...f, amount: e.target.value }))}
                  style={inputStyle} />
              </div>
              <div>
                <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 8 }}>カテゴリ <span style={{ color: "#1e4a46" }}>— よく使う順</span></div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {["外食", "食費", "ショッピング", ...cats.filter(c => !["外食","食費","ショッピング"].includes(c))].map(cat => {
                    const cc = CAT_COLORS[cat] || DEFAULT_COLOR;
                    const isActive = manualForm.cat === cat;
                    return (
                      <button key={cat} onClick={() => setManualForm(f => ({ ...f, cat }))} style={{
                        padding: "8px 16px", borderRadius: 20, border: "none", cursor: "pointer",
                        background: isActive ? cc.to : cc.bg,
                        color: isActive ? "#0d0f14" : cc.text,
                        fontSize: 13, fontWeight: isActive ? 700 : 400,
                        outline: isActive ? "none" : `1px solid ${cc.from}44`,
                      }}>{cat}</button>
                    );
                  })}
                </div>
              </div>
              <button onClick={handleManualSave} style={{
                padding: "16px", border: "none", borderRadius: 12, cursor: "pointer",
                background: manualSaved ? "#0a1e12" : "linear-gradient(135deg,#4ecdc4,#38b2ac)",
                color: manualSaved ? "#3ecf6e" : "#0d0f14",
                fontSize: 15, fontWeight: 700, transition: "all 0.3s"
              }}>
                {manualSaved ? "✓ 追加しました" : "取引を追加"}
              </button>
            </div>
          </>
        )}
      </div>
      <div className="fu" style={{ ...card, animationDelay: "120ms" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={lbl}>インポート履歴</div>
          <button onClick={() => setShowHistory(true)} style={{
            background: "none", border: "1px solid #1e2235", borderRadius: 6,
            color: "#4ecdc4", fontSize: 11, padding: "4px 10px", cursor: "pointer", fontFamily: "monospace"
          }}>すべて見る ›</button>
        </div>
        <hr style={divider} />
        {history.slice(0, 3).map((h, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderBottom: i === 2 ? "none" : "1px solid #1a1d2a" }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#3ecf6e", flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 17, color: "#c8cdd8", marginBottom: 4, fontWeight: 500 }}>{h.period}</div>
              <div style={{ fontSize: 12, color: "#3a3d4a" }}>{h.card}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 24, fontWeight: 500, fontFamily: "monospace", color: "#4ecdc4", lineHeight: 1 }}>
                {h.count}<span style={{ fontSize: 13, color: "#1e4a46", marginLeft: 3 }}>件</span>
              </div>
              <div style={{ fontSize: 11, color: "#3a3d4a", fontFamily: "monospace", marginTop: 4 }}>{h.date}</div>
            </div>
          </div>
        ))}
      </div>
      <HistorySlideIn open={showHistory} onClose={() => setShowHistory(false)} history={history} />
    </div>
  );
}

// ── SettingsScreen ──
function SettingsScreen({ card, lbl, divider, themeColor, setThemeColor }) {
  const { apiKey, setApiKey } = useApiKey();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [customColor, setCustomColor] = useState(themeColor);
  const [apiKeyInput, setApiKeyInput] = useState(apiKey);
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [categories, setCategories] = useState([
    { name: "食費",        color: "#3ecf6e", type: "変動費" },
    { name: "外食",        color: "#4ecdc4", type: "変動費" },
    { name: "娯楽",        color: "#f7b731", type: "変動費" },
    { name: "ショッピング", color: "#a29bfe", type: "変動費" },
    { name: "交通費",      color: "#d884f7", type: "変動費" },
    { name: "光熱費",      color: "#60a5fa", type: "固定費" },
    { name: "通信費",      color: "#f472b6", type: "固定費" },
    { name: "サブスク",    color: "#fb923c", type: "固定費" },
  ]);
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCat, setNewCat] = useState({ name: "", color: "#4ecdc4", type: "変動費" });
  const [editingCatIdx, setEditingCatIdx] = useState(null);
  const [editCat, setEditCat] = useState(null);

  const THEME_COLORS = [
    { name: "ミント",      color: "#2dd4bf", from: "#0f766e" },
    { name: "ティール",    color: "#4ecdc4", from: "#086660" },
    { name: "エメラルド",  color: "#34d399", from: "#065f46" },
    { name: "グリーン",    color: "#4ade80", from: "#15803d" },
    { name: "ライム",      color: "#a3e635", from: "#3f6212" },
    { name: "イエロー",    color: "#facc15", from: "#a16207" },
    { name: "アンバー",    color: "#fbbf24", from: "#b45309" },
    { name: "ゴールド",    color: "#ffd700", from: "#a08000" },
    { name: "オレンジ",    color: "#fb923c", from: "#c2410c" },
    { name: "コーラル",    color: "#ff9f7f", from: "#c05030" },
    { name: "ピンク",      color: "#f472b6", from: "#be185d" },
    { name: "フクシア",    color: "#e879f9", from: "#a21caf" },
    { name: "バイオレット", color: "#c084fc", from: "#7e22ce" },
    { name: "パープル",    color: "#a78bfa", from: "#6d28d9" },
    { name: "インディゴ",  color: "#818cf8", from: "#3730a3" },
    { name: "ブルー",      color: "#60a5fa", from: "#1d4ed8" },
    { name: "スカイ",      color: "#38bdf8", from: "#0369a1" },
    { name: "アクア",      color: "#22d3ee", from: "#0e7490" },
  ];

  const handleReset = () => {
    setResetDone(true);
    setTimeout(() => { setResetDone(false); setShowResetConfirm(false); }, 2000);
  };
  const addCategory = () => {
    if (!newCat.name.trim()) return;
    setCategories(c => [...c, { ...newCat }]);
    setNewCat({ name: "", color: "#4ecdc4", type: "変動費" });
    setShowAddCat(false);
  };
  const removeCategory = (idx) => setCategories(c => c.filter((_, i) => i !== idx));
  const toggleType = (idx) => setCategories(c => c.map((cat, i) => i === idx ? { ...cat, type: cat.type === "変動費" ? "固定費" : "変動費" } : cat));
  const startEdit = (idx) => { setEditingCatIdx(idx); setEditCat({ ...categories[idx] }); setShowAddCat(false); };
  const saveEdit = () => {
    if (!editCat.name.trim()) return;
    setCategories(c => c.map((cat, i) => i === editingCatIdx ? { ...editCat } : cat));
    setEditingCatIdx(null); setEditCat(null);
  };
  const inputSt = { background: "#0a0c12", border: "1px solid #252a3a", borderRadius: 8, padding: "10px 12px", color: "#c8cdd8", fontSize: 14, fontFamily: "inherit", outline: "none" };

  const handleSaveApiKey = () => {
    setApiKey(apiKeyInput.trim());
    setApiKeySaved(true);
    setTimeout(() => setApiKeySaved(false), 2000);
  };

  return (
    <div>
      {/* APIキー設定 */}
      <div className="fu" style={{ ...card, animationDelay: "0ms" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <div style={{ ...lbl, marginBottom: 0 }}>ANTHROPIC API KEY</div>
          {apiKey && (
            <div style={{ fontSize: 9, color: "#3ecf6e", background: "#071a12", border: "1px solid #1e5a30", borderRadius: 10, padding: "2px 8px", letterSpacing: 1 }}>✓ 設定済み</div>
          )}
        </div>
        <hr style={divider} />
        <div style={{ fontSize: 12, color: "#556677", marginBottom: 12, lineHeight: 1.6 }}>
          APIキーを設定するとAIアドバイス機能が使えます。キーは<span style={{ color: "#4ecdc4" }}>このデバイスにのみ保存</span>され、外部に送信されません。
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <div style={{ flex: 1, position: "relative" }}>
            <input
              type={apiKeyVisible ? "text" : "password"}
              value={apiKeyInput}
              onChange={e => setApiKeyInput(e.target.value)}
              placeholder="sk-ant-..."
              style={{
                width: "100%", background: "#0a0c12", border: `1px solid ${apiKey ? "#1e5a30" : "#252a3a"}`,
                borderRadius: 8, padding: "12px 40px 12px 14px", color: "#c8cdd8",
                fontSize: 13, fontFamily: "monospace", outline: "none", boxSizing: "border-box",
              }}
            />
            <button onClick={() => setApiKeyVisible(v => !v)} style={{
              position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
              background: "none", border: "none", cursor: "pointer", color: "#556677", fontSize: 14, padding: 4,
            }}>{apiKeyVisible ? "🙈" : "👁"}</button>
          </div>
          <button onClick={handleSaveApiKey} style={{
            padding: "12px 18px", border: "none", borderRadius: 8, cursor: "pointer", flexShrink: 0,
            background: apiKeySaved ? "#071a12" : "linear-gradient(135deg,#086660,#4ecdc4)",
            color: apiKeySaved ? "#3ecf6e" : "#0d0f14",
            fontSize: 13, fontWeight: 700, transition: "all 0.3s",
          }}>{apiKeySaved ? "✓ 保存" : "保存"}</button>
        </div>
        {apiKey && (
          <button onClick={() => { setApiKey(""); setApiKeyInput(""); }} style={{
            background: "none", border: "1px solid #3a1515", borderRadius: 8,
            color: "#fc5c65", fontSize: 12, padding: "8px 14px", cursor: "pointer",
          }}>APIキーを削除</button>
        )}
        <div style={{ marginTop: 12, fontSize: 11, color: "#2a3550", lineHeight: 1.6 }}>
          APIキーは <a href="https://console.anthropic.com/keys" target="_blank" rel="noopener noreferrer" style={{ color: "#4ecdc4" }}>console.anthropic.com</a> で取得できます
        </div>
      </div>

      <div className="fu" style={{ ...card, animationDelay: "40ms" }}>
        <div style={lbl}>テーマカラー</div>
        <hr style={divider} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10, marginBottom: 14 }}>
          {THEME_COLORS.map(t => {
            const isActive = themeColor === t.color;
            return (
              <button key={t.color} onClick={() => { setThemeColor(t.color); setCustomColor(t.color); }} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, background: "none", border: "none", cursor: "pointer", padding: 2 }}>
                <div style={{
                  width: "100%", aspectRatio: "1", borderRadius: 12,
                  background: `linear-gradient(135deg,${t.from},${t.color})`,
                  border: isActive ? `3px solid ${t.color}` : "3px solid transparent",
                  boxSizing: "border-box", transition: "all 0.2s",
                  transform: isActive ? "scale(1.1)" : "scale(1)"
                }} />
                <div style={{ fontSize: 9, color: isActive ? t.color : "#3a3d4a", textAlign: "center" }}>{t.name}</div>
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: "#0a0c12", borderRadius: 10, border: "1px solid #1e2235" }}>
          <div style={{ fontSize: 12, color: "#556677" }}>カスタム</div>
          <input type="color" value={customColor} onChange={e => { setCustomColor(e.target.value); setThemeColor(e.target.value); }}
            style={{ width: 44, height: 44, border: "none", borderRadius: 8, cursor: "pointer", background: "none", padding: 0 }} />
          <div style={{ flex: 1, fontSize: 13, fontFamily: "monospace", color: "#8899aa" }}>{customColor}</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: customColor, letterSpacing: 3, fontFamily: "monospace" }}>ZENITH</div>
        </div>
      </div>
      <div className="fu" style={{ ...card, animationDelay: "80ms" }}>
        <div style={lbl}>クレカ管理</div>
        <hr style={divider} />
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid #1a1d2a" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ecdc4" }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, color: "#c8cdd8", fontWeight: 500 }}>三井住友プラチナプリファード</div>
            <div style={{ fontSize: 11, color: "#3a3d4a", fontFamily: "monospace" }}>**** 1234 · Vpass</div>
          </div>
          <div style={{ fontSize: 11, color: "#fc5c65", cursor: "pointer", padding: "5px 10px", border: "1px solid #3a1515", borderRadius: 6 }}>削除</div>
        </div>
        <button style={{ display: "block", width: "100%", marginTop: 14, padding: "14px", border: "1px dashed #252a3a", borderRadius: 10, cursor: "pointer", background: "none", color: "#556677", fontSize: 14 }}>＋ カードを追加</button>
      </div>
      <div className="fu" style={{ ...card, animationDelay: "120ms" }}>
        <div style={lbl}>カテゴリ管理</div>
        <hr style={divider} />
        {categories.map((cat, i) => (
          <div key={i}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0", borderBottom: editingCatIdx === i ? "none" : (i === categories.length - 1 && editingCatIdx === null ? "none" : "1px solid #1a1d2a") }}>
              <div style={{ width: 14, height: 14, borderRadius: 4, background: cat.color, flexShrink: 0 }} />
              <div style={{ flex: 1, fontSize: 15, color: "#c8cdd8" }}>{cat.name}</div>
              <button onClick={() => toggleType(i)} style={{ fontSize: 10, padding: "4px 10px", borderRadius: 6, border: "none", cursor: "pointer", background: cat.type === "固定費" ? "#1a2035" : "#071a12", color: cat.type === "固定費" ? "#60a5fa" : "#3ecf6e" }}>{cat.type}</button>
              <button onClick={() => editingCatIdx === i ? setEditingCatIdx(null) : startEdit(i)} style={{ fontSize: 11, color: editingCatIdx === i ? "#4ecdc4" : "#8899aa", padding: "4px 8px", border: `1px solid ${editingCatIdx === i ? "#1e3a3a" : "#1e2235"}`, borderRadius: 6, background: "none", cursor: "pointer" }}>編集</button>
              <button onClick={() => removeCategory(i)} style={{ fontSize: 11, color: "#fc5c65", padding: "4px 8px", border: "1px solid #3a1515", borderRadius: 6, background: "none", cursor: "pointer" }}>削除</button>
            </div>
            {editingCatIdx === i && editCat && (
              <div style={{ background: "#0a0c12", borderRadius: 10, padding: "14px", border: "1px solid #252a3a", marginBottom: 8 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <input value={editCat.name} onChange={e => setEditCat(n => ({ ...n, name: e.target.value }))}
                    style={{ ...inputSt, width: "100%", boxSizing: "border-box" }} placeholder="カテゴリ名" />
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ fontSize: 12, color: "#556677" }}>カラー</div>
                    <input type="color" value={editCat.color} onChange={e => setEditCat(n => ({ ...n, color: e.target.value }))}
                      style={{ width: 44, height: 44, border: "none", borderRadius: 8, cursor: "pointer", padding: 0 }} />
                    <div style={{ flex: 1 }} />
                    {["変動費", "固定費"].map(t => (
                      <button key={t} onClick={() => setEditCat(n => ({ ...n, type: t }))} style={{
                        padding: "7px 14px", borderRadius: 8, border: "none", cursor: "pointer",
                        background: editCat.type === t ? (t === "固定費" ? "#1a2035" : "#071a12") : "#151820",
                        color: editCat.type === t ? (t === "固定費" ? "#60a5fa" : "#3ecf6e") : "#556677",
                        fontSize: 12, fontWeight: editCat.type === t ? 700 : 400,
                        outline: editCat.type === t ? "none" : "1px solid #1e2235"
                      }}>{t}</button>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={saveEdit} style={{ flex: 1, padding: "11px", border: "none", borderRadius: 8, cursor: "pointer", background: "linear-gradient(135deg,#086660,#4ecdc4)", color: "#0d0f14", fontSize: 14, fontWeight: 700 }}>保存</button>
                    <button onClick={() => setEditingCatIdx(null)} style={{ flex: 1, padding: "11px", border: "1px solid #1e2235", borderRadius: 8, cursor: "pointer", background: "none", color: "#8899aa", fontSize: 14 }}>キャンセル</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
        {showAddCat ? (
          <div style={{ marginTop: 14, background: "#0a0c12", borderRadius: 12, padding: "16px", border: "1px solid #252a3a" }}>
            <div style={{ fontSize: 10, color: "#3a3d4a", letterSpacing: 1.5, marginBottom: 12 }}>新しいカテゴリ</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input value={newCat.name} onChange={e => setNewCat(n => ({ ...n, name: e.target.value }))}
                placeholder="カテゴリ名" style={{ ...inputSt, width: "100%", boxSizing: "border-box" }} />
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <div style={{ fontSize: 12, color: "#556677" }}>カラー</div>
                <input type="color" value={newCat.color} onChange={e => setNewCat(n => ({ ...n, color: e.target.value }))}
                  style={{ width: 44, height: 44, border: "none", borderRadius: 8, cursor: "pointer", background: "none", padding: 0 }} />
                <div style={{ flex: 1 }} />
                {["変動費", "固定費"].map(t => (
                  <button key={t} onClick={() => setNewCat(n => ({ ...n, type: t }))} style={{
                    padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer",
                    background: newCat.type === t ? (t === "固定費" ? "#1a2035" : "#071a12") : "#151820",
                    color: newCat.type === t ? (t === "固定費" ? "#60a5fa" : "#3ecf6e") : "#556677",
                    fontSize: 12, fontWeight: newCat.type === t ? 700 : 400,
                    outline: newCat.type === t ? "none" : "1px solid #1e2235"
                  }}>{t}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={addCategory} style={{ flex: 1, padding: "12px", border: "none", borderRadius: 8, cursor: "pointer", background: "linear-gradient(135deg,#086660,#4ecdc4)", color: "#0d0f14", fontSize: 14, fontWeight: 700 }}>追加</button>
                <button onClick={() => setShowAddCat(false)} style={{ flex: 1, padding: "12px", border: "1px solid #1e2235", borderRadius: 8, cursor: "pointer", background: "none", color: "#8899aa", fontSize: 14 }}>キャンセル</button>
              </div>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowAddCat(true)} style={{ display: "block", width: "100%", marginTop: 14, padding: "14px", border: "1px dashed #252a3a", borderRadius: 10, cursor: "pointer", background: "none", color: "#556677", fontSize: 14 }}>＋ カテゴリを追加</button>
        )}
      </div>
      <div className="fu" style={{ ...card, animationDelay: "140ms" }}>
        <div style={lbl}>バックアップ</div>
        <hr style={divider} />
        <div style={{ display: "flex", gap: 10 }}>
          <button style={{ flex: 1, padding: "14px", border: "none", borderRadius: 10, cursor: "pointer", background: "linear-gradient(135deg,#086660,#4ecdc4)", color: "#0d0f14", fontSize: 14, fontWeight: 700 }}>エクスポート</button>
          <button style={{ flex: 1, padding: "14px", border: "1px solid #1e2235", borderRadius: 10, cursor: "pointer", background: "none", color: "#8899aa", fontSize: 14 }}>復元</button>
        </div>
      </div>
      <div className="fu" style={{ ...card, animationDelay: "180ms" }}>
        <div style={lbl}>データ管理</div>
        <hr style={divider} />
        {!showResetConfirm ? (
          <button onClick={() => setShowResetConfirm(true)} style={{ display: "block", width: "100%", padding: "14px", border: "1px solid #3a1515", borderRadius: 10, cursor: "pointer", background: "#0d0808", color: "#fc5c65", fontSize: 14, fontWeight: 500 }}>全データを削除・リセット</button>
        ) : resetDone ? (
          <div style={{ padding: "14px", background: "#071a12", borderRadius: 10, border: "1px solid #1e5a30", textAlign: "center" }}>
            <div style={{ fontSize: 15, color: "#3ecf6e", fontWeight: 500 }}>✓ リセット完了</div>
          </div>
        ) : (
          <div style={{ background: "#150808", borderRadius: 10, padding: "16px", border: "1px solid #4a1515" }}>
            <div style={{ fontSize: 14, color: "#fc5c65", marginBottom: 6, fontWeight: 500 }}>⚠ 本当に削除しますか？</div>
            <div style={{ fontSize: 13, color: "#8899aa", marginBottom: 14 }}>すべての取引データ・設定が削除されます。この操作は元に戻せません。</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={handleReset} style={{ flex: 1, padding: "12px", border: "none", borderRadius: 8, cursor: "pointer", background: "#fc5c65", color: "#0d0f14", fontSize: 14, fontWeight: 700 }}>削除する</button>
              <button onClick={() => setShowResetConfirm(false)} style={{ flex: 1, padding: "12px", border: "1px solid #1e2235", borderRadius: 8, cursor: "pointer", background: "none", color: "#8899aa", fontSize: 14 }}>キャンセル</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
