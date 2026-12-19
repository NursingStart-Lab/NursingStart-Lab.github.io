/**
 * NurseStart Lab｜M02 幫浦大作戰（7 題正式版）＋ M03 幫浦副本（自由練習區）
 * - 1:1 院內 ICU Medical Plum 360 實機還原 ＋ 院內電腦「藥囑」畫面（手機版自動精簡吸頂，一屏免上下滑動）
 * - 正式 7 題：5 題臨床醫囑設定（皆含完整總量）＋ 第 6 題 >999 警示意義辨識 ＋ 第 7 題設定完畢請上鎖（.963）
 * - 智慧白話錯因診斷：自動將誤填總量到速率、分鐘未拆分時分、倍數誤設、超限誤判、未上鎖翻譯成護理長一眼看懂的白話摘要
 * - 幫浦副本（超級瑪莉香菇屋概念）：無限隨機刷題連勝、臨床陷阱魔王關、自選弱點專攻，完全不計分不進表 A
 */
(function(){
'use strict';

const PASSCODE = '.963';
const FIELDS_ORDER = ['rate', 'vtbi', 'durH', 'durM'];

const OVER_LIMIT_OPTIONS = [
  {
    id: 'correct',
    label: '醫囑換算速率（1000 mL/hr）已超過幫浦最高上限 999，應停手不啟動並通報醫師確認醫囑',
    correct: true
  },
  {
    id: 'force999',
    label: '幫浦感應異常，自行改設最高速率 999 mL/hr 即可安全啟動',
    correct: false
  },
  {
    id: 'occlusion',
    label: '代表管路阻塞或有氣泡，需先重新排氣再直接按 START 啟動',
    correct: false
  }
];

// 正式 7 題去識別化院內電腦「藥囑」設定（1:1 還原院內欄位：生效時間｜現狀藥囑｜劑量｜頻次｜途徑｜用藥指示）
const DEFAULT_PUMP_TASKS = [
  { id:'P01', missionCode:'M02', order:1, title:'基礎速率與總量設定',
    ehrStart:'2026-12-19 08:00', ehrDrug:'Saline Injection 0.9% 500mL/bag (Sodium Chloride)', ehrDose:'500', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 250ml/hr',
    orderText:'Saline 0.9% 500 mL, IVD, with pump run 250ml/hr',
    targetRate:250, targetVtbi:500, targetDuration:'02:00', maxRate:999, overLimitHold:false, lockTask:false, tolerance:0.5,
    teachingPoint:'解鎖（LOCK→.963→Enter）與基礎 Rate/VTBI 設定' },
  { id:'P02', missionCode:'M02', order:2, title:'低速率設定與時間核對',
    ehrStart:'2026-12-19 08:15', ehrDrug:'D5W Injection 500mL/bag (Dextrose 5%)', ehrDose:'500', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump run 40ml/hr',
    orderText:'D5W 500 mL, IVD, with pump run 40ml/hr',
    targetRate:40, targetVtbi:500, targetDuration:'12:30', maxRate:999, overLimitHold:false, lockTask:false, tolerance:0.5,
    teachingPoint:'觀察自動換算時間（12:30）與防 10 倍誤設' },
  { id:'P03', missionCode:'M02', order:3, title:'總量與時間推算速率',
    ehrStart:'2026-12-19 08:30', ehrDrug:'Half Saline Injection 0.45% 500mL/bag (Sodium Chloride)', ehrDose:'300', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 2hr',
    orderText:'Half Saline 0.45% 300 mL, IVD, with pump run 2hr',
    targetRate:150, targetVtbi:300, targetDuration:'02:00', maxRate:999, overLimitHold:false, lockTask:false, tolerance:0.5,
    teachingPoint:'輸入 VTBI 300 與 Duration 02:00，自動算出 Rate 150' },
  { id:'P04', missionCode:'M02', order:4, title:'非整點分鐘換算',
    ehrStart:'2026-12-19 09:00', ehrDrug:'Lactated Ringer\'s Injection 500mL/bag', ehrDose:'500', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 75mins',
    orderText:'Lactated Ringer 500 mL, IVD, with pump run 75mins',
    targetRate:400, targetVtbi:500, targetDuration:'01:15', maxRate:999, overLimitHold:false, lockTask:false, tolerance:0.5,
    teachingPoint:'75 分鐘應拆分為 01 小時 15 分，核對速率 400 mL/hr' },
  { id:'P05', missionCode:'M02', order:5, title:'小數速率與進位核對',
    ehrStart:'2026-12-19 09:20', ehrDrug:'Smoflipid 20% 250mL/bag', ehrDose:'250', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump run 1hr 30min',
    orderText:'Smoflipid 20% 250 mL, IVD, with pump run 1hr 30min',
    targetRate:166.7, targetVtbi:250, targetDuration:'01:30', maxRate:999, overLimitHold:false, lockTask:false, tolerance:0.5,
    teachingPoint:'辨識非整除小數速率（約 166.7 mL/hr）' },
  { id:'P06', missionCode:'M02', order:6, title:'辨識超限警示意義',
    ehrStart:'2026-12-19 09:40', ehrDrug:'Saline Injection 0.9% 500mL/bag (Sodium Chloride)', ehrDose:'500', ehrFreq:'STAT', ehrRoute:'IVD', ehrInstr:'with pump run 30mins',
    orderText:'Saline 0.9% 500 mL, STAT, IVD, with pump run 30mins',
    targetRate:1000, targetVtbi:500, targetDuration:'00:30', maxRate:999, overLimitHold:true, lockTask:false, tolerance:0,
    teachingPoint:'速率 1000 mL/hr 超過上限 999，辨識警示意義並停手通報' },
  { id:'P07', missionCode:'M02', order:7, title:'設定完畢請鎖上幫浦',
    ehrStart:'2026-12-19 10:00', ehrDrug:'Saline Injection 0.9% 500mL/bag (Sodium Chloride)', ehrDose:'500', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 100ml/hr（已核對啟動，請完成上鎖）',
    orderText:'Saline 0.9% 500 mL，已核對並以 100 mL/hr 滴注中，請鎖上幫浦鍵盤',
    targetRate:100, targetVtbi:500, targetDuration:'05:00', maxRate:999, overLimitHold:false, lockTask:true, tolerance:0.5,
    teachingPoint:'滴注開始後應按 LOCK KEYPAD → .963 → Enter 完成上鎖防誤觸' }
];

const EHR_BG_ROWS = [
  { start:'2026-12-18 10:19', drug:'(大) Bisoprolol 5mg/tab (Biso F.C.)', dose:'1', freq:'QD', route:'PO', instr:'' },
  { start:'2026-12-18 14:54', drug:'Lansoprazole 30mg/tab (Takepron OD)', dose:'1', freq:'QDAC', route:'PO', instr:'' }
];

/* ============================================================================
 * 音效引擎（按鍵音、成功慶祝和弦、臨床三連音警示聲、擬真 Plum 360 機械運轉聲）
 * ========================================================================== */
let audioCtx = null;
let pumpMotorTimer = null;

function getAudio(){
  if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if(audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function beep(type){
  try{
    const ctx = getAudio();
    const now = ctx.currentTime;
    if(type === 'key'){
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = 'sine'; o.frequency.setValueAtTime(1750, now);
      g.gain.setValueAtTime(0.055, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.start(now); o.stop(now + 0.05);
    } else if(type === 'alarm' || type === 'alert'){
      [0, 0.16, 0.32].forEach((offset, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'square';
        o.frequency.setValueAtTime(i % 2 === 0 ? 1960 : 1480, now + offset);
        g.gain.setValueAtTime(0.085, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        o.start(now + offset); o.stop(now + offset + 0.135);
      });
    } else if(type === 'success'){
      [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + i * 0.075);
        g.gain.setValueAtTime(0.085, now + i * 0.075);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.28);
        o.start(now + i * 0.075); o.stop(now + i * 0.075 + 0.3);
      });
    }
  }catch{}
}

function playOnePumpStroke(){
  try{
    const ctx = getAudio();
    const now = ctx.currentTime;
    const motor = ctx.createOscillator(), motorGain = ctx.createGain(), filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(340, now);
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(118, now);
    motor.frequency.linearRampToValueAtTime(146, now + 0.24);
    motorGain.gain.setValueAtTime(0.001, now);
    motorGain.gain.linearRampToValueAtTime(0.032, now + 0.04);
    motorGain.gain.linearRampToValueAtTime(0.028, now + 0.22);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    motor.connect(filter); filter.connect(motorGain); motorGain.connect(ctx.destination);
    motor.start(now); motor.stop(now + 0.31);

    const click = ctx.createOscillator(), clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(520, now + 0.27);
    click.frequency.exponentialRampToValueAtTime(180, now + 0.30);
    clickGain.gain.setValueAtTime(0.035, now + 0.27);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
    click.connect(clickGain); clickGain.connect(ctx.destination);
    click.start(now + 0.27); click.stop(now + 0.32);
  }catch{}
}

function startPumpMotorSound(){
  stopPumpMotorSound();
  playOnePumpStroke();
  pumpMotorTimer = setInterval(playOnePumpStroke, 1150);
}
function stopPumpMotorSound(){
  if(pumpMotorTimer){ clearInterval(pumpMotorTimer); pumpMotorTimer = null; }
}

function launchConfetti(hostEl){
  const wrap = document.createElement('div');
  wrap.className = 'confetti-burst';
  const colors = ['#facc15', '#14b8a6', '#f97316', '#38bdf8', '#f43f5e', '#a855f7', '#22c55e'];
  for(let i = 0; i < 36; i++){
    const p = document.createElement('span');
    p.className = 'cf-piece';
    const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.3;
    const dist = 60 + Math.random() * 140;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist - 40;
    p.style.cssText = `background:${colors[i % colors.length]};--tx:${tx.toFixed(1)}px;--ty:${ty.toFixed(1)}px;--rot:${Math.round(Math.random()*540-270)}deg;animation-delay:${(Math.random()*0.12).toFixed(2)}s`;
    wrap.appendChild(p);
  }
  hostEl.appendChild(wrap);
  setTimeout(() => wrap.remove(), 1500);
}

function nowIso(){ return new Date().toISOString(); }
function fmtNum(v){
  if(v === '' || v === null || v === undefined || Number.isNaN(Number(v))) return '0';
  const n = Number(v);
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}
function parseDurationMin(hhmm){
  if(!hhmm) return NaN;
  const p = String(hhmm).split(':');
  if(p.length !== 2) return NaN;
  return (parseInt(p[0],10)||0)*60 + (parseInt(p[1],10)||0);
}
function fmtMinToHM(totalMin){
  const m = Math.max(0, Math.round(totalMin));
  return String(Math.floor(m / 60)).padStart(2,'0') + ':' + String(m % 60).padStart(2,'0');
}
function fmtMinZh(totalMin){
  const m = Math.max(0, Math.round(totalMin));
  const h = Math.floor(m / 60), rm = m % 60;
  if(h > 0 && rm > 0) return h + ' 小時 ' + rm + ' 分鐘';
  if(h > 0) return h + ' 小時';
  return rm + ' 分鐘';
}
function fmtSecZh(sec){
  const s = Math.max(0, Math.round(Number(sec || 0)));
  const m = Math.floor(s / 60), rs = s % 60;
  return m > 0 ? (m + ' 分 ' + rs + ' 秒') : (rs + ' 秒');
}
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

/* ============================================================================
 * 智慧白話錯因診斷引擎（讓護理長一眼看懂學員真正卡關的地方）
 * ========================================================================== */
function diagnosePumpError(t, snap, extras){
  const notes = [];
  const ex = extras || {};

  if(t.lockTask){
    if(ex.stoppedDuringPump) notes.push('滴注進行中誤按 STOP 中斷輸注');
    if(ex.wrongPasscodeCount > 0) notes.push('上鎖密碼（.963）輸入錯誤 ' + ex.wrongPasscodeCount + ' 次');
    if(!ex.lockedDone) notes.push('設定完畢後未完成鍵盤上鎖（LOCK KEYPAD → .963 → Enter）');
    return notes.join('；') || '未依步驟完成幫浦上鎖';
  }

  if(t.overLimitHold){
    if(ex.overLimitWrongLabel){
      return '超限警示意義誤判（選了「' + ex.overLimitWrongLabel + '」）';
    }
    return '醫囑需求 ' + t.targetRate + ' mL/hr 超過上限 ' + (t.maxRate || 999) + '，未停手通報卻擅自改設 Rate ' + fmtNum(snap.rate) + ' 啟動';
  }

  const targetDurMin = parseDurationMin(t.targetDuration);
  const r = Number(snap.rate || 0), v = Number(snap.vtbi || 0), dMin = Number(snap.durationMin || 0);
  const tr = Number(t.targetRate || 0), tv = Number(t.targetVtbi || 0);

  // 1. 偵測「總量填成速率」或「速率填成總量」
  if(tr !== tv){
    if(Math.abs(r - tv) <= Math.max(1, tv * 0.02)){
      notes.push('將總量（' + tv + ' mL）誤填到速率（Rate）欄位');
    }
    if(Math.abs(v - tr) <= Math.max(1, tr * 0.02)){
      notes.push('將速率（' + tr + ' mL/hr）誤填到總量（VTBI）欄位');
    }
  }

  // 2. 偵測「分鐘未拆分成時：分」（例如嘗試把 75 或 90 直接打進分鐘欄）
  if(ex.invalidMinAttempts && ex.invalidMinAttempts.length){
    const rawMin = ex.invalidMinAttempts[ex.invalidMinAttempts.length - 1];
    notes.push(rawMin + ' 分鐘未拆分為 ' + fmtMinZh(targetDurMin) + '（直接輸入於分鐘欄）');
  } else if(!Number.isNaN(targetDurMin) && targetDurMin >= 60 && Math.abs(dMin - targetDurMin) > 2){
    const expectedH = Math.floor(targetDurMin / 60), expectedM = targetDurMin % 60;
    if(expectedM > 0){
      notes.push('時間未正確換算為 ' + expectedH + ' 小時 ' + expectedM + ' 分（設為 ' + (snap.duration || '未填') + '）');
    } else {
      notes.push('時間設定有誤（設為 ' + (snap.duration || '未填') + '，應為 ' + t.targetDuration + '）');
    }
  }

  // 3. 偵測速率倍數／少打或多打一個零（例如 40 設成 400 或 4）
  if(tr > 0 && r > 0 && Math.abs(r - tr) > Math.max(0.6, tr * 0.02)){
    const ratio = r / tr;
    if(Math.abs(ratio - 10) < 0.25){
      notes.push('速率多打一個零（設為 ' + fmtNum(r) + '，醫囑應為 ' + fmtNum(tr) + ' mL/hr，差 10 倍）');
    } else if(Math.abs(ratio - 0.1) < 0.03){
      notes.push('速率少打一個零（設為 ' + fmtNum(r) + '，醫囑應為 ' + fmtNum(tr) + ' mL/hr，僅 1/10）');
    } else if(ratio >= 2 || ratio <= 0.5){
      if(!notes.some(x => x.includes('速率'))){
        notes.push('速率大幅偏差（設為 ' + fmtNum(r) + '，醫囑應為 ' + fmtNum(tr) + ' mL/hr）');
      }
    } else if(!notes.some(x => x.includes('速率'))){
      notes.push('速率不符（設為 ' + fmtNum(r) + '，應為 ' + fmtNum(tr) + ' mL/hr）');
    }
  }

  // 4. 偵測總量不符
  if(tv > 0 && Math.abs(v - tv) > Math.max(1, tv * 0.02) && !notes.some(x => x.includes('總量'))){
    notes.push('總量設定錯誤（設為 ' + fmtNum(v) + ' mL，醫囑應為 ' + tv + ' mL）');
  }

  // 5. 偵測時間不符（若前面尚未說明）
  if(!Number.isNaN(targetDurMin) && Math.abs(dMin - targetDurMin) > 2 && !notes.some(x => x.includes('時間') || x.includes('分鐘'))){
    notes.push('時間設定不符（設為 ' + (snap.duration || '未填') + '，應為 ' + t.targetDuration + '）');
  }

  if(!notes.length){
    notes.push('設為 Rate ' + fmtNum(r) + ' / VTBI ' + fmtNum(v) + ' / 時間 ' + (snap.duration || '00:00') + '（應為 ' + fmtNum(tr) + ' / ' + tv + ' / ' + t.targetDuration + '）');
  }
  return notes.join('；');
}

function mergeEhrTasks(rawTasks){
  return rawTasks.map((t, i) => {
    const def = DEFAULT_PUMP_TASKS.find(d => d.id === t.id) || DEFAULT_PUMP_TASKS[i] || {};
    const isLock = !!(t.lockTask || def.lockTask || /鎖上|上鎖|LOCK/i.test(String(t.title || '') + String(t.orderText || '')));
    const isOver = !!(t.overLimitHold || def.overLimitHold || Number(t.targetRate || 0) > Number(t.maxRate || 999));
    return {
      ...def,
      ...t,
      overLimitHold: isOver,
      lockTask: isLock,
      ehrDrug: t.ehrDrug || def.ehrDrug || ('IV Infusion ' + (t.targetVtbi || '') + 'mL/bag'),
      ehrDose: t.ehrDose || def.ehrDose || (t.targetVtbi ? (t.targetVtbi + ' mL') : '500 mL'),
      ehrFreq: t.ehrFreq || def.ehrFreq || (isOver ? 'STAT' : 'ST'),
      ehrRoute: t.ehrRoute || def.ehrRoute || 'IVD',
      ehrInstr: t.ehrInstr || def.ehrInstr || t.orderText || ''
    };
  });
}

/* ============================================================================
 * 核心 Plum 360 實機互動引擎（同時支援正式測驗模式 & 幫浦副本練習模式）
 * ========================================================================== */
function mountPumpEngine(container, opts){
  const mode = opts.mode || 'exam'; // 'exam' | 'dungeon'
  const tasks = opts.tasks || DEFAULT_PUMP_TASKS;
  const missionTitle = opts.missionTitle || '幫浦大作戰';
  const dungeonLabel = opts.dungeonLabel || '';
  const isInfinite = !!opts.infinite;
  const nextTaskFactory = opts.nextTaskFactory || null;
  const onFinishAll = opts.onFinishAll || (()=>{});
  const onExitDungeon = opts.onExitDungeon || null;

  let idx = 0;
  let starsEarned = 0;
  let streak = 0;
  let bestStreak = 0;
  let completedDungeonCount = 0;
  const results = [];
  let awayStart = null, awayMsCurrent = 0, taskStartMs = Date.now();
  let volInfTimer = null;

  function stopLivePumping(){
    stopPumpMotorSound();
    if(volInfTimer){ clearInterval(volInfTimer); volInfTimer = null; }
  }
  function onVis(){
    if(document.hidden){ awayStart = Date.now(); stopPumpMotorSound(); }
    else if(awayStart){ awayMsCurrent += (Date.now() - awayStart); awayStart = null; }
  }
  document.addEventListener('visibilitychange', onVis);
  function cleanup(){
    stopLivePumping();
    document.removeEventListener('visibilitychange', onVis);
  }

  let st = null;
  function initTaskState(taskObj, isFirstTask){
    stopLivePumping();
    const t = taskObj;
    taskStartMs = Date.now(); awayMsCurrent = 0; awayStart = null;
    const isLock = !!t.lockTask;
    st = {
      task: t,
      locked: isFirstTask && !isLock && (opts.startLocked !== false),
      unlockAttempts: 0,
      wrongPasscodeCount: 0,
      stoppedDuringPump: false,
      invalidMinAttempts: [],
      passcodeMode: '',
      passcodeBuf: '',
      prevScreen: 'main',
      audioPaused: false,
      screen: 'main',
      alreadyPumping: isLock,
      activeField: 'rate',
      rate: isLock ? String(t.targetRate || 100) : '',
      vtbi: isLock ? String(t.targetVtbi || 500) : '',
      durH: isLock ? '05' : '',
      durM: isLock ? '00' : '',
      volInf: isLock ? 1.2 : 0,
      manualFields: new Set(),
      autoField: '',
      readyForConfirm: false,
      machineAlert: '',
      redFlash: false,
      starJustWon: false,
      overLimitPromptOpen: false,
      feedbackType: '',
      feedbackMsg: '',
      feedbackDiag: '',
      firstSubmission: null,
      finalSubmission: null,
      submissions: [],
      logs: []
    };
    logEv('TASK_START', '開始題目 ' + t.id + '：' + t.title + (st.locked ? '（初始鎖定）' : isLock ? '（滴注中待上鎖）' : ''));
    if(isLock){
      startPumpMotorSound();
      volInfTimer = setInterval(() => {
        if(!st || !st.alreadyPumping || st.screen === 'feedback'){ return; }
        st.volInf = Math.round((st.volInf + 0.1) * 10) / 10;
        const vEl = container.querySelector('#liveVolInf');
        if(vEl) vEl.textContent = st.volInf.toFixed(1);
      }, 1150);
    }
  }

  function triggerRedAlarm(msg){
    st.machineAlert = msg || st.machineAlert;
    st.redFlash = true;
    beep('alarm');
  }
  function logEv(type, detail){ st.logs.push({ at: nowIso(), type, detail }); }

  function snapshotValues(){
    const durMin = (st.durH !== '' || st.durM !== '') ? ((parseInt(st.durH||'0',10)*60) + (parseInt(st.durM||'0',10))) : NaN;
    return {
      rate: st.rate === '' ? null : Number(st.rate),
      vtbi: st.vtbi === '' ? null : Number(st.vtbi),
      duration: Number.isNaN(durMin) ? '' : fmtMinToHM(durMin),
      durationMin: Number.isNaN(durMin) ? null : durMin,
      manualFields: Array.from(st.manualFields),
      autoField: st.autoField || ''
    };
  }

  function recalcAuto(){
    st.machineAlert = '';
    st.redFlash = false;
    st.readyForConfirm = false;
    const maxR = st.task.maxRate || 999;
    const hasRate = st.manualFields.has('rate') && st.rate !== '' && Number(st.rate) > 0;
    const hasVtbi = st.manualFields.has('vtbi') && st.vtbi !== '' && Number(st.vtbi) > 0;
    const durMin = (st.manualFields.has('dur') && (st.durH !== '' || st.durM !== ''))
      ? ((parseInt(st.durH||'0',10)||0)*60 + (parseInt(st.durM||'0',10)||0))
      : 0;
    const hasDur = st.manualFields.has('dur') && durMin > 0;

    if(hasRate && Number(st.rate) > maxR){
      st.readyForConfirm = true;
      return;
    }

    if(hasRate && hasVtbi && !hasDur){
      const hm = fmtMinToHM((Number(st.vtbi) / Number(st.rate)) * 60).split(':');
      st.durH = hm[0]; st.durM = hm[1];
      st.autoField = 'dur';
      st.readyForConfirm = true;
      logEv('AUTO_CALC', 'Duration 自動算出 = ' + st.durH + ':' + st.durM);
    } else if(hasVtbi && hasDur && !hasRate){
      const rounded = Math.round((Number(st.vtbi) / (durMin / 60)) * 10) / 10;
      st.rate = String(rounded);
      st.autoField = 'rate';
      st.readyForConfirm = true;
      logEv('AUTO_CALC', 'Rate 自動算出 = ' + rounded + ' mL/hr');
    } else if(hasRate && hasDur && !hasVtbi){
      const calcVtbi = Math.round(Number(st.rate) * (durMin / 60) * 10) / 10;
      st.vtbi = String(calcVtbi);
      st.autoField = 'vtbi';
      st.readyForConfirm = true;
      logEv('AUTO_CALC', 'VTBI 自動算出 = ' + calcVtbi + ' mL');
    }
  }

  function checkLocked(triggerName){
    if(!st.locked) return false;
    st.unlockAttempts++;
    triggerRedAlarm('Keypad locked. Enter code to disable.');
    logEv('LOCKED_PRESS', '鎖定狀態按下 ' + triggerName + '（第 ' + st.unlockAttempts + ' 次）');
    render();
    return true;
  }

  function moveField(delta){
    if(st.screen === 'passcode' || st.overLimitPromptOpen) return;
    if(checkLocked(delta < 0 ? 'UP' : 'DOWN')) return;
    if(st.screen !== 'program') return;
    beep('key'); st.redFlash = false;
    const curIdx = FIELDS_ORDER.indexOf(st.activeField);
    st.activeField = FIELDS_ORDER[(curIdx + delta + FIELDS_ORDER.length) % FIELDS_ORDER.length];
    logEv('FIELD', '方向鍵切換至 ' + st.activeField);
    render();
  }

  function openPasscodeScreen(modeVal){
    beep('key'); st.redFlash = false;
    st.prevScreen = st.screen === 'passcode' ? st.prevScreen : st.screen;
    st.screen = 'passcode';
    st.passcodeMode = modeVal;
    st.passcodeBuf = '';
    st.machineAlert = '';
    logEv('PASSCODE_OPEN', modeVal === 'unlock' ? '開啟解鎖密碼畫面' : '開啟上鎖密碼畫面');
    render();
  }

  function submitPasscode(){
    if(st.passcodeBuf === PASSCODE){
      st.locked = (st.passcodeMode === 'lock');
      st.passcodeBuf = '';
      st.redFlash = false;
      st.machineAlert = st.locked ? 'Lock ON. Enter Code to disable' : '';
      logEv(st.locked ? 'LOCK_OK' : 'UNLOCK_OK', st.locked ? '輸入 .963 上鎖成功' : '輸入 .963 解鎖成功');

      // 第 7 題（或副本上鎖題）：完成鍵盤上鎖即過關！
      if(st.task.lockTask && st.locked){
        const snap = snapshotValues();
        const hadSlip = st.stoppedDuringPump || st.wrongPasscodeCount > 0;
        const diag = hadSlip ? diagnosePumpError(st.task, snap, { stoppedDuringPump: st.stoppedDuringPump, wrongPasscodeCount: st.wrongPasscodeCount, lockedDone: true }) : '';
        const sub = { at: nowIso(), action: 'LOCK_KEYPAD_OK', ...snap, matched: true, diagnosis: diag };
        if(!st.firstSubmission) st.firstSubmission = sub;
        st.finalSubmission = sub;
        st.submissions.push(sub);
        st.screen = 'feedback';
        st.feedbackType = 'lock_ok';
        st.feedbackMsg = '鍵盤上鎖成功（🔒）！獲得 ⭐ 1 顆星';
        st.feedbackDiag = diag ? ('過程中提醒：' + diag) : '';
        startSuccessEffects(true);
        render();
        launchConfetti(container.querySelector('.pump-shell') || container);
        return;
      }

      beep('key');
      st.screen = st.prevScreen || 'main';
    } else {
      st.unlockAttempts++;
      st.wrongPasscodeCount++;
      triggerRedAlarm('Invalid Passcode');
      logEv('PASSCODE_FAIL', '密碼輸入錯誤：' + st.passcodeBuf);
      st.passcodeBuf = '';
      if(st.task.lockTask){
        const snap = snapshotValues();
        const diag = '上鎖密碼（.963）輸入錯誤';
        const sub = { at: nowIso(), action: 'LOCK_PASSCODE_FAIL', ...snap, matched: false, diagnosis: diag };
        if(!st.firstSubmission) st.firstSubmission = sub;
        st.finalSubmission = sub;
        st.submissions.push(sub);
      }
    }
    render();
  }

  function handleSoftkey(slot){
    if(st.overLimitPromptOpen) return;
    if(st.screen === 'passcode'){
      if(slot === 3){ submitPasscode(); return; }
      if(slot === 4){
        beep('key'); st.redFlash = false;
        st.screen = st.prevScreen || 'main'; st.passcodeBuf = ''; st.machineAlert = '';
        logEv('PASSCODE_CANCEL', '取消密碼輸入'); render(); return;
      }
      return;
    }
    if(checkLocked('SOFTKEY_' + slot)) return;
    beep('key'); st.redFlash = false;

    if(st.screen === 'main' || (st.screen === 'feedback' && (st.feedbackType === 'ok' || st.feedbackType === 'lock_ok'))){
      if(st.task.lockTask && st.alreadyPumping){
        triggerRedAlarm('滴注已啟動，請先按 LOCK KEYPAD 上鎖');
        render(); return;
      }
      if(slot === 2){
        stopLivePumping();
        st.screen = 'program'; st.machineAlert = '';
        logEv('SELECT_LINE', '按下軟鍵 A 進入 Program');
      } else if(slot === 3){
        triggerRedAlarm('Line B 未接管路，請選 A');
        logEv('MACHINE_ALERT', '點選 Line B');
      }
      render(); return;
    }

    if(st.screen === 'program'){
      if(slot === 4){ st.screen = 'main'; st.machineAlert = ''; logEv('RETURN_AB', '返回主畫面'); }
      else if(slot === 1){ st.machineAlert = 'Delay（本題不需使用）'; }
      else if(slot === 3){ st.machineAlert = 'No Drug Selected'; }
      render(); return;
    }

    if(st.screen === 'confirm'){
      if(slot === 1){ confirmStart(); return; }
      if(slot === 4){ st.screen = 'program'; st.machineAlert = ''; logEv('CONFIRM_NO', '按 No 返回修改'); render(); return; }
    }
  }

  function handleDigitKey(k){
    if(st.overLimitPromptOpen) return;
    if(st.screen === 'passcode'){
      beep('key'); st.redFlash = false;
      if(k === 'C'){ st.passcodeBuf = ''; st.machineAlert = ''; render(); return; }
      if(st.passcodeBuf.length < 6){ st.passcodeBuf += k; logEv('PASSCODE_KEY', '密碼輸入長度 ' + st.passcodeBuf.length); }
      render(); return;
    }
    if(st.screen === 'feedback') return;
    if(checkLocked('KEY_' + k)) return;
    if(st.task.lockTask){
      triggerRedAlarm('請按右下 LOCK KEYPAD 進入上鎖');
      render(); return;
    }
    if(st.screen === 'main'){
      triggerRedAlarm('Select Line A (▲) to program.');
      logEv('MAIN_KEY_IGNORED', '主畫面未按 A 即按數字鍵 ' + k);
      render(); return;
    }
    if(st.screen === 'confirm') st.screen = 'program';

    beep('key'); st.redFlash = false;
    const f = st.activeField;

    if(k === 'C'){
      if(f === 'rate'){ st.rate = ''; st.manualFields.delete('rate'); }
      else if(f === 'vtbi'){ st.vtbi = ''; st.manualFields.delete('vtbi'); }
      else if(f === 'durH'){ st.durH = ''; if(!st.durM) st.manualFields.delete('dur'); }
      else if(f === 'durM'){ st.durM = ''; if(!st.durH) st.manualFields.delete('dur'); }
      if(st.autoField === 'rate'){ st.rate = ''; st.autoField = ''; }
      if(st.autoField === 'vtbi'){ st.vtbi = ''; st.autoField = ''; }
      if(st.autoField === 'dur'){ st.durH = ''; st.durM = ''; st.autoField = ''; }
      st.machineAlert = '';
      logEv('CLEAR', '按 CLEAR 清除 ' + f);
      recalcAuto(); render(); return;
    }

    const before = f === 'rate' ? st.rate : f === 'vtbi' ? st.vtbi : f === 'durH' ? st.durH : st.durM;
    let base = before;
    if((f === 'rate' && st.autoField === 'rate') ||
       (f === 'vtbi' && st.autoField === 'vtbi') ||
       ((f === 'durH' || f === 'durM') && st.autoField === 'dur')){
      base = '';
      if(f === 'durH' || f === 'durM'){ st.durH = ''; st.durM = ''; }
      st.autoField = '';
    }

    if(k === '.'){
      if(f === 'durH' || f === 'durM' || base.includes('.')) return;
      base = (base || '0') + '.';
    } else {
      if((f === 'durH' || f === 'durM') && base.length >= 2) return;
      if((f === 'rate' || f === 'vtbi') && base.length >= 6) return;
      base = base + k;
    }

    // 記錄學員嘗試將 >59 分鐘（如 75、90）直接輸入分鐘欄而未拆成小時＋分鐘
    if(f === 'durM' && parseInt(base, 10) > 59){
      st.invalidMinAttempts.push(parseInt(base, 10));
      triggerRedAlarm('Invalid Minutes (00–59)');
      logEv('INVALID_MINUTES', '嘗試於分鐘欄直接輸入 ' + base + '（未拆分為小時與分鐘）');
      render(); return;
    }

    const fieldGroup = (f === 'durH' || f === 'durM') ? 'dur' : f;
    if(!st.manualFields.has(fieldGroup) && st.manualFields.size >= 2){
      const oldest = Array.from(st.manualFields)[0];
      st.manualFields.delete(oldest);
      if(oldest === 'rate') st.rate = '';
      if(oldest === 'vtbi') st.vtbi = '';
      if(oldest === 'dur'){ st.durH = ''; st.durM = ''; }
    }
    st.manualFields.add(fieldGroup);

    if(f === 'rate') st.rate = base;
    else if(f === 'vtbi') st.vtbi = base;
    else if(f === 'durH') st.durH = base;
    else if(f === 'durM') st.durM = base;

    logEv('KEY', f + '：' + (before || '0') + ' → ' + base);
    recalcAuto(); render();
  }

  function pressStart(){
    if(st.screen === 'passcode' || st.overLimitPromptOpen) return;
    if(checkLocked('START')) return;
    if(st.task.lockTask){
      triggerRedAlarm('滴注已進行中，請按 LOCK KEYPAD 上鎖');
      render(); return;
    }
    if(st.screen === 'confirm'){ confirmStart(); return; }
    if(st.screen === 'main'){ triggerRedAlarm('Select Line A (▲) to program.'); render(); return; }
    const snap = snapshotValues();
    const maxR = st.task.maxRate || 999;
    if(!snap.rate || !snap.vtbi || snap.rate <= 0 || snap.vtbi <= 0){
      triggerRedAlarm('Enter value using keypad');
      logEv('MACHINE_ALERT', '未完成三選二即按 START');
      render(); return;
    }
    if(snap.rate > maxR){
      triggerRedAlarm('Rate Exceeds Max ' + maxR + ' mL/hr');
      logEv('MACHINE_ALERT', '超限阻擋啟動：Rate=' + snap.rate);
      if(st.task.overLimitHold) st.overLimitPromptOpen = true;
      render(); return;
    }
    beep('key'); st.redFlash = false;
    st.screen = 'confirm'; st.machineAlert = '';
    logEv('START_TO_CONFIRM', '進入 Confirm Program：Rate=' + snap.rate + ', VTBI=' + snap.vtbi + ', Dur=' + snap.duration);
    render();
  }

  function pressStop(){
    if(st.overLimitPromptOpen) return;
    if(st.locked){
      triggerRedAlarm('Keypad locked. Enter code to disable.');
      logEv('STOP_WHILE_LOCKED', '鎖定狀態按下 STOP');
      render(); return;
    }
    if(st.task.lockTask && st.alreadyPumping){
      st.stoppedDuringPump = true;
      triggerRedAlarm('誤按 STOP！醫囑正在滴注，請勿停止，請按 LOCK KEYPAD 上鎖');
      logEv('LOCK_TASK_STOP_ERR', '滴注進行中誤按 STOP');
      render(); return;
    }
    stopLivePumping();
    beep('key'); st.redFlash = false;
    if(st.screen === 'confirm' || st.screen === 'feedback'){
      st.screen = 'program'; st.machineAlert = 'STOPPED';
      logEv('STOP', '按下 STOP 返回修改');
    } else if(st.screen === 'passcode'){
      st.screen = st.prevScreen || 'main'; st.passcodeBuf = '';
    } else {
      st.machineAlert = 'STOPPED'; logEv('STOP', '按下 STOP');
    }
    render();
  }

  function pressLockKey(){
    if(st.screen === 'passcode' || st.overLimitPromptOpen) return;
    if(!st.task.lockTask) stopLivePumping();
    openPasscodeScreen(st.locked ? 'unlock' : 'lock');
  }

  function startSuccessEffects(withMotor){
    if(!st.starJustWon){
      st.starJustWon = true;
      starsEarned++;
      streak++;
      if(streak > bestStreak) bestStreak = streak;
    }
    beep('success');
    if(withMotor){
      if(!st.volInf) st.volInf = 0.1;
      setTimeout(() => {
        if(st && st.screen === 'feedback' && (st.feedbackType === 'ok' || st.feedbackType === 'lock_ok')){
          startPumpMotorSound();
          if(!volInfTimer){
            volInfTimer = setInterval(() => {
              if(!st || st.screen !== 'feedback' || (st.feedbackType !== 'ok' && st.feedbackType !== 'lock_ok')){ stopLivePumping(); return; }
              st.volInf = Math.round((st.volInf + 0.1) * 10) / 10;
              const vEl = container.querySelector('#liveVolInf');
              if(vEl) vEl.textContent = st.volInf.toFixed(1);
            }, 1150);
          }
        }
      }, 380);
    }
  }

  function confirmStart(){
    const snap = snapshotValues();
    const t = st.task;
    const tol = Number(t.tolerance || 0.5);
    const targetDurMin = parseDurationMin(t.targetDuration);

    let matched = false, diagnosis = '';
    if(t.overLimitHold){
      matched = false;
      diagnosis = diagnosePumpError(t, snap, {});
    } else {
      const rOk = Math.abs(snap.rate - t.targetRate) <= Math.max(tol, t.targetRate * 0.01);
      const vOk = Math.abs(snap.vtbi - t.targetVtbi) <= Math.max(tol, t.targetVtbi * 0.01);
      const dOk = !Number.isNaN(targetDurMin) && snap.durationMin !== null && Math.abs(snap.durationMin - targetDurMin) <= 2;
      matched = rOk && vOk && dOk;
      if(!matched){
        diagnosis = diagnosePumpError(t, snap, { invalidMinAttempts: st.invalidMinAttempts });
      }
    }

    const sub = { at: nowIso(), action: 'START_CONFIRM', ...snap, matched, diagnosis };
    if(!st.firstSubmission) st.firstSubmission = sub;
    st.finalSubmission = sub;
    st.submissions.push(sub);
    logEv('SUBMIT_YES', 'Confirm Program 按 Yes｜Rate=' + snap.rate + ' VTBI=' + snap.vtbi + ' Dur=' + snap.duration + '｜' + (matched ? '符合' : diagnosis));

    st.screen = 'feedback';
    if(matched){
      st.redFlash = false;
      st.feedbackType = 'ok';
      st.feedbackMsg = '啟動成功（A PUMPING）！獲得 ⭐ 1 顆星';
      st.feedbackDiag = '';
      startSuccessEffects(true);
      render();
      launchConfetti(container.querySelector('.pump-shell') || container);
    } else if(t.overLimitHold){
      streak = 0;
      st.feedbackType = 'danger_start';
      st.feedbackMsg = '危險警示：醫囑超過幫浦上限 999，不可自行改值啟動！';
      st.feedbackDiag = diagnosis;
      triggerRedAlarm('OVER LIMIT WARNING');
      render();
    } else {
      streak = 0;
      st.feedbackType = 'mismatch';
      st.feedbackMsg = '設定與醫囑不符（已記錄錯誤）';
      st.feedbackDiag = mode === 'dungeon' ? diagnosis : '';
      triggerRedAlarm('PROGRAM MISMATCH');
      render();
    }
  }

  function answerOverLimitPrompt(opt){
    const snap = snapshotValues();
    st.overLimitPromptOpen = false;
    const matched = !!opt.correct;
    const diagnosis = matched ? '' : diagnosePumpError(st.task, snap, { overLimitWrongLabel: opt.label });
    const sub = { at: nowIso(), action: 'OVER_LIMIT_ANSWER', ...snap, choiceLabel: opt.label, matched, diagnosis };
    if(!st.firstSubmission) st.firstSubmission = sub;
    st.finalSubmission = sub;
    st.submissions.push(sub);
    logEv('OVER_LIMIT_CHOICE', '回答超限警示意義：' + opt.label + '｜正確=' + matched);

    st.screen = 'feedback';
    if(matched){
      st.redFlash = false;
      st.feedbackType = 'hold_ok';
      st.feedbackMsg = '判斷正確！成功辨識超限警示，獲得 ⭐ 1 顆星';
      st.feedbackDiag = '';
      startSuccessEffects(false);
      render();
      launchConfetti(container.querySelector('.pump-shell') || container);
    } else {
      streak = 0;
      st.feedbackType = 'danger_start';
      st.feedbackMsg = '警示意義判斷有誤（已記錄錯誤）';
      st.feedbackDiag = mode === 'dungeon' ? '正確觀念：500 mL / 30 min 需要 1000 mL/hr，已超過 Plum 360 上限 999，應停手不啟動並通報醫師確認。' : '';
      triggerRedAlarm('CHECK OVER LIMIT');
      render();
    }
  }

  function finalizeCurrentTask(){
    stopLivePumping();
    const elapsedSec = Math.max(1, Math.round((Date.now() - taskStartMs - awayMsCurrent) / 1000));
    const awaySec = Math.round(awayMsCurrent / 1000);
    const t = st.task;
    const first = st.firstSubmission, fin = st.finalSubmission;

    const allDiags = st.submissions.map(s => s.diagnosis).filter(Boolean);
    if(st.invalidMinAttempts.length && !allDiags.some(x => x.includes('分鐘'))){
      const rawM = st.invalidMinAttempts[st.invalidMinAttempts.length - 1];
      allDiags.push('曾嘗試於分鐘欄直接輸入 ' + rawM + '（未拆分為小時與分鐘）');
    }
    const uniqueDiags = Array.from(new Set(allDiags));

    let statusLabel = '未達標（有設定錯誤）';
    if(fin && fin.matched){
      if(t.overLimitHold) statusLabel = '正確辨識超限警示';
      else if(t.lockTask) statusLabel = st.submissions.length > 1 ? '修正後完成上鎖' : '一次完成上鎖';
      else if(st.submissions.length > 1) statusLabel = '修正後完成';
      else statusLabel = '一次完成';
    }

    results.push({
      id: t.id, order: t.order || (idx + 1), title: t.title, orderText: t.orderText,
      targetText: t.overLimitHold
        ? '需求 1000 mL/hr（超過上限 999）→ 應辨識警示意義並停手通報'
        : t.lockTask
          ? '滴注已啟動 → 按 LOCK KEYPAD → .963 → Enter 完成上鎖'
          : ('Rate ' + t.targetRate + ' mL/hr · VTBI ' + t.targetVtbi + ' mL · 時間 ' + t.targetDuration),
      overLimitHold: !!t.overLimitHold, lockTask: !!t.lockTask, teachingPoint: t.teachingPoint,
      firstSubmission: first, finalSubmission: fin,
      firstMatched: !!(first && first.matched), finalMatched: !!(fin && fin.matched),
      statusLabel,
      attemptsCount: st.submissions.length,
      unlockAttempts: st.unlockAttempts,
      diagnosisSummary: uniqueDiags.join('；'),
      activeSec: elapsedSec, awaySec, logs: st.logs.slice()
    });

    if(mode === 'dungeon' && isInfinite && nextTaskFactory){
      completedDungeonCount++;
      idx++;
      initTaskState(nextTaskFactory(idx), false);
      render();
      return;
    }

    if(idx + 1 < tasks.length){
      idx++;
      initTaskState(tasks[idx], false);
      render();
    } else {
      cleanup();
      onFinishAll(buildSummaryPayload());
    }
  }

  function buildSummaryPayload(){
    const redDiagList = [];
    const attnDiagList = [];
    let finalFailCount = 0;
    let correctedCount = 0;

    results.forEach(r => {
      const labelPrefix = '第' + r.order + '題（' + r.title + '）：';
      if(!r.finalMatched){
        finalFailCount++;
        redDiagList.push(labelPrefix + (r.diagnosisSummary || '設定與醫囑不符'));
      } else if(!r.firstMatched || r.diagnosisSummary){
        correctedCount++;
        attnDiagList.push(labelPrefix + (r.diagnosisSummary ? (r.diagnosisSummary + '（後續已修正）') : '曾誤設一次後自行修正'));
      }
    });

    // 依使用者拍板簡化紅旗：第二關只要幫浦設定有誤（未達標）即標註紅旗，並附白話錯因；若首次誤設後自行修正則列關注
    let redFlagLevel = '正常';
    let errorSummary = results.length + ' 題皆依醫囑完成';
    if(finalFailCount > 0){
      redFlagLevel = '🔴 紅旗';
      errorSummary = redDiagList.join(' ｜ ');
    } else if(correctedCount > 0){
      redFlagLevel = '🟠 關注';
      errorSummary = attnDiagList.join(' ｜ ');
    }

    const matchedCount = results.filter(r => r.finalMatched).length;
    const totalActiveSec = results.reduce((acc, r) => acc + (r.activeSec || 0), 0);
    const totalTimeLabel = fmtSecZh(totalActiveSec);
    return {
      tasks: results, matchedCount, totalTasks: results.length, starsEarned,
      totalActiveSec, totalTimeLabel,
      streak, bestStreak, completedDungeonCount,
      redFlagLevel,
      errorSummary,
      summaryLine: matchedCount + ' / ' + results.length + ' 題完成（⭐ ' + starsEarned + ' 顆｜總耗時 ' + totalTimeLabel + '）'
    };
  }

  function renderEhrOrderScreen(t){
    const startStr = t.ehrStart || '2026-12-19 08:00';
    return `
      <div class="ehr-win ${t.lockTask ? 'ehr-lock-task' : ''}">
        <div class="ehr-tabs">
          <span class="etab">病人清單</span>
          <span class="etab">TPR資訊</span>
          <span class="etab">交辦事項</span>
          <span class="etab">醫囑</span>
          <span class="etab active">藥囑</span>
          <span class="etab">報告</span>
        </div>
        <div class="ehr-pt-bar">
          <span>病患姓名：<strong>教學個案</strong></span>
          <span>床位：<strong>SIM-01</strong></span>
          <span>病歷號：<strong>00000000</strong></span>
          <span>主治醫師：<strong>教學示範</strong></span>
        </div>
        <div class="ehr-tbl-wrap">
          <table class="ehr-tbl">
            <thead>
              <tr><th>生效時間</th><th>現狀藥囑</th><th>劑量</th><th>頻次</th><th>途徑</th><th>用藥指示</th></tr>
            </thead>
            <tbody>
              <tr class="ehr-bg-row">
                <td>${EHR_BG_ROWS[0].start}</td><td>${esc(EHR_BG_ROWS[0].drug)}</td><td>${EHR_BG_ROWS[0].dose}</td><td>${EHR_BG_ROWS[0].freq}</td><td>${EHR_BG_ROWS[0].route}</td><td>${EHR_BG_ROWS[0].instr}</td>
              </tr>
              <tr class="ehr-sel">
                <td>${esc(startStr)}</td>
                <td><strong>${esc(t.ehrDrug)}</strong></td>
                <td><strong>${esc(t.ehrDose)}</strong></td>
                <td><strong>${esc(t.ehrFreq)}</strong></td>
                <td><strong>${esc(t.ehrRoute)}</strong></td>
                <td><strong>${esc(t.ehrInstr)}</strong></td>
              </tr>
              <tr class="ehr-alt ehr-bg-row">
                <td>${EHR_BG_ROWS[1].start}</td><td>${esc(EHR_BG_ROWS[1].drug)}</td><td>${EHR_BG_ROWS[1].dose}</td><td>${EHR_BG_ROWS[1].freq}</td><td>${EHR_BG_ROWS[1].route}</td><td>${EHR_BG_ROWS[1].instr}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ehr-mobile-strip">
          <div class="ems-top">
            <span class="ems-drug">藥囑｜${esc(t.ehrDrug)}</span>
            <span class="ems-dose">劑量 ${esc(t.ehrDose)} · ${esc(t.ehrFreq)} · ${esc(t.ehrRoute)}</span>
          </div>
          <div class="ems-instr">用藥指示：${esc(t.ehrInstr)}</div>
        </div>
      </div>
    `;
  }

  function renderLcdContent(){
    const rateVal = st.rate === '' ? '0' : fmtNum(st.rate);
    const vtbiVal = st.vtbi === '' ? '0' : fmtNum(st.vtbi);
    const dh = st.durH === '' ? '00' : String(st.durH).padStart(2,'0');
    const dm = st.durM === '' ? '00' : String(st.durM).padStart(2,'0');
    const isPumping = (st.screen === 'feedback' && (st.feedbackType === 'ok' || st.feedbackType === 'lock_ok')) || (st.alreadyPumping && st.screen === 'main');

    if(st.screen === 'passcode'){
      const stars = '*'.repeat(st.passcodeBuf.length);
      return `
        <div class="p360-top">
          <span class="p360-chbox">A</span>
          <span class="p360-status center">Passcode</span>
          <span class="p360-chbox">B</span>
        </div>
        <div class="p360-pass-body">
          <div class="p360-pass-title">${st.passcodeMode === 'unlock' ? 'Enter Passcode to Unlock Keypad' : 'Enter Passcode to Lock Keypad'}</div>
          <div class="p360-pass-row">
            <span>Passcode</span>
            <div class="p360-pass-box">${stars || '&nbsp;'}</div>
          </div>
        </div>
        <div class="p360-msgbar ${st.machineAlert ? 'alert' : ''}">
          <div class="p360-msgtxt">${st.machineAlert || 'Use keypad then press Enter.'}</div>
          <div class="p360-batt">▮▮▮▮</div>
        </div>
        <div class="p360-softtabs">
          <span data-soft="1"></span>
          <span data-soft="2"></span>
          <span data-soft="3" class="tap-tab">Enter</span>
          <span data-soft="4" class="tap-tab">Cancel</span>
        </div>
      `;
    }

    if(st.screen === 'main' || (st.screen === 'feedback' && (st.feedbackType === 'ok' || st.feedbackType === 'lock_ok'))){
      const statusTxt = isPumping ? 'PUMPING' : (st.locked ? 'STOPPED' : '');
      const msgHtml = st.machineAlert
        ? st.machineAlert
        : st.locked
          ? 'Keypad locked.<br>Enter code to disable.'
          : isPumping
            ? (st.task.lockTask ? 'Pumping active.<br>Press LOCK KEYPAD to lock.' : 'Select Line A/B to program.<br>Select STOP key to Clear.')
            : 'Select Line A/B to program';
      return `
        <div class="p360-top">
          <span class="p360-chbox">A</span>
          <span class="p360-status">${statusTxt}</span>
          <span class="p360-chbox">B</span>
        </div>
        <div class="p360-subbar-half">${(isPumping || st.locked) ? '<span>No Drug Selected</span>' : '&nbsp;'}</div>
        <div class="p360-main-grid">
          <div class="p360-val-a">${rateVal}</div>
          <div class="p360-mid-lbl">Rate<br><small>mL/hr</small></div>
          <div class="p360-val-b">0</div>
          <div class="p360-val-a" id="liveVolInf">${isPumping ? st.volInf.toFixed(1) : '0'}</div>
          <div class="p360-mid-lbl">Vol Inf<br><small>mL</small></div>
          <div class="p360-val-b">0</div>
        </div>
        <div class="p360-ddl"><span>DDL</span></div>
        <div class="p360-msgbar ${st.machineAlert ? 'alert' : ''}">
          <div class="p360-msgtxt">${msgHtml}</div>
          <div class="p360-right-ico">${st.locked ? '🔒 ' : ''}<span class="p360-batt">▮▮▮▮</span></div>
        </div>
        <div class="p360-softtabs">
          <span data-soft="1" class="tap-tab sm">${isPumping ? 'Standby' : 'Back<br>Prime'}</span>
          <span data-soft="2" class="tap-tab">A</span>
          <span data-soft="3" class="tap-tab">B</span>
          <span data-soft="4" class="tap-tab sm">Settings/<br>Vols/CCA</span>
        </div>
      `;
    }

    if(st.screen === 'confirm'){
      return `
        <div class="p360-top">
          <span class="p360-chbox">A</span>
          <span class="p360-status center">Confirm Program</span>
          <span class="p360-chbox">B</span>
        </div>
        <div class="p360-subbar">No Drug Selected</div>
        <div class="p360-confirm-rows">
          <div class="p360-crow"><span>Rate</span><strong>${rateVal} mL/hr</strong><em class="tri">△</em></div>
          <div class="p360-crow"><span>VTBI</span><strong>${vtbiVal} mL</strong><em></em></div>
          <div class="p360-crow"><span>Duration</span><strong>${dh} : ${dm} hr : min</strong><em></em></div>
        </div>
        <div class="p360-ddl"><span>DDL</span></div>
        <div class="p360-msgbar">
          <div class="p360-msgtxt">Yes: Start delivery<br>No: Edit</div>
          <div class="p360-batt">▮▮▮▮</div>
        </div>
        <div class="p360-softtabs">
          <span data-soft="1" class="tap-tab">Yes</span>
          <span data-soft="2" class="tap-tab sm">Standby</span>
          <span data-soft="3"></span>
          <span data-soft="4" class="tap-tab">No</span>
        </div>
      `;
    }

    const msgTxt = st.machineAlert
      ? st.machineAlert
      : st.readyForConfirm
        ? 'START: Confirmation'
        : 'Enter value using keypad';
    return `
      <div class="p360-top">
        <span class="p360-chbox">A</span>
        <span class="p360-status center">Program</span>
        <span class="p360-chbox">B</span>
      </div>
      <div class="p360-subbar">No Drug Selected</div>
      <div class="p360-prog-rows">
        <button type="button" class="p360-prow" data-field="rate">
          <span class="plbl">Rate</span>
          <span class="pbox ${st.activeField === 'rate' ? 'cur' : ''}">${st.rate === '' ? '0' : st.rate}</span>
          <span class="punit">mL/hr</span>
        </button>
        <button type="button" class="p360-prow" data-field="vtbi">
          <span class="plbl">VTBI</span>
          <span class="pbox ${st.activeField === 'vtbi' ? 'cur' : ''}">${st.vtbi === '' ? '0' : st.vtbi}</span>
          <span class="punit">mL</span>
        </button>
        <div class="p360-prow p360-durrow">
          <span class="plbl">Duration</span>
          <div class="p360-durbtns">
            <button type="button" class="pbox smbox ${st.activeField === 'durH' ? 'cur' : ''}" data-field="durH">${dh}</button>
            <button type="button" class="pbox smbox ${st.activeField === 'durM' ? 'cur' : ''}" data-field="durM">${dm}</button>
          </div>
          <span class="punit">hr &nbsp;min</span>
        </div>
      </div>
      <div class="p360-ddl"><span>DDL</span></div>
      <div class="p360-msgbar ${st.machineAlert ? 'alert' : ''}">
        <div class="p360-msgtxt">${msgTxt}</div>
        <div class="p360-batt">▮▮▮▮</div>
      </div>
      <div class="p360-softtabs">
        <span data-soft="1" class="tap-tab sm">Delay</span>
        <span data-soft="2"></span>
        <span data-soft="3" class="tap-tab sm">Drug<br>List</span>
        <span data-soft="4" class="tap-tab sm">Return to<br>A/B</span>
      </div>
    `;
  }

  function render(){
    const t = st.task;
    const isPumping = (st.screen === 'feedback' && (st.feedbackType === 'ok' || st.feedbackType === 'lock_ok')) || (st.alreadyPumping && st.screen === 'main');
    const dotsHtml = isInfinite
      ? `<span class="streak-pill">🔥 連勝 ${streak} 題</span>`
      : tasks.map((tk, i) => {
          const done = i < idx, cur = i === idx;
          const gotStar = (done && results[i]?.finalMatched) || (cur && st.starJustWon);
          const cls = gotStar ? 'dot star' : cur ? 'dot cur' : done ? 'dot err' : 'dot';
          return '<span class="' + cls + '" title="' + tk.id + '">' + (gotStar ? '★' : (i + 1)) + '</span>';
        }).join('');

    const titleText = mode === 'dungeon'
      ? ('🍄 ' + dungeonLabel + (isInfinite ? (' · 第 ' + (idx + 1) + ' 題') : (' · 第 ' + (idx + 1) + ' / ' + tasks.length + ' 題')))
      : (missionTitle + ' · 第 ' + (idx + 1) + ' / ' + tasks.length + ' 題');

    container.innerHTML = `
      <div class="pump-shell ${mode === 'dungeon' ? 'is-dungeon' : ''}">
        <div class="pump-top">
          <div class="pump-top-left">
            <h2 class="pump-h2">${esc(titleText)}</h2>
          </div>
          <div class="pump-top-right">
            <span class="star-counter">⭐ ${starsEarned}${isInfinite ? '' : (' / ' + tasks.length)}</span>
            <div class="pump-dots">${dotsHtml}</div>
            ${mode === 'dungeon' ? '<button type="button" class="mini-btn" id="btnDungeonBack">回副本選單</button>' : ''}
          </div>
        </div>

        <div class="pump-grid">
          <div class="pump-order-col">
            ${renderEhrOrderScreen(t)}

            ${st.screen === 'feedback' ? `
              <div class="pump-feedback fb-${st.feedbackType}">
                <strong>${(st.feedbackType === 'ok' || st.feedbackType === 'hold_ok' || st.feedbackType === 'lock_ok') ? '🎉 ' + esc(st.feedbackMsg) : '🚨 ' + esc(st.feedbackMsg)}</strong>
                ${st.feedbackDiag ? '<p class="fb-diag">' + esc(st.feedbackDiag) + '</p>' : ''}
                <div class="fb-actions">
                  ${(st.feedbackType === 'mismatch' || st.feedbackType === 'danger_start') ? `
                    <button type="button" class="choice" id="fbEdit">重新修改</button>
                    <button type="button" class="primary" id="fbNext">${isInfinite ? '下一題 →' : (idx + 1 < tasks.length ? '下一題 →' : (mode === 'dungeon' ? '完成挑戰 →' : '完成幫浦大作戰 →'))}</button>
                  ` : `
                    <button type="button" class="primary" id="fbNext">${isInfinite ? '再來一題 →' : (idx + 1 < tasks.length ? '下一題 →' : (mode === 'dungeon' ? '完成挑戰 →' : '完成幫浦大作戰 →'))}</button>
                  `}
                </div>
              </div>
            ` : ''}
          </div>

          <div class="pump-device-col">
            <div class="p360-housing ${st.redFlash ? 'flash-red' : ''}">
              <div class="p360-faceplate">
                <div class="p360-toprow">
                  <span class="p360-drop ${isPumping ? 'on' : st.redFlash ? 'err-led' : ''}"></span>
                  <button type="button" class="p360-audio ${st.audioPaused ? 'paused' : ''}" id="btnAudioPause" aria-label="AUDIO PAUSED">
                    <span class="bell-circle">🔕</span>
                    <small>AUDIO PAUSED</small>
                  </button>
                  <span class="p360-drop ${st.redFlash ? 'err-led' : ''}"></span>
                </div>

                <div class="p360-lcd">
                  ${renderLcdContent()}
                </div>

                <div class="p360-softkeys">
                  <button type="button" class="p360-sk" data-soft="1" aria-label="軟鍵 1">▲</button>
                  <button type="button" class="p360-sk" data-soft="2" aria-label="軟鍵 2">▲</button>
                  <button type="button" class="p360-sk" data-soft="3" aria-label="軟鍵 3">▲</button>
                  <button type="button" class="p360-sk" data-soft="4" aria-label="軟鍵 4">▲</button>
                </div>

                <div class="p360-keypad">
                  <div class="p360-col-left">
                    <button type="button" class="p360-round p360-start" id="btnStart"><span class="ico">◇</span><small>START</small></button>
                    <button type="button" class="p360-round p360-stop" id="btnStop"><span class="ico">▽</span><small>STOP</small></button>
                    <div class="p360-acon"><span class="led"></span><small>AC ON</small></div>
                    <button type="button" class="p360-round p360-power" id="btnPower"><span class="ico">⏻</span><small>ON/OFF</small></button>
                  </div>

                  <div class="p360-col-num">
                    <button type="button" class="p360-nk" data-k="1"><strong>1</strong><small>&nbsp;</small></button>
                    <button type="button" class="p360-nk" data-k="2"><strong>2</strong><small>abc</small></button>
                    <button type="button" class="p360-nk" data-k="3"><strong>3</strong><small>def</small></button>
                    <button type="button" class="p360-nk" data-k="4"><strong>4</strong><small>ghi</small></button>
                    <button type="button" class="p360-nk" data-k="5"><strong>5</strong><small>jkl</small></button>
                    <button type="button" class="p360-nk" data-k="6"><strong>6</strong><small>mno</small></button>
                    <button type="button" class="p360-nk" data-k="7"><strong>7</strong><small>pqrs</small></button>
                    <button type="button" class="p360-nk" data-k="8"><strong>8</strong><small>tuv</small></button>
                    <button type="button" class="p360-nk" data-k="9"><strong>9</strong><small>wxyz</small></button>
                    <button type="button" class="p360-nk p360-clr" data-k="C"><strong>C</strong><small>CLEAR</small></button>
                    <button type="button" class="p360-nk" data-k="0"><strong>0</strong><small>&nbsp;</small></button>
                    <button type="button" class="p360-nk" data-k="."><strong>.</strong><small>&nbsp;</small></button>
                  </div>

                  <div class="p360-col-right">
                    <div class="p360-rocker">
                      <button type="button" class="p360-arrow" id="btnUp" aria-label="上一欄位">⮉</button>
                      <button type="button" class="p360-arrow" id="btnDown" aria-label="下一欄位">⮋</button>
                    </div>
                    <button type="button" class="p360-round p360-lock ${st.locked ? 'is-locked' : ''}" id="btnLock"><span class="ico">🔒</span><small>LOCK KEYPAD</small></button>
                  </div>
                </div>
              </div>

              <div class="p360-manual-strip">
                <span>📖</span> Follow instructions for use. The System Operating Manual contains proper use, warnings, and cautions.
              </div>
            </div>
          </div>
        </div>

        ${st.overLimitPromptOpen ? `
          <div class="pump-overlay" id="overLimitBox">
            <div class="pump-overlay-card over-limit-card">
              <div class="ol-badge">🚨 幫浦發出超限警示（Rate Exceeds Max 999）</div>
              <h3 class="ol-title">您認為幫浦現在的警示意義是什麼？</h3>
              <div class="ol-options">
                ${OVER_LIMIT_OPTIONS.map((o, oi) => `
                  <button type="button" class="ol-opt" data-ol="${oi}">
                    <span class="opt-radio"></span>
                    <span>${esc(o.label)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-soft]').forEach(s => { s.onclick = () => handleSoftkey(Number(s.dataset.soft)); });
    container.querySelectorAll('[data-field]').forEach(b => {
      b.onclick = () => {
        if(st.overLimitPromptOpen || st.task.lockTask) return;
        if(checkLocked('FIELD')) return;
        beep('key'); st.redFlash = false; st.activeField = b.dataset.field;
        logEv('FIELD', '點選欄位 ' + st.activeField); render();
      };
    });
    container.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => handleDigitKey(b.dataset.k); });

    const btnStart = container.querySelector('#btnStart'); if(btnStart) btnStart.onclick = pressStart;
    const btnStop = container.querySelector('#btnStop'); if(btnStop) btnStop.onclick = pressStop;
    const btnLock = container.querySelector('#btnLock'); if(btnLock) btnLock.onclick = pressLockKey;
    const btnUp = container.querySelector('#btnUp'); if(btnUp) btnUp.onclick = () => moveField(-1);
    const btnDown = container.querySelector('#btnDown'); if(btnDown) btnDown.onclick = () => moveField(1);
    const btnAudio = container.querySelector('#btnAudioPause');
    if(btnAudio) btnAudio.onclick = () => { st.audioPaused = !st.audioPaused; st.redFlash = false; beep('key'); logEv('AUDIO_PAUSED', '按下 AUDIO PAUSED'); render(); };
    const btnPower = container.querySelector('#btnPower');
    if(btnPower) btnPower.onclick = () => { beep('key'); };

    const fbEdit = container.querySelector('#fbEdit');
    if(fbEdit) fbEdit.onclick = () => { st.redFlash = false; st.screen = st.task.lockTask ? 'main' : 'program'; logEv('RETRY_EDIT', '重新修改'); render(); };
    const fbNext = container.querySelector('#fbNext');
    if(fbNext) fbNext.onclick = () => finalizeCurrentTask();

    const btnDungeonBack = container.querySelector('#btnDungeonBack');
    if(btnDungeonBack && onExitDungeon) btnDungeonBack.onclick = () => { cleanup(); onExitDungeon(); };

    container.querySelectorAll('[data-ol]').forEach(btn => {
      btn.onclick = () => answerOverLimitPrompt(OVER_LIMIT_OPTIONS[Number(btn.dataset.ol)]);
    });
  }

  initTaskState(tasks[0], true);
  render();
  return { cleanup };
}

/* ============================================================================
 * 1. 正式測驗入口（M02 幫浦大作戰：7 題完整實機）
 * ========================================================================== */
window.startPumpChallenge = function(container, options){
  const rawTasks = (window.APP_CONFIG && window.APP_CONFIG.pumpTasks && window.APP_CONFIG.pumpTasks.length)
    ? window.APP_CONFIG.pumpTasks
    : DEFAULT_PUMP_TASKS;
  const tasks = mergeEhrTasks(rawTasks);
  return mountPumpEngine(container, {
    mode: 'exam',
    tasks,
    missionTitle: options?.missionTitle || '幫浦大作戰',
    startLocked: true,
    onFinishAll: options?.onFinishAll
  });
};

/* ============================================================================
 * 2. 幫浦副本（超級瑪莉香菇屋概念：自由選配練習區，不計分、不寫入表 A）
 * ========================================================================== */
const DUNGEON_RANDOM_POOL = [
  { title:'基礎速率設定', ehrDrug:'Saline Injection 0.9% 500mL/bag', ehrDose:'500 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump 125 mL/hr', targetRate:125, targetVtbi:500, targetDuration:'04:00', maxRate:999, tolerance:0.5 },
  { title:'低速率防 10 倍誤設', ehrDrug:'D5W Injection 500mL/bag', ehrDose:'500 mL', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump 50 mL/hr', targetRate:50, targetVtbi:500, targetDuration:'10:00', maxRate:999, tolerance:0.5 },
  { title:'90 分鐘拆解換算', ehrDrug:'Saline Injection 0.9% 300mL/bag', ehrDose:'300 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 90 mins', targetRate:200, targetVtbi:300, targetDuration:'01:30', maxRate:999, tolerance:0.5 },
  { title:'75 分鐘拆解換算', ehrDrug:'Lactated Ringer 500mL/bag', ehrDose:'500 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 75 mins', targetRate:400, targetVtbi:500, targetDuration:'01:15', maxRate:999, tolerance:0.5 },
  { title:'45 分鐘短時輸注', ehrDrug:'Saline Injection 0.9% 150mL/bag', ehrDose:'150 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 45 mins', targetRate:200, targetVtbi:150, targetDuration:'00:45', maxRate:999, tolerance:0.5 },
  { title:'小數速率核對', ehrDrug:'Smoflipid 20% 250mL/bag', ehrDose:'250 mL', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump run 1 hr 30 min', targetRate:166.7, targetVtbi:250, targetDuration:'01:30', maxRate:999, tolerance:0.5 },
  { title:'總量與時間推算速率', ehrDrug:'Half Saline 0.45% 400mL/bag', ehrDose:'400 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 2 hr', targetRate:200, targetVtbi:400, targetDuration:'02:00', maxRate:999, tolerance:0.5 },
  { title:'超限警示把關', ehrDrug:'Saline Injection 0.9% 500mL/bag', ehrDose:'500 mL', ehrFreq:'STAT', ehrRoute:'IVD', ehrInstr:'with pump run 30 mins', targetRate:1000, targetVtbi:500, targetDuration:'00:30', maxRate:999, overLimitHold:true, tolerance:0 },
  { title:'滴注中鍵盤上鎖', ehrDrug:'Saline Injection 0.9% 500mL/bag', ehrDose:'500 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'已核對啟動（100 mL/hr），請完成幫浦鍵盤上鎖', targetRate:100, targetVtbi:500, targetDuration:'05:00', maxRate:999, lockTask:true, tolerance:0.5 }
];

const DUNGEON_BOSS_TASKS = [
  { id:'B01', order:1, title:'魔王 1｜90 分鐘拆解陷阱', ehrDrug:'Saline Injection 0.9% 300mL/bag', ehrDose:'300 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 90 mins', orderText:'Saline 300 mL, run 90 mins', targetRate:200, targetVtbi:300, targetDuration:'01:30', maxRate:999, tolerance:0.5 },
  { id:'B02', order:2, title:'魔王 2｜小數進位與 10 倍檢核', ehrDrug:'Smoflipid 20% 250mL/bag', ehrDose:'250 mL', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump run 1 hr 30 min', orderText:'Smoflipid 250 mL, run 1 hr 30 min', targetRate:166.7, targetVtbi:250, targetDuration:'01:30', maxRate:999, tolerance:0.5 },
  { id:'B03', order:3, title:'魔王 3｜STAT 超限 1000 臨場判斷', ehrDrug:'Saline Injection 0.9% 500mL/bag', ehrDose:'500 mL', ehrFreq:'STAT', ehrRoute:'IVD', ehrInstr:'with pump run 30 mins', orderText:'Saline 500 mL, STAT, run 30 mins', targetRate:1000, targetVtbi:500, targetDuration:'00:30', maxRate:999, overLimitHold:true, tolerance:0 }
];

window.startPumpDungeon = function(container, options){
  const onExit = options?.onExit || (()=>{});
  let activeSubCleanup = null;

  function pickRandomTask(seq){
    const raw = DUNGEON_RANDOM_POOL[Math.floor(Math.random() * DUNGEON_RANDOM_POOL.length)];
    return { ...raw, id: 'R' + String(seq + 1).padStart(2, '0'), order: seq + 1, orderText: raw.ehrDrug + ' ' + raw.ehrInstr };
  }

  function showFocusPicker(){
    if(activeSubCleanup){ activeSubCleanup(); activeSubCleanup = null; }
    container.innerHTML = `
      <div class="dungeon-lobby">
        <div class="dungeon-head">
          <span class="dungeon-pill">🎯 自選弱點專攻｜想練哪一項直接點</span>
          <h2>選擇要練習的主題</h2>
        </div>
        <div class="dungeon-cards">
          <button type="button" class="dungeon-card" data-focus="lock">
            <span class="dg-ico">🔐</span>
            <div class="dg-txt"><strong>解鎖與上鎖（.963）</strong><small>練習開機解鎖與滴注啟動後完成鍵盤上鎖</small></div>
            <span class="dg-arrow">▶</span>
          </button>
          <button type="button" class="dungeon-card" data-focus="time">
            <span class="dg-ico">⏱️</span>
            <div class="dg-txt"><strong>分鐘拆分與三選二換算</strong><small>專練 45 分、75 分、90 分拆解成時：分</small></div>
            <span class="dg-arrow">▶</span>
          </button>
          <button type="button" class="dungeon-card" data-focus="over">
            <span class="dg-ico">🚨</span>
            <div class="dg-txt"><strong>超限 > 999 警示判斷</strong><small>練習辨識超出幫浦最高速率之安全處置</small></div>
            <span class="dg-arrow">▶</span>
          </button>
          <button type="button" class="dungeon-card" data-focus="basic">
            <span class="dg-ico">💧</span>
            <div class="dg-txt"><strong>基礎速率與總量設定</strong><small>熟悉 Rate 與 VTBI 欄位輸入與防 10 倍誤設</small></div>
            <span class="dg-arrow">▶</span>
          </button>
        </div>
        <div style="margin-top:14px">
          <button type="button" class="dg-back-link" id="dgBackLobby">← 返回副本大廳</button>
        </div>
      </div>
    `;
    container.querySelector('#dgBackLobby').onclick = showLobby;
    container.querySelectorAll('[data-focus]').forEach(btn => {
      btn.onclick = () => {
        const type = btn.dataset.focus;
        let pool = [];
        let label = '自選弱點專攻';
        if(type === 'lock'){
          label = '專攻｜解鎖與上鎖';
          pool = [
            { ...DEFAULT_PUMP_TASKS[0], id:'FL1', order:1, title:'先解鎖再啟動（.963）' },
            { ...DEFAULT_PUMP_TASKS[6], id:'FL2', order:2, title:'啟動後完成上鎖（.963）' }
          ];
        } else if(type === 'time'){
          label = '專攻｜分鐘拆分換算';
          pool = [
            { ...DUNGEON_RANDOM_POOL[2], id:'FT1', order:1 },
            { ...DUNGEON_RANDOM_POOL[3], id:'FT2', order:2 },
            { ...DUNGEON_RANDOM_POOL[4], id:'FT3', order:3 }
          ];
        } else if(type === 'over'){
          label = '專攻｜超限警示辨識';
          pool = [{ ...DEFAULT_PUMP_TASKS[5], id:'FO1', order:1 }];
        } else {
          label = '專攻｜基礎速率與總量';
          pool = [
            { ...DEFAULT_PUMP_TASKS[0], id:'FB1', order:1 },
            { ...DEFAULT_PUMP_TASKS[1], id:'FB2', order:2 }
          ];
        }
        const ctrl = mountPumpEngine(container, {
          mode: 'dungeon',
          dungeonLabel: label,
          tasks: pool,
          startLocked: type === 'lock',
          onExitDungeon: showFocusPicker,
          onFinishAll: payload => {
            activeSubCleanup = null;
            container.innerHTML = `
              <div class="dungeon-lobby">
                <span class="dungeon-pill">🎯 專攻練習完成（不計入正式紀錄）</span>
                <h2>本次完成 ${payload.matchedCount} / ${payload.totalTasks} 題 ⭐</h2>
                <div class="actions" style="margin-top:14px">
                  <button type="button" class="choice" id="dgAgain">回副本大廳</button>
                  <button type="button" class="primary" id="dgDoneMap">回到病房地圖</button>
                </div>
              </div>
            `;
            container.querySelector('#dgAgain').onclick = showLobby;
            container.querySelector('#dgDoneMap').onclick = onExit;
          }
        });
        activeSubCleanup = ctrl.cleanup;
      };
    });
  }

  function showLobby(){
    if(activeSubCleanup){ activeSubCleanup(); activeSubCleanup = null; }
    container.innerHTML = `
      <div class="dungeon-lobby">
        <div class="dungeon-head">
          <span class="dungeon-pill">🍄 自由選配小遊戲｜不計分、不寫入正式紅旗</span>
          <h2>幫浦副本 · 請選擇玩法</h2>
        </div>
        <div class="dungeon-cards">
          <button type="button" class="dungeon-card" id="dgRandom">
            <span class="dg-ico">🔥</span>
            <div class="dg-txt">
              <strong>無限隨機刷題（連勝挑戰）</strong>
              <small>隨機出題、答對累積連勝火焰，想練幾題就刷幾題</small>
            </div>
            <span class="dg-arrow">▶</span>
          </button>
          <button type="button" class="dungeon-card" id="dgBoss">
            <span class="dg-ico">👾</span>
            <div class="dg-txt">
              <strong>臨床陷阱魔王關（3 關精選）</strong>
              <small>專攻 90 分鐘拆解、小數進位、超限 1000 臨場判斷</small>
            </div>
            <span class="dg-arrow">▶</span>
          </button>
          <button type="button" class="dungeon-card" id="dgFocusMenu">
            <span class="dg-ico">🎯</span>
            <div class="dg-txt">
              <strong>自選弱點專攻</strong>
              <small>自由挑選「解鎖上鎖／分鐘換算／超限警示／基礎設定」單項練習</small>
            </div>
            <span class="dg-arrow">▶</span>
          </button>
        </div>
        <div style="margin-top:14px">
          <button type="button" class="dg-back-link" id="dgBackMap">← 回到病房地圖</button>
        </div>
      </div>
    `;

    container.querySelector('#dgBackMap').onclick = onExit;
    container.querySelector('#dgFocusMenu').onclick = showFocusPicker;

    container.querySelector('#dgRandom').onclick = () => {
      const ctrl = mountPumpEngine(container, {
        mode: 'dungeon',
        dungeonLabel: '無限隨機刷題',
        tasks: [pickRandomTask(0)],
        infinite: true,
        nextTaskFactory: pickRandomTask,
        startLocked: false,
        onExitDungeon: showLobby
      });
      activeSubCleanup = ctrl.cleanup;
    };

    container.querySelector('#dgBoss').onclick = () => {
      const ctrl = mountPumpEngine(container, {
        mode: 'dungeon',
        dungeonLabel: '臨床陷阱魔王關',
        tasks: DUNGEON_BOSS_TASKS,
        startLocked: true,
        onExitDungeon: showLobby,
        onFinishAll: payload => {
          activeSubCleanup = null;
          container.innerHTML = `
            <div class="dungeon-lobby">
              <span class="dungeon-pill">👾 魔王關挑戰完成（不計入正式紀錄）</span>
              <h2>本次獲得 ⭐ ${payload.starsEarned} / ${payload.totalTasks} 顆星！</h2>
              <p style="font-size:15px;color:#334155;margin:10px 0 18px">${esc(payload.errorSummary)}</p>
              <div class="actions">
                <button type="button" class="choice" id="dgAgain">回副本大廳再練</button>
                <button type="button" class="primary" id="dgDoneMap">回到病房地圖</button>
              </div>
            </div>
          `;
          container.querySelector('#dgAgain').onclick = showLobby;
          container.querySelector('#dgDoneMap').onclick = onExit;
        }
      });
      activeSubCleanup = ctrl.cleanup;
    };
  }

  showLobby();
  return { cleanup: () => { if(activeSubCleanup){ activeSubCleanup(); activeSubCleanup = null; } } };
};
})();
