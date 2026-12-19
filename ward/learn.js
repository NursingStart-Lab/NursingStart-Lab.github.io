/**
 * NurseStart Lab｜API 通訊、動態教案設定載入、護理長查詢與一鍵輔導報表（方式 ③）
 */
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbxGbts2TSbvZR8WK0fr1WAFVzrDkp5HDXFjIHBfWiCYLczSI7oJ6s5G3iHNqTZO7VGTdQ/exec';

// 預設內建教案設定（會在啟動時自動向 Apps Script action=config 同步最新表 B 內容）
window.APP_CONFIG = {
  units: ['11B'],
  missions: [
    { num:'01', code:'M01', name:'午後的給藥時光', status:'已開放', open:true,  video:'case01-v6.mp4', mode:'藥袋圈選',   series:'給藥與輸液安全', passRule:'畫到對',         zone:1 },
    { num:'02', code:'M02', name:'幫浦大作戰',     status:'已開放', open:true,  video:'case02-v2.mp4', mode:'幫浦模擬',   series:'給藥與輸液安全', passRule:'記錄錯誤不卡關', zone:1 },
    { num:'03', code:'M03', name:'幫浦副本',       status:'已開放', open:true,  optional:true, video:'', mode:'自由練習副本', series:'給藥與輸液安全', passRule:'自由副本（不計分）', zone:1 },
    { num:'04', code:'M04', name:'護理站來訊',     status:'未開放', open:false, video:'',              mode:'觀察與單選', series:'給藥與輸液安全', passRule:'記錄錯誤不卡關', zone:1 },
    { num:'05', code:'M05', name:'守護行動',       status:'未開放', open:false, video:'',              mode:'觀察與單選', series:'給藥與輸液安全', passRule:'記錄錯誤不卡關', zone:1 }
  ],
  questions: {
    M01: [
      { order:1, type:'自由輸入', prompt:'看完這段影片，你觀察到什麼？', image:'', options:[], answer:'', passRule:'記錄錯誤不卡關', reviewText:'醫囑為 2000 mg（需 2 支），但影片中護理師僅抽吸 1 支抗生素。' },
      { order:2, type:'單選', prompt:'畫面中的紅框代表什麼？', image:'order-v5.jpg', options:['常規','不確定','非一劑量'], answer:'非一劑量', passRule:'記錄錯誤不卡關', reviewText:'醫囑單紅框標示「2 支」，代表本次醫囑為「非一劑量」藥物。' },
      { order:3, type:'圖片圈選', prompt:'請在藥袋上圈出本次醫囑劑量', image:'bag.jpg', options:[], answer:'x:53-253,y:394-469', passRule:'畫到對', reviewText:'醫囑 2000 mg 需 2 支，影片只取 1 支。依院內 ISO 規範，非一劑量藥物請用紅筆圈出藥袋上「用法用量」欄位的本次醫囑劑量。' }
    ],
    M02: [
      { order:1, type:'自由輸入', prompt:'看完這段影片，你觀察到哪些病安問題？', image:'', options:[], answer:'', passRule:'記錄錯誤不卡關', reviewText:'雙人覆核因中斷未在幫浦完成設定後再度核對，且速率 20 mL/hr 被誤設為 200 mL/hr（10倍錯誤）。' },
      { order:2, type:'單選', prompt:'當雙人覆核因中斷尚未完成時，應如何處理？', image:'', options:['依原本設定開始輸注，稍後再補核對','暫緩啟動輸注，依醫囑重新核對設定並完成必要的雙人覆核','只確認輸液袋，幫浦設定不需再確認'], answer:'暫緩啟動輸注，依醫囑重新核對設定並完成必要的雙人覆核', passRule:'記錄錯誤不卡關', reviewText:'覆核遭中斷時應暫緩啟動，從頭依醫囑重新核對幫浦速率、總量與時間並完成雙人覆核。' }
    ]
  },
  pumpTasks: [],
  pumpVideos: []
};

window.getMissionByCode = function(code){
  return (window.APP_CONFIG.missions || []).find(m => m.code === code) || null;
};
window.getMissionName = function(code){
  const m = window.getMissionByCode(code);
  return m ? m.name : code;
};

let attempt = null;
let missionAttempts = {}; // { M01: { id, saved }, M02: { id, saved }, ... }
let doneSaved = false;

async function api(data){
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    credentials: 'omit',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout?.(60000)
  });
  const answer = await response.json();
  if(!response.ok || !answer.ok) throw Error(answer.error || 'request');
  return answer;
}

// 啟動時從表 B 背景同步最新教案名稱、題庫、幫浦題目與複習影片（免改程式核心）
async function loadDynamicConfig(){
  try{
    const res = await fetch(ENDPOINT + '?action=config', { credentials: 'omit', signal: AbortSignal.timeout?.(12000) });
    const data = await res.json();
    if(!data || !data.ok) return;
    if(Array.isArray(data.units) && data.units.length){
      window.APP_CONFIG.units = data.units;
      ['unit', 'lookup'].forEach(selId => {
        const s = el(selId);
        if(!s) return;
        const prev = s.value;
        s.replaceChildren(...data.units.map(u => new Option(u, u)));
        if(data.units.includes(prev)) s.value = prev;
      });
    }
    if(Array.isArray(data.missions) && data.missions.length){
      window.APP_CONFIG.missions = data.missions;
    }
    if(data.questions && Object.keys(data.questions).length){
      window.APP_CONFIG.questions = data.questions;
    }
    if(Array.isArray(data.pumpTasks) && data.pumpTasks.length){
      window.APP_CONFIG.pumpTasks = data.pumpTasks;
    }
    if(Array.isArray(data.pumpVideos)){
      window.APP_CONFIG.pumpVideos = data.pumpVideos;
    }
    if(typeof window.render === 'function') window.render();
  }catch{
    // 若新版 Apps Script 尚未部署，靜默沿用內建預設設定（含 M02 幫浦大作戰）
  }
}

async function beginAttempt(){
  const staff = el('staff').value.trim().toUpperCase();
  const unit = el('unit').value;
  if(!/^[A-Z0-9_-]{3,20}$/.test(staff)){
    el('errorPDF').textContent = '請輸入正確員編（例如 000012345）。';
    return false;
  }
  el('staff').value = staff;
  const values = { staff, unit, tenure: tenure.value };
  attempt = { id: crypto.randomUUID(), ...values };
  missionAttempts = { M01: { id: attempt.id, saved: false } };
  doneSaved = false;

  const submit = el('makePDF');
  submit.disabled = true;
  el('errorPDF').textContent = '正在建立本次練習紀錄…';
  try{
    const m1Name = '01 ' + window.getMissionName('M01');
    await api({ ...attempt, action: 'start', missionCode: 'M01', missionName: m1Name });
    el('errorPDF').textContent = '';
    // 不讀取也不寫入 localStorage，確保公用電腦每次重新登入皆為全新乾淨狀態
    n = 0;
    resetReport();
    render();
    return true;
  }catch{
    el('errorPDF').textContent = '未能寫入總表，請確認網路連線後重試。';
    return false;
  }finally{
    submit.disabled = false;
  }
}

async function ensureMissionStarted(missionCode){
  if(!attempt) return null;
  if(missionAttempts[missionCode] && !missionAttempts[missionCode].saved){
    return missionAttempts[missionCode].id;
  }
  const newId = crypto.randomUUID();
  const m = window.getMissionByCode(missionCode);
  const label = (m ? (m.num + ' ' + m.name) : missionCode);
  missionAttempts[missionCode] = { id: newId, saved: false };
  try{
    await api({
      id: newId,
      staff: attempt.staff,
      unit: attempt.unit,
      tenure: attempt.tenure,
      action: 'start',
      missionCode: missionCode,
      missionName: label
    });
  }catch{
    // 即使 start 網路短暫失敗，完成時 done 仍會自動補寫一列
  }
  return newId;
}

async function syncResult(){
  const b = el('go');
  if(!b || b.disabled || doneSaved) return;
  const currentId = missionAttempts.M01?.id || attempt?.id;
  b.disabled = true;
  b.textContent = '正在儲存至總表…';
  const wrongCnt = record.marks.filter(m => !m.hit).length;
  const marksSummary = '總嘗試 ' + record.marks.length + ' 次（錯 ' + wrongCnt + ' 次）｜' + record.marks.map((m, i) => (i + 1) + ':' + (m.hit ? '正確' : m.zone)).join('→');
  try{
    await api({
      id: currentId,
      staff: attempt.staff,
      unit: attempt.unit,
      tenure: attempt.tenure,
      action: 'done',
      missionCode: 'M01',
      missionName: '01 ' + window.getMissionName('M01'),
      text: record.text,
      choice: answerAuditText(record),
      choiceFinal: record.choice,
      choiceHistory: record.choiceHistory,
      choiceSubmissions: record.choiceSubmissions,
      hit: record.marks.some(m => m.hit),
      wrongMarksCount: wrongCnt,
      marksSummary: marksSummary,
      marksDetail: record.marks.map(m => ({ seq: m.seq, hit: m.hit, zone: m.zone, x: Math.round(m.x), y: Math.round(m.y), at: m.at }))
    });
    if(currentId !== (missionAttempts.M01?.id || attempt?.id)) return;
    doneSaved = true;
    if(missionAttempts.M01) missionAttempts.M01.saved = true;
    b.textContent = '完成任務';
    b.onclick = () => finish(0);
  }catch{
    b.textContent = '尚未儲存 · 點此重試';
    b.onclick = syncResult;
  }finally{
    b.disabled = false;
  }
}

async function syncMissionDone(missionCode, payload, statusBtnEl){
  if(!attempt) return false;
  const currentId = await ensureMissionStarted(missionCode);
  const m = window.getMissionByCode(missionCode);
  const label = (m ? (m.num + ' ' + m.name) : missionCode);
  if(statusBtnEl){ statusBtnEl.disabled = true; statusBtnEl.textContent = '正在儲存至總表…'; }
  try{
    await api({
      id: currentId,
      staff: attempt.staff,
      unit: attempt.unit,
      tenure: attempt.tenure,
      action: 'done',
      missionCode: missionCode,
      missionName: label,
      ...payload
    });
    if(missionAttempts[missionCode]) missionAttempts[missionCode].saved = true;
    if(statusBtnEl){ statusBtnEl.disabled = false; statusBtnEl.textContent = '完成任務，回到地圖'; }
    return true;
  }catch{
    if(statusBtnEl){ statusBtnEl.disabled = false; statusBtnEl.textContent = '寫入失敗 · 點此重試儲存'; }
    return false;
  }
}

/* ============================================================================
 * 護理長查詢與一鍵輔導報表（方式 ③：存表A＋自動寄信＋下載 PDF＋一鍵複製）
 * ========================================================================== */
const audit = el('audit'), list = el('list'), notice = el('notice');
let lastAuditCtx = null; // 暫存本次登入之單位、鑰匙與查詢快照（關閉對話框即清除）

function showAudit(){
  audit.showModal();
  el('pin').focus();
}
if(el('inspect')) el('inspect').onclick = showAudit;
if(el('inspectMap')) el('inspectMap').onclick = showAudit;

audit.onclose = () => {
  lastAuditCtx = null;
  list.replaceChildren();
  notice.textContent = '';
  el('pin').value = '';
  if(el('auditExtra')) el('auditExtra').replaceChildren();
};
el('back').onclick = () => audit.close();
el('lookup').onchange = () => {
  lastAuditCtx = null;
  list.replaceChildren();
  notice.textContent = '';
  el('pin').value = '';
  if(el('auditExtra')) el('auditExtra').replaceChildren();
};

function renderAuditDashboard(res, unit, secret){
  lastAuditCtx = { unit, key: secret, data: res };
  const rows = res.rows || [];
  const hasRich = !!(res.byMission && Object.keys(res.byMission).length);
  const targetCount = Number(res.targetCount || 0);

  if(hasRich){
    const mKeys = Object.keys(res.byMission).sort();
    const pills = mKeys.map(k => {
      const m = res.byMission[k];
      const cov = targetCount > 0 ? ((m.completed / targetCount) * 100).toFixed(1) + '%' : '—';
      return `${m.code} ${m.name}：完成 ${m.completed}/${targetCount || m.started}（覆蓋 ${cov}｜紅旗 ${m.redFlagCount}）`;
    }).join('　|　');
    notice.textContent = `${unit}（基準應訓 ${targetCount || '未設定'} 人）· ${pills}`;
  } else {
    notice.textContent = `${unit} · 第一關已完成 ${rows.filter(r => r[1] === '已完成').length} / ${rows.length} 人`;
  }

  // 1. 高風險紅旗置頂 ＋ 單位錯誤熱點 ＋ 主管 10 秒輔導回饋表單
  const extra = el('auditExtra');
  if(extra){
    const redFlags = res.redFlags || [];
    const hotspots = res.hotspots || [];
    const boundInfo = res.boundEmailMasked || '（尚未於私人鑰匙表綁定單位信箱）';
    const missionOpts = (window.APP_CONFIG.missions || [])
      .filter(m => m.open && !m.optional && m.code !== 'M03')
      .map(m => `<option value="${m.code}">${m.code} ${m.name}</option>`).join('');

    extra.innerHTML = `
      <div class="audit-section">
        <h3>🔴 高風險紅旗與關注軌跡（${redFlags.length} 筆）</h3>
        ${redFlags.length ? `
          <div class="rf-list">
            ${redFlags.map(r => `
              <div class="rf-item ${r.redFlag.includes('紅旗') ? 'rf-high' : 'rf-mid'}">
                <strong>${r.staff} · ${r.missionCode} ${r.missionName}</strong>
                <span class="rf-badge">${r.redFlag}</span>
                <small>${r.errorSummary || '請檢視操作軌跡'}（${r.stamp}）</small>
              </div>
            `).join('')}
          </div>
        ` : '<p class="audit-muted">目前無高風險紅旗人員。</p>'}

        ${hotspots.length ? `
          <div class="hotspot-box">
            <strong>本單位常見錯誤熱點（晨間會議講評重點）：</strong>
            <ul>${hotspots.map(h => `<li>${h.label}（${h.count} 人次）</li>`).join('')}</ul>
          </div>
        ` : ''}
      </div>

      <div class="audit-section fb-panel">
        <h3>📋 一鍵產出本單位輔導回饋報表（10 秒完成）</h3>
        <p class="audit-muted">送出後將寫入表 A「主管輔導與回饋」，並自動寄送 PDF 報表至綁定信箱：<strong>${boundInfo}</strong>（同步副本給品管管理者）。<br>※ 嚴禁填寫任何病人個人資料。</p>

        <div class="fb-row">
          <label>對應教案
            <select id="fbMission">
              <option value="ALL">全部已開放教案</option>
              ${missionOpts}
            </select>
          </label>
          <label>回饋類型
            <select id="fbType">
              <option value="團體統一回饋（晨間會議／病房會議）">團體統一回饋（晨間會議／病房會議）</option>
              <option value="高風險紅旗個別追蹤輔導">高風險紅旗個別追蹤輔導</option>
              <option value="團體講評＋個別紅旗覆核">團體講評＋個別紅旗覆核</option>
            </select>
          </label>
        </div>

        <label class="fb-block">涵蓋對象或追蹤員編（團體可填如「12/16 晨會出席 18 人」，個別可直接勾選下方紅旗）
          <input id="fbTargets" type="text" placeholder="例如：12/16 晨間會議全體白班同仁" value="本單位出席同仁">
        </label>

        ${redFlags.length ? `
          <div class="fb-rf-pick">
            <small>快速勾選本次已追蹤之紅旗員編：</small>
            <div class="fb-rf-chips">
              ${redFlags.map(r => `<label class="chip"><input type="checkbox" class="rf-chk" value="${r.staff}(${r.missionCode})"> ${r.staff} ${r.missionCode}</label>`).join('')}
            </div>
          </div>
        ` : ''}

        <fieldset class="fb-checks">
          <legend>本次已落實之安全檢核與輔導動作（複選）</legend>
          <label><input type="checkbox" class="act-chk" value="已於晨間會議／病房會議播放影片並統一講評" checked> 已於晨間會議／病房會議播放影片並統一講評</label>
          <label><input type="checkbox" class="act-chk" value="已重申「非一劑量藥袋紅筆圈選用法用量」原則"> 已重申「非一劑量藥袋紅筆圈選用法用量」原則</label>
          <label><input type="checkbox" class="act-chk" value="已重申「雙人覆核遭中斷時，須從頭重新核對」共識"> 已重申「雙人覆核遭中斷時，須從頭重新核對」共識</label>
          <label><input type="checkbox" class="act-chk" value="已提醒「幫浦超限停手通報、啟動後完成上鎖，並可至幫浦副本練習」"> 已提醒「幫浦超限停手通報、啟動後完成上鎖，並可至幫浦副本練習」</label>
          <label><input type="checkbox" class="act-chk" value="已完成高風險紅旗人員個別確認／實機覆核"> 已完成高風險紅旗人員個別確認／實機覆核</label>
        </fieldset>

        <fieldset class="fb-checks">
          <legend>單位現場資源支援需求（聚焦可控配套，預設無）</legend>
          <label><input type="radio" name="fbSupport" value="無須跨單位協助，單位內可自行落實" checked> 無須跨單位協助，單位內可自行落實</label>
          <label><input type="radio" name="fbSupport" value="需申請實體教學幫浦／額外練習教材"> 需申請實體教學幫浦／額外練習教材</label>
          <label><input type="radio" name="fbSupport" value="建議跨單位檢視標示清晰度（藥袋／醫囑畫面／標籤）"> 建議跨單位檢視標示清晰度（藥袋／醫囑畫面／標籤）</label>
        </fieldset>

        <label class="fb-block">簡短補充說明（選填，例如：12/16 晨會觀看影片並講評；切勿填病人個資）
          <input id="fbNote" type="text" maxlength="200" placeholder="例如：12/16 晨間會議統一觀看影片並討論紅筆圈選位置">
        </label>

        <div class="fb-submit-row">
          <button type="button" class="primary" id="btnSendFb">儲存並自動寄送輔導報表</button>
        </div>
        <div id="fbResultBox" class="fb-result" hidden></div>
      </div>
    `;

    // 勾選紅旗員編自動同步填入對象欄
    extra.querySelectorAll('.rf-chk').forEach(chk => {
      chk.onchange = () => {
        const picked = Array.from(extra.querySelectorAll('.rf-chk:checked')).map(c => c.value);
        if(picked.length) el('fbTargets').value = '個別追蹤：' + picked.join('、');
      };
    });

    el('btnSendFb').onclick = async () => {
      const btn = el('btnSendFb');
      const box = el('fbResultBox');
      const checks = Array.from(extra.querySelectorAll('.act-chk:checked')).map(c => c.value);
      const support = extra.querySelector('input[name="fbSupport"]:checked')?.value || '無須跨單位協助，單位內可自行落實';
      const missionCode = el('fbMission').value;
      const fbType = el('fbType').value;
      const targets = el('fbTargets').value.trim() || '本單位出席同仁';
      const note = el('fbNote').value.trim();

      btn.disabled = true;
      btn.textContent = '正在儲存並寄送報表…';
      box.hidden = true;

      try{
        const resp = await api({
          action: 'feedback',
          unit: lastAuditCtx.unit,
          key: lastAuditCtx.key,
          missionCode,
          feedbackType: fbType,
          targets,
          checklist: checks,
          supportNeed: support,
          note
        });
        box.hidden = false;
        box.innerHTML = `
          <p><strong>✓ 已儲存輔導紀錄（${resp.feedbackId}）</strong><br>寄信狀態：${resp.mailStatus}</p>
          <div class="fb-extra-btns">
            <button type="button" class="primary" id="btnDlFbPdf">下載輔導報表 PDF</button>
            <button type="button" class="choice" id="btnCopyFb">一鍵複製摘要文字</button>
          </div>
        `;
        el('btnDlFbPdf').onclick = () => window.downloadSupervisorFeedbackPDF(resp.summaryText, lastAuditCtx.unit, resp.feedbackId);
        el('btnCopyFb').onclick = async () => {
          try{ await navigator.clipboard.writeText(resp.summaryText); el('btnCopyFb').textContent = '✓ 已複製摘要文字'; }
          catch{ el('btnCopyFb').textContent = '請手動選取複製'; }
        };
      }catch(err){
        // 若後端尚未更新至新版 Code.gs，仍提供本機立即下載報表 PDF 與複製摘要（雙保險！）
        const fallbackSummary = [
          '【NurseStart Lab 病安輔導回饋報表（本機產出備份）】',
          '時間：' + new Date().toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }),
          '單位：' + unit + '｜教案：' + missionCode + '｜類型：' + fbType,
          '對象：' + targets,
          '已執行檢核：' + (checks.join('；') || '未勾選'),
          '支援需求：' + support,
          '補充說明：' + (note || '無'),
          '※ 後端新版 Apps Script 部署完成後將自動寫入表 A 並寄信。'
        ].join('\n');
        box.hidden = false;
        box.innerHTML = `
          <p style="color:#9a4a12"><strong>⚠ 尚無法連線至新版回饋 API（請確認已部署新版 Code.gs）</strong><br>您仍可先下載本機報表 PDF 或複製摘要留存：</p>
          <div class="fb-extra-btns">
            <button type="button" class="primary" id="btnDlFbPdf">下載輔導報表 PDF</button>
            <button type="button" class="choice" id="btnCopyFb">一鍵複製摘要文字</button>
          </div>
        `;
        el('btnDlFbPdf').onclick = () => window.downloadSupervisorFeedbackPDF(fallbackSummary, unit, 'LOCAL');
        el('btnCopyFb').onclick = async () => {
          try{ await navigator.clipboard.writeText(fallbackSummary); el('btnCopyFb').textContent = '✓ 已複製摘要文字'; }
          catch{}
        };
      }finally{
        btn.disabled = false;
        btn.textContent = '儲存並自動寄送輔導報表';
      }
    };
  }

  // 2. 完整人員清單（預設摺疊收合，讓護理長優先聚焦紅旗與白話錯因，想查全部再點開）
  list.replaceChildren();
  const det = document.createElement('details');
  det.style.marginTop = '14px';
  const sum = document.createElement('summary');
  sum.textContent = '📋 展開全部學員完成明細（共 ' + rows.length + ' 筆，含正常通過）';
  sum.style.cssText = 'cursor:pointer;font-weight:700;color:#0f4c5c;padding:8px 0;font-size:14px';
  det.append(sum);
  for(const r of rows){
    const [staff, state, stamp, mCode, mName, rf, errSum] = r;
    const item = document.createElement('div'); item.className = 'person';
    const s = document.createElement('strong');
    s.textContent = staff + '　' + (mCode ? (mCode + ' ') : '') + state + (rf && rf !== '正常' && rf !== '學習中' ? ('　[' + rf + ']') : '');
    if(rf && rf.includes('紅旗')) s.style.color = '#b42318';
    const time = document.createElement('small');
    time.textContent = stamp + (errSum ? ('　·　' + errSum) : '');
    item.append(s, time);
    det.append(item);
  }
  list.append(det);
}

el('query').onsubmit = async e => {
  e.preventDefault();
  list.replaceChildren();
  if(el('auditExtra')) el('auditExtra').replaceChildren();
  const unit = el('lookup').value;
  const secret = el('pin').value;
  el('pin').value = '';
  notice.textContent = '查詢中…';
  el('find').disabled = true; el('lookup').disabled = true;
  try{
    const res = await api({ action: 'view', unit, key: secret, missionCode: 'ALL' });
    if(!audit.open || unit !== el('lookup').value) return;
    renderAuditDashboard(res, unit, secret);
  }catch{
    notice.textContent = '查詢未成功，請確認單位及 12 位數鑰匙。多次失敗請五分鐘後再試。';
  }finally{
    el('find').disabled = false; el('lookup').disabled = false;
  }
};

// 頁面載入後背景同步最新表 B 教案設定
loadDynamicConfig();
