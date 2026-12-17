/**
 * NurseStart Lab｜多關卡當次學習紀錄與可列印 PDF 引擎
 * - 學習紀錄僅存於本次記憶體，不存 localStorage（當次可查、離開／下次不可查）
 * - 每關強制從新頁開始（單頁或多頁），絕不混頁
 * - 第一關：保留每一次錯誤與正確圈選縮圖，並採「改考卷模式」明確區隔學員作答 vs 參考解答
 * - 第二關（幫浦大作戰）：Part 1 情境觀察與錯誤軌跡 ＋ Part 2 Plum 360 7 題教師摘要與操作時間軸
 * - 主管輔導報表 PDF：提供方式 ③ 本機備用下載
 */
let selectedAnswer = '', answerHistory = [], answerSubmissions = [], marks = [];
let sessionRecords = {}; // { M01: {...}, M02: {...}, ... } 純記憶體暫存，重整即清空
let record = null;       // 保留相容指向最近一筆（M01）
let link = null;
let lastPdfFilter = null; // null=全部已完成關卡合輯, 或單一關卡代碼如 'M01'

function logAnswerSelection(choice){
  selectedAnswer = choice;
  answerHistory.push({ sequence: answerHistory.length + 1, choice, at: new Date().toISOString() });
}
function submitAnswerSelection(){
  answerSubmissions.push({ sequence: answerSubmissions.length + 1, choice: selectedAnswer, selectionSequence: answerHistory.length, at: new Date().toISOString() });
}
function answerAuditText(r){
  const history = r.choiceHistory || [], submissions = r.choiceSubmissions || [];
  return [
    '最終提交答案：' + (r.choice || '未作答'),
    '首次點選：' + (history[0]?.choice || '未記錄'),
    '完整點選歷程（臺灣時間）：',
    ...(history.length ? history.map(h => '  ' + h.sequence + '. ' + h.choice + '（' + new Date(h.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}) + '）') : ['  （無點選紀錄）']),
    '確認提交紀錄：',
    ...(submissions.length ? submissions.map(h => '  ' + h.sequence + '. ' + h.choice + '（第 ' + h.selectionSequence + ' 次點選後提交）') : ['  （無提交紀錄）'])
  ].join('\n');
}

function fmtNumVal(v){
  if(v === '' || v === null || v === undefined || Number.isNaN(Number(v))) return '0';
  const n = Number(v);
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}
function classifyBagZone(x, y, hit){
  if(hit) return '用法用量區 2000 mg';
  if(y < 195) return '病人／抬頭區';
  if(y >= 195 && y < 310) return '藥名與每瓶規格區 1000 mg/vial';
  if(y >= 310 && y < 370) return '藥物外觀區';
  if(x >= 275 && y >= 370 && y <= 490) return '頻次／途徑區（Q8H / IVD）';
  return '其他區域';
}

const report = document.getElementById('report'), el = id => document.getElementById(id);

function resetReport(){
  selectedAnswer = ''; answerHistory = []; answerSubmissions = []; marks = [];
  record = null;
  sessionRecords = {};
  if(el('recordBtn')) el('recordBtn').hidden = true;
  release();
}
function resetM01Draft(){
  selectedAnswer = ''; answerHistory = []; answerSubmissions = []; marks = [];
}
function hasAnySessionRecord(){
  return Object.keys(sessionRecords).length > 0;
}
function updateRecordBtnVisibility(){
  if(el('recordBtn')) el('recordBtn').hidden = !hasAnySessionRecord();
}
function release(){
  if(link) URL.revokeObjectURL(link);
  link = null;
  if(el('pages')) el('pages').replaceChildren();
  if(el('savePDF')) el('savePDF').removeAttribute('href');
  if(el('sendPDF')) el('sendPDF').onclick = null;
  if(el('statusPDF')) el('statusPDF').textContent = '';
}

function completeM01Report(missionName){
  const date = new Date();
  const wrongMarks = marks.filter(m => !m.hit);
  const rec = {
    code: 'M01',
    missionName: missionName || '午後的給藥時光',
    date: date.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }),
    text: original,
    choice: selectedAnswer,
    choiceHistory: answerHistory.map(h => ({ ...h })),
    choiceSubmissions: answerSubmissions.map(h => ({ ...h })),
    marks: marks.map((m, idx) => ({ ...m, seq: idx + 1, zone: m.zone || classifyBagZone(m.x, m.y, m.hit) })),
    wrongMarksCount: wrongMarks.length,
    file: 'NurseStart_M01_' + (el('staff')?.value?.trim() || 'demo') + '_' + date.getTime() + '.pdf'
  };
  record = rec;
  sessionRecords.M01 = rec;
  updateRecordBtnVisibility();
  return rec;
}
// 保留舊函式名相容
function completeReport(){ return completeM01Report(window.getMissionName ? window.getMissionName('M01') : '午後的給藥時光'); }

function completeM02Report(payload){
  const date = new Date();
  const rec = {
    code: 'M02',
    missionName: payload.missionName || (window.getMissionName ? window.getMissionName('M02') : '幫浦大作戰'),
    date: date.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }),
    observation: payload.observation || '',
    q2Choice: payload.q2Choice || '',
    q2History: payload.q2History || [],
    q2Submissions: payload.q2Submissions || [],
    pump: payload.pump || null,
    redFlagLevel: payload.redFlagLevel || '正常',
    errorSummary: payload.errorSummary || '',
    file: 'NurseStart_M02_' + (el('staff')?.value?.trim() || 'demo') + '_' + date.getTime() + '.pdf'
  };
  sessionRecords.M02 = rec;
  updateRecordBtnVisibility();
  return rec;
}

function completeGenericReport(code, payload){
  const date = new Date();
  const rec = {
    code,
    missionName: payload.missionName || code,
    date: date.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }),
    items: payload.items || [],
    redFlagLevel: payload.redFlagLevel || '正常',
    errorSummary: payload.errorSummary || '',
    file: 'NurseStart_' + code + '_' + (el('staff')?.value?.trim() || 'demo') + '_' + date.getTime() + '.pdf'
  };
  sessionRecords[code] = rec;
  updateRecordBtnVisibility();
  return rec;
}

/* ============================================================================
 * 年資選單、音樂控制與登入介面（保留原本順暢解鎖機制，並修復護理長查詢顯示）
 * ========================================================================== */
const tenure = el('tenure'), music = el('music');
let sound = true, entry = true;
for(const [title, range] of [
  ['未滿 1 年', ['未滿 1 個月', ...Array.from({ length: 11 }, (_, i) => (i + 1) + ' 個月')]],
  ['1–5 年', Array.from({ length: 5 }, (_, i) => (i + 1) + ' 年至未滿 ' + (i + 2) + ' 年')],
  ['6 年以上', ['6–10 年', '11–15 年', '16–20 年', '21–25 年', '26 年以上']]
]){
  const g = document.createElement('optgroup'); g.label = title;
  range.forEach(t => { const opt = new Option(t, t); opt.dataset.group = title === '6 年以上' ? t : title; g.append(opt); });
  tenure.append(g);
}
tenure.onchange = () => {
  const v = tenure.selectedOptions[0]?.dataset.group;
  el('group').textContent = v && v !== tenure.value ? '統計區間　' + v : '';
};

let requested = 0, arrived = false;
function enterLab(audible){
  arrived = true; sound = audible;
  if(audible) startMusic(); else stopMusic();
  el('arrival').hidden = true; el('profile').hidden = false; fitForm(); soundUI();
}
el('enterLab').onclick = () => enterLab(true);
el('silentEntry').onclick = () => enterLab(false);

function soundUI(){
  for(const b of document.querySelectorAll('.sound')){
    b.textContent = sound && !music.paused ? '♫ 關閉音樂' : '♫ 開啟音樂';
    b.setAttribute('aria-label', b.textContent.slice(2));
  }
}
function stopMusic(){ ++requested; music.autoplay = false; music.pause(); }
function startMusic(){
  if(!sound || el('panel').open || document.hidden || (!music.paused && music.readyState >= 2)) return;
  const id = ++requested;
  music.muted = false;
  const pending = music.play();
  if(pending) pending.catch(err => {
    if(id !== requested || !sound) return;
    soundUI();
    if(entry && !arrived && err.name === 'NotAllowedError' && !el('profile').contains(document.activeElement)){
      el('arrival').hidden = false; el('profile').hidden = true; fitForm();
    }
    if(err.name === 'NotSupportedError') el('privacy').textContent = '暫時無法載入音樂，仍可進入學習。';
  });
}
function changeTrack(file){
  if(music.getAttribute('src') !== file){ stopMusic(); music.src = file; music.load(); }
  startMusic();
}
music.addEventListener('playing', () => {
  if(!sound || el('panel').open || document.hidden) stopMusic();
  else if(entry && !arrived){ arrived = true; el('arrival').hidden = true; el('profile').hidden = false; fitForm(); }
  soundUI();
});
music.addEventListener('pause', soundUI);
const BGM_PLAYLIST = ['bgm-1.mp3', 'bgm-2.mp3'];
music.addEventListener('ended', () => {
  if(!sound || el('panel').open || document.hidden) return;
  const cur = music.getAttribute('src') || 'bgm-1.mp3';
  const next = BGM_PLAYLIST[(BGM_PLAYLIST.indexOf(cur) + 1) % BGM_PLAYLIST.length];
  changeTrack(next);
});
document.querySelectorAll('.sound').forEach(b => b.onclick = () => {
  sound = !sound || music.paused;
  if(sound) startMusic(); else stopMusic();
  soundUI();
});
function unlockAudio(e){
  if(e.target?.closest?.('.sound,#arrival,#startFooterBar,#audit') || (!entry && report.open)) return;
  if(entry && !el('arrival').hidden) return;
  if(entry) arrived = true;
  startMusic();
}
for(const ev of ['touchstart','touchend','pointerdown','pointerup','click','keydown','input','change','submit']){
  document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}
window.addEventListener('pageshow', startMusic);
window.addEventListener('pagehide', stopMusic);
document.addEventListener('visibilitychange', () => document.hidden ? stopMusic() : startMusic());
el('panel').addEventListener('close', startMusic);

function fitForm(){
  const v = window.visualViewport; if(!v) return;
  report.style.maxHeight = Math.max(160, v.height - 28) + 'px';
  if(report.open && document.activeElement?.matches('#profile input')){
    report.style.top = v.offsetTop + 10 + 'px'; report.style.bottom = 'auto'; report.style.marginBlock = '0';
    document.activeElement.scrollIntoView({ block: 'center' });
  } else {
    report.style.top = ''; report.style.bottom = ''; report.style.marginBlock = '';
  }
}
window.visualViewport?.addEventListener('resize', fitForm);
window.visualViewport?.addEventListener('scroll', fitForm);
el('profile').addEventListener('focusin', () => setTimeout(fitForm, 150));
el('profile').addEventListener('focusout', () => setTimeout(fitForm, 180));

function welcome(){
  entry = true;
  el('brand').textContent = 'NurseStart Lab';
  el('caption').textContent = '開始學習';
  el('welcome').hidden = false;
  if(el('startFooterBar')) el('startFooterBar').hidden = false;
  el('exitPDF').hidden = true;
  el('profile').hidden = false;
  el('output').hidden = true;
  el('makePDF').textContent = '進入病房地圖　→';
  el('errorPDF').textContent = '';
  report.classList.add('start');
  if(!report.open) report.showModal();
  report.focus();
  soundUI(); fitForm(); changeTrack('bgm-1.mp3');
}
report.addEventListener('cancel', e => { if(entry) e.preventDefault(); });

function showReport(filterCode){
  if(!hasAnySessionRecord()){
    if(window.say) window.say('本次尚未完成任何關卡紀錄');
    return;
  }
  lastPdfFilter = (typeof filterCode === 'string' && sessionRecords[filterCode]) ? filterCode : null;
  entry = false;
  report.classList.remove('start');
  if(el('startFooterBar')) el('startFooterBar').hidden = true;

  const codes = lastPdfFilter ? [lastPdfFilter] : Object.keys(sessionRecords).sort();
  if(codes.length === 1){
    const r = sessionRecords[codes[0]];
    el('brand').textContent = 'MISSION ' + codes[0].replace('M','') + '　·　' + r.missionName;
    el('caption').textContent = r.missionName + ' 學習紀錄';
  } else {
    el('brand').textContent = 'NurseStart Lab · 完整學習紀錄合輯';
    el('caption').textContent = '本次已完成 ' + codes.length + ' 關（每關獨立分頁）';
  }
  el('welcome').hidden = true;
  el('exitPDF').hidden = false;
  el('makePDF').textContent = '預覽 PDF';
  el('profile').hidden = false;
  el('output').hidden = true;
  el('errorPDF').textContent = '';
  if(!report.open) report.showModal();
  report.scrollTop = 0; fitForm();
  el('profile').requestSubmit();
}
el('recordBtn').onclick = () => showReport(null);
el('editPDF').hidden = true;
el('exitPDF').onclick = () => report.close();
report.onclose = release;

/* ============================================================================
 * RAW %PDF-1.4 多頁產生器（每頁 1190×1684 A4，高解析 JPEG 內嵌）
 * ========================================================================== */
function buildPdfFile(images, filename){
  const bytes = [], offsets = [0], enc = new TextEncoder(); let length = 0;
  function put(v){ let data = typeof v === 'string' ? enc.encode(v) : v; bytes.push(data); length += data.length; }
  function obj(i){ offsets[i] = length; put(i + ' 0 obj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1); put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  obj(2); put('<< /Type /Pages /Count ' + images.length + ' /Kids [' + images.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] >>\nendobj\n');
  images.forEach((data, i) => {
    let p = 3 + i * 3;
    obj(p); put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Pic ' + (p + 1) + ' 0 R >> >> /Contents ' + (p + 2) + ' 0 R >>\nendobj\n');
    obj(p + 1); put('<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + data.length + ' >>\nstream\n');
    put(data); put('\nendstream\nendobj\n');
    let draw = 'q 595 0 0 842 0 0 cm /Pic Do Q\n';
    obj(p + 2); put('<< /Length ' + draw.length + ' >>\nstream\n' + draw + 'endstream\nendobj\n');
  });
  let xref = length;
  put('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
  offsets.slice(1).forEach(v => put(String(v).padStart(10, '0') + ' 00000 n \n'));
  put('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new File(bytes, filename, { type: 'application/pdf' });
}

/* ============================================================================
 * 多關卡 PDF 繪製引擎（每關強制獨立起頁、改考卷分區、全錯誤紀錄）
 * ========================================================================== */
async function drawReport(filterCode){
  const codes = (filterCode && sessionRecords[filterCode])
    ? [filterCode]
    : Object.keys(sessionRecords).sort();
  if(!codes.length) throw new Error('No records');

  let bag = null;
  if(codes.includes('M01')){
    bag = new Image(); bag.src = 'bag.jpg';
    try{ await bag.decode(); }catch{ bag = null; }
  }

  let sheet, c, y, images = [], totalPage = 0, missionPage = 0;
  let curMissionCode = '', curMissionName = '', curMissionDate = '';

  const ink = '#192f44', teal = '#006960', slate = '#526679', red = '#b42318', amber = '#9a4a12';

  function box(x, t, w, h, color){ c.fillStyle = color; c.fillRect(x, t, w, h); }
  function strokeBox(x, t, w, h, color, lw = 2){ c.strokeStyle = color; c.lineWidth = lw; c.strokeRect(x, t, w, h); }
  function text(s, x, t, size = 28, color = ink, bold = false, max = 1010){
    c.font = (bold ? 'bold ' : '') + size + 'px "Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
    c.fillStyle = color;
    c.fillText(String(s || ''), x, t, max);
  }
  function wrapLines(s, maxW, size = 26){
    c.font = size + 'px "Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
    const out = [];
    String(s || '').replace(/\r/g, '').split('\n').forEach(para => {
      if(!para){ out.push(''); return; }
      let buf = '';
      for(const ch of para){
        if(c.measureText(buf + ch).width > maxW && !'，。！？、；）」』'.includes(ch)){
          out.push(buf); buf = ch;
        } else {
          buf += ch;
        }
      }
      if(buf) out.push(buf);
    });
    return out;
  }

  function startNewMissionPage(isFirstOfMission){
    sheet = document.createElement('canvas');
    sheet.width = 1190; sheet.height = 1684;
    c = sheet.getContext('2d');
    missionPage++; totalPage++;

    box(0, 0, 1190, 1684, '#ffffff');
    box(0, 0, 1190, 16, teal);
    text('NurseStart Lab', 76, 84, 38, teal, true);
    text('MISSION ' + curMissionCode.replace('M','') + '  ｜  ' + curMissionName, 540, 82, 26, slate, true, 570);

    if(isFirstOfMission){
      text(curMissionName + '｜學習紀錄', 76, 170, 50, ink, true, 1030);
      text('完成時間（臺灣） ' + curMissionDate + '　·　本關獨立起頁（不與其他關卡混頁）', 76, 218, 23, slate, false, 1030);
      box(76, 242, 1038, 104, '#edf7f5');
      const field = (x, k, v, w) => { text(k, x, 280, 21, teal, true); text(v, x, 322, 28, ink, true, w); };
      field(100, '單位', el('unit').value.trim() || '未填寫', 280);
      field(430, '員編', el('staff').value.trim() || '未填寫', 280);
      field(760, '護理工作總年資', tenure.value || '未填寫', 320);
      y = 398;
    } else {
      text(curMissionName + '（續頁）', 76, 148, 34, ink, true);
      box(76, 170, 1038, 2, '#d5e5e2');
      y = 216;
    }

    // 頁尾
    box(76, 1582, 1038, 2, '#cfdfdd');
    text('個人當次學習紀錄（離開後不留存於公用裝置）· 嚴禁載錄病人個資', 76, 1634, 21, slate, false, 800);
    text(curMissionCode + '  第 ' + missionPage + ' 頁  (總第 ' + totalPage + ' 頁)', 860, 1634, 22, teal, true, 260);
  }

  function finishPage(){
    const raw = sheet.toDataURL('image/jpeg', 0.93).split(',')[1];
    images.push(Uint8Array.from(atob(raw), s => s.charCodeAt(0)));
    const img = new Image();
    img.alt = curMissionCode + ' 學習紀錄第 ' + missionPage + ' 頁';
    img.src = 'data:image/jpeg;base64,' + raw;
    el('pages').append(img);
    sheet.width = sheet.height = 1;
  }

  function ensureRoom(h){
    if(y + h > 1545){
      finishPage();
      startNewMissionPage(false);
    }
  }

  function sectionBanner(label, bg, fg){
    ensureRoom(72);
    box(76, y, 1038, 48, bg);
    text(label, 96, y + 33, 25, fg, true, 990);
    y += 66;
  }

  function qHeader(num, title){
    ensureRoom(76);
    text(num, 76, y, 26, teal, true);
    text(title, 136, y, 30, ink, true, 970);
    y += 46;
  }

  function drawWrapped(str, x = 110, maxW = 990, size = 25, lineH = 38, color = ink){
    const ls = wrapLines(str, maxW, size);
    ls.forEach(line => {
      ensureRoom(lineH + 10);
      text(line, x, y, size, color, false, maxW);
      y += lineH;
    });
    y += 14;
  }

  function drawAnswerKeyBox(title, bodyText){
    const ls = wrapLines(bodyText, 960, 24);
    const h = 76 + ls.length * 36 + 24;
    ensureRoom(Math.min(h, 520));
    // 若超高則分段繪製
    box(76, y, 1038, Math.min(h, 1530 - y), '#e8f5f2');
    strokeBox(76, y, 1038, Math.min(h, 1530 - y), teal, 3);
    box(76, y, 10, Math.min(h, 1530 - y), teal);
    text(title, 106, y + 40, 26, teal, true, 980);
    let yy = y + 82;
    ls.forEach(line => {
      if(yy > 1525){
        finishPage(); startNewMissionPage(false);
        yy = y + 32;
      }
      text(line, 106, yy, 24, '#143a3d', false, 960);
      yy += 36;
    });
    y = yy + 26;
  }

  /* ---------- 繪製各關卡（強制每關獨立起頁） ---------- */
  for(const code of codes){
    const r = sessionRecords[code];
    curMissionCode = code;
    curMissionName = r.missionName || code;
    curMissionDate = r.date || '';
    missionPage = 0;

    // 強制新頁開始此關卡！
    startNewMissionPage(true);

    if(code === 'M01'){
      sectionBanner('【學員原始作答與歷次錯誤紀錄】（供臨床教師了解思考與試誤軌跡）', '#f3efe8', '#4a3a28');

      qHeader('01', '看完這段影片，你觀察到什麼？（學員原始觀察）');
      drawWrapped(r.text || '（未填寫）');

      qHeader('02', '畫面中的紅框代表什麼？（學員完整點選與提交歷程）');
      drawWrapped(answerAuditText(r), 110, 990, 24, 36, r.choice === '非一劑量' ? ink : red);

      qHeader('03', '請在藥袋上圈出本次醫囑劑量（完整保留每一次畫錯與最終正確軌跡，共 ' + r.marks.length + ' 次）');
      const wrongCnt = r.marks.filter(m => !m.hit).length;
      drawWrapped('統計摘要：總嘗試 ' + r.marks.length + ' 次｜錯誤 ' + wrongCnt + ' 次｜' + (wrongCnt >= 3 ? '⚠ 觸發紅旗（盲猜試誤 >= 3 次，建議實物藥袋覆核）' : '已完成正確圈選'), 110, 990, 24, 36, wrongCnt >= 3 ? red : teal);

      // 逐一畫出每一次圈選縮圖（2 欄排版，自動換頁，不遺漏任何一次錯誤）
      const allMarks = r.marks || [];
      for(let i = 0; i < allMarks.length; i += 2){
        ensureRoom(275);
        for(let col = 0; col < 2; col++){
          const m = allMarks[i + col];
          if(!m) continue;
          const x = 96 + col * 510;
          const cardBg = m.hit ? '#edf7f4' : '#fdf2f2';
          const borderCol = m.hit ? teal : red;
          box(x, y, 488, 250, cardBg);
          strokeBox(x, y, 488, 250, borderCol, 2);
          const tag = '第 ' + (i + col + 1) + ' 次｜' + (m.hit ? '✓ 正確' : '✗ 錯誤') + '（' + (m.zone || classifyBagZone(m.x, m.y, m.hit)) + '）';
          text(tag, x + 14, y + 34, 21, m.hit ? teal : red, true, 460);
          if(bag){
            const yy = Math.max(0, Math.min(614, Math.round(m.y - 141)));
            c.drawImage(bag, 0, yy, 744, 282, x + 14, y + 50, 460, 174);
            c.save();
            c.beginPath(); c.rect(x + 14, y + 50, 460, 174); c.clip();
            c.translate(x + 14, y + 50); c.scale(460 / 744, 174 / 282); c.translate(0, -yy);
            c.strokeStyle = '#d11125'; c.lineWidth = 7; c.beginPath();
            if(!m.points || m.points.length < 4 || m.tap){
              c.ellipse(m.hit ? 151 : m.x, m.hit ? 430 : m.y, m.hit ? 96 : 45, 35, 0, 0, Math.PI * 2);
            } else {
              m.points.forEach(([px, py], k) => k ? c.lineTo(px, py) : c.moveTo(px, py));
            }
            c.stroke(); c.restore();
          }
          if(m.at){
            text('時間：' + new Date(m.at).toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }), x + 14, y + 242, 18, slate);
          }
        }
        y += 270;
      }

      // 明確區隔：標準參考解答與 ISO 教學講評區（改考卷模式）
      sectionBanner('【標準參考解答與 ISO 教學講評】（以下為標準答案，與上方學員作答明確區隔）', '#d7efe9', '#094c47');
      drawAnswerKeyBox(
        '標準參考解答（給臨床教師講評對照用）',
        '・第 1 題標準重點：醫囑要求抗生素 2000 mg（需 2 支），影片中護理師僅抽吸 1 支。\n'
        + '・第 2 題標準解答：非一劑量（紅框標示「2 支」，提醒非單一劑量藥物）。\n'
        + '・第 3 題標準位置：藥袋「用法用量」欄位之本次醫囑劑量 2000 mg（避開藥名旁每瓶規格 1000 mg/vial）。\n'
        + '・院內 ISO 規範：非一劑量藥物請務必以紅筆圈出藥袋上「用法用量」之本次醫囑劑量，落實給藥三讀五對。'
      );

    } else if(code === 'M02'){
      // Part 1：情境影片與安全判斷
      sectionBanner('【第一階段：情境影片觀察與安全判斷】（學員作答與錯誤紀錄）', '#f3efe8', '#4a3a28');
      qHeader('01', '情境觀察（學員原始回答）');
      drawWrapped(r.observation || '（未填寫）');

      qHeader('02', '雙人覆核中斷之安全處置（學員點選與錯誤歷程）');
      drawWrapped(answerAuditText({ choice: r.q2Choice, choiceHistory: r.q2History, choiceSubmissions: r.q2Submissions }), 110, 990, 23, 34);

      drawAnswerKeyBox(
        '第一階段標準參考解答（講評對照）',
        '・本情境包含兩項病安重點：① 雙人覆核因走廊呼叫中斷，未在幫浦實際設定後再次確認；② Smoflipid 醫囑速率 20 mL/hr（12:30）遭誤設為 200 mL/hr（01:15，10 倍速率錯誤）。\n'
        + '・安全處置標準解答：暫緩啟動輸注，依醫囑重新核對設定並完成必要的雙人覆核。'
      );

      // Part 2：Plum 360 7 題實作（教師快覽摘要＋紅旗評估）
      const pump = r.pump;
      if(pump && pump.tasks){
        sectionBanner('【第二階段：Plum 360 實作 7 題教師快覽】（系統風險判讀：' + (r.redFlagLevel || '正常') + '）', r.redFlagLevel.startsWith('紅旗') ? '#fde8e8' : '#e8f4f6', r.redFlagLevel.startsWith('紅旗') ? red : teal);
        drawWrapped('總結摘要：' + (pump.summaryLine || '') + '｜評估說明：' + (r.errorSummary || '無異常'), 90, 1010, 24, 36, r.redFlagLevel.startsWith('紅旗') ? red : ink);

        pump.tasks.forEach(tk => {
          ensureRoom(185);
          const isDanger = tk.dangerFlags && tk.dangerFlags.length > 0;
          const bg = isDanger ? '#fdf2f2' : tk.finalMatched ? '#f1f9f7' : '#fff7eb';
          const bd = isDanger ? red : tk.finalMatched ? teal : amber;
          box(76, y, 1038, 166, bg);
          strokeBox(76, y, 1038, 166, bd, 2);

          text(tk.id + '｜' + tk.title + '　[' + tk.statusLabel + ']', 94, y + 34, 24, isDanger ? red : tk.finalMatched ? teal : amber, true, 1000);
          text('目標：' + tk.targetText, 94, y + 66, 20, slate, false, 1000);

          const fmtSub = s => !s ? '未提交' : (s.action === 'HOLD_AND_CALL_HELP' ? '停手不啟動並求助確認' : ('Rate ' + fmtNumVal(s.rate) + ' / VTBI ' + fmtNumVal(s.vtbi) + ' / ' + (s.duration || '--:--')));
          text('初次提交：' + fmtSub(tk.firstSubmission) + '　｜　最終提交：' + fmtSub(tk.finalSubmission), 94, y + 98, 21, ink, false, 1000);
          text('嘗試 ' + tk.attemptsCount + ' 次 · CALL HELP ' + tk.callHelpCount + ' 次 · 影片 ' + tk.videoOpenCount + ' 次 · 有效操作 ' + tk.activeSec + ' 秒（離場 ' + tk.awaySec + ' 秒）', 94, y + 128, 19, slate, false, 1000);
          if(isDanger){
            text('⚠ ' + tk.dangerFlags.join('；'), 94, y + 154, 19, red, true, 1000);
          } else {
            text('教學重點：' + tk.teachingPoint, 94, y + 154, 19, '#334e5e', false, 1000);
          }
          y += 182;
        });

        // Part 3：完整操作時間軸（詳細層）
        sectionBanner('【第二階段附錄：Plum 360 完整操作時間軸紀錄】', '#eef2f5', '#243b4a');
        pump.tasks.forEach(tk => {
          ensureRoom(70);
          text('■ ' + tk.id + ' ' + tk.title + '（操作事件共 ' + (tk.logs?.length || 0) + ' 筆）', 84, y, 23, teal, true, 1020);
          y += 34;
          const condensed = (tk.logs || []).filter(l => l.type !== 'FIELD' || tk.logs.length <= 25).slice(0, 35);
          condensed.forEach(l => {
            const line = '  [' + new Date(l.at).toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei', hour12: false }) + '] ' + l.type + '：' + l.detail;
            const wl = wrapLines(line, 990, 20);
            wl.forEach(w => {
              ensureRoom(30);
              text(w, 96, y, 20, l.type === 'MACHINE_ALERT' ? red : ink, false, 990);
              y += 28;
            });
          });
          y += 12;
        });
      }
    } else {
      // 通用未來新教案（M03+ 免改程式自動渲染）
      sectionBanner('【學員作答與錯誤紀錄】', '#f3efe8', '#4a3a28');
      (r.items || []).forEach((it, idx) => {
        qHeader(String(idx + 1).padStart(2, '0'), it.prompt || ('第 ' + (idx + 1) + ' 題'));
        drawWrapped('學員回應：' + (it.response || '（未填寫）'));
        if(it.reviewText){
          drawAnswerKeyBox('第 ' + (idx + 1) + ' 題參考解答與教學講評', it.reviewText);
        }
      });
    }

    // 本關最後一頁收尾（確保下一關一定從全新一頁開始）
    finishPage();
  }

  const staffTag = (el('staff')?.value?.trim() || 'demo').replace(/[^A-Z0-9_-]/gi, '');
  const fname = codes.length === 1
    ? ('NurseStart_' + codes[0] + '_' + staffTag + '_' + Date.now() + '.pdf')
    : ('NurseStart_完整學習紀錄_' + codes.join('_') + '_' + staffTag + '_' + Date.now() + '.pdf');

  return buildPdfFile(images, fname);
}

/* ============================================================================
 * 主管輔導報表 PDF 生成器（方式 ③ 畫面備用一鍵下載）
 * ========================================================================== */
window.downloadSupervisorFeedbackPDF = function(summaryText, unit, fid){
  const lines = String(summaryText || '').split('\n');
  let sheet, c, y, images = [], page = 0;
  function startP(){
    sheet = document.createElement('canvas'); sheet.width = 1190; sheet.height = 1684; c = sheet.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 1190, 1684);
    c.fillStyle = '#006960'; c.fillRect(0, 0, 1190, 16);
    c.font = 'bold 34px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.fillStyle = '#006960';
    c.fillText('NurseStart Lab｜單位病安輔導回饋報表', 76, 92);
    c.font = '22px "Noto Sans TC","Microsoft JhengHei",sans-serif'; c.fillStyle = '#526679';
    c.fillText('第 ' + (++page) + ' 頁', 1020, 1630);
    y = 160;
  }
  function endP(){
    const raw = sheet.toDataURL('image/jpeg', 0.92).split(',')[1];
    images.push(Uint8Array.from(atob(raw), s => s.charCodeAt(0)));
  }
  startP();
  c.font = '24px "Noto Sans TC","Microsoft JhengHei",sans-serif';
  lines.forEach(line => {
    let buf = '';
    const chars = line || ' ';
    for(const ch of chars){
      if(c.measureText(buf + ch).width > 1020){
        if(y > 1550){ endP(); startP(); }
        c.fillStyle = line.startsWith('【') ? '#006960' : '#192f44';
        c.font = (line.startsWith('【') ? 'bold ' : '') + '24px "Noto Sans TC","Microsoft JhengHei",sans-serif';
        c.fillText(buf, 76, y); y += 38; buf = ch;
      } else buf += ch;
    }
    if(y > 1550){ endP(); startP(); }
    c.fillStyle = line.startsWith('【') ? '#006960' : '#192f44';
    c.font = (line.startsWith('【') ? 'bold ' : '') + '24px "Noto Sans TC","Microsoft JhengHei",sans-serif';
    c.fillText(buf, 76, y); y += 38;
  });
  endP();
  const file = buildPdfFile(images, 'NurseStart_輔導報表_' + (unit || 'unit') + '_' + (fid || Date.now()) + '.pdf');
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

/* ============================================================================
 * 登入送出 / PDF 預覽與下載處理
 * ========================================================================== */
el('profile').onsubmit = async e => {
  e.preventDefault();
  if(entry){
    if(!await beginAttempt()) return;
    entry = false;
    if(el('startFooterBar')) el('startFooterBar').hidden = true;
    report.close(); report.classList.remove('start');
    startMusic(); startView();
    return;
  }
  release();
  el('makePDF').disabled = true; el('errorPDF').textContent = '';
  try{
    const file = await drawReport(lastPdfFilter);
    if(!report.open) return;
    link = URL.createObjectURL(file);
    const save = el('savePDF'), share = el('sendPDF'), status = el('statusPDF');
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let supported = false;
    try{ supported = !!(navigator.share && navigator.canShare?.({ files: [file] })); }catch{}
    save.href = link; save.download = file.name; save.removeAttribute('target');
    save.textContent = ios && supported ? '儲存到檔案' : '下載 PDF';
    el('profile').hidden = true; el('output').hidden = false; report.scrollTop = 0;
    status.textContent = ios
      ? '提醒：此紀錄僅限當次查閱。選「儲存到檔案」後請立即保存。'
      : '提醒：此紀錄僅限本次完成當下檢視與下載／列印，結束或重整後即無法再次查詢！';

    async function send(){
      try{ await navigator.share({ files: [file], title: 'NurseStart Lab 學習紀錄' }); }
      catch(err){
        status.textContent = err.name === 'AbortError' ? '已取消，可重新操作。' : '若無法分享，請直接點「開啟 PDF」儲存或列印。';
        if(err.name !== 'AbortError') fallback();
      }
    }
    function fallback(){
      if(status.querySelector('a')) return;
      const a = document.createElement('a'); a.href = link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '開啟 PDF';
      status.append('　', a);
    }
    share.hidden = !supported;
    share.onclick = () => send();
    save.onclick = ev => {
      if(ios && supported){ ev.preventDefault(); send(); return; }
      fallback();
    };
    fallback();
  }catch(err){
    el('errorPDF').textContent = '產生紀錄時發生問題，請再試一次。';
  }finally{
    el('makePDF').disabled = false;
  }
};
