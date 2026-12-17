/**
 * NurseStart Lab｜M02 幫浦大作戰 — 1:1 院內 Plum 360 實機還原 ＋ 院內電腦「藥囑」畫面
 * - 以去識別化院內電腦「藥囑」表格（藍灰表頭＋橄欖綠選取列）呈現 7 題醫囑，取代繁複文字說明
 * - 啟動成功：灑花慶祝 ＋ 獲得 ⭐ 1 顆星 ＋ 閃綠燈 ＋ 擬真幫浦滴注機械運作聲 ＋ Vol Inf 即時跳動
 * - 設定錯誤／超限警示：明顯警示音 ＋ 機身閃紅燈加深印象（保留原輸入、不強制答對）
 * - 完整兩層式操作紀錄（教師快覽＋詳細時間軸），支援 CALL HELP 與表 B 複習影片串接
 */
(function(){
'use strict';

const PASSCODE = '.963';

// 7 題去識別化院內電腦藥囑設定（對照表 B 幫浦題庫 P01–P07）
const DEFAULT_PUMP_TASKS = [
  { id:'P01', missionCode:'M02', order:1, title:'基礎速率與總量',
    ehrDrug:'Saline Injection 0.9% 500mL/bag', ehrDose:'500 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump 250 mL/hr',
    orderText:'Saline 0.9% 500 mL, IVD, with pump 250 mL/hr',
    targetRate:250, targetVtbi:500, targetDuration:'02:00', maxRate:999, overLimitHold:false, tolerance:0.5,
    teachingPoint:'解鎖（LOCK → .963 → Enter）、選取 A 通道、三選二設定與 Confirm Program 按 Yes',
    helpTip:'① 按右下黑色 LOCK KEYPAD → 輸入「. 9 6 3」→ 按「Enter」（第 3 顆 ▲）。② 按「A」（第 2 顆 ▲）。③ Rate 輸入 250、VTBI 輸入 500。④ 按綠色 START → 按「Yes」（第 1 顆 ▲）。' },
  { id:'P02', missionCode:'M02', order:2, title:'低速率與時間核對',
    ehrDrug:'D5W Injection 500mL/bag', ehrDose:'500 mL', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump 40 mL/hr',
    orderText:'D5W 500 mL, IVD, with pump 40 mL/hr',
    targetRate:40, targetVtbi:500, targetDuration:'12:30', maxRate:999, overLimitHold:false, tolerance:0.5,
    teachingPoint:'觀察自動換算時間（12 小時 30 分）之合理性',
    helpTip:'按 A → Rate 輸入 40、VTBI 輸入 500，核對 Duration 顯示 12:30 → 按 START → Yes。' },
  { id:'P03', missionCode:'M02', order:3, title:'總量與時間推算速率',
    ehrDrug:'Half Saline 0.45% 300mL/bag', ehrDose:'300 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 2 hr',
    orderText:'Half Saline 0.45% 300 mL, IVD, with pump run 2 hr',
    targetRate:150, targetVtbi:300, targetDuration:'02:00', maxRate:999, overLimitHold:false, tolerance:0.5,
    teachingPoint:'三選二：輸入 VTBI（300）與 Duration（02:00），自動算出 Rate（150 mL/hr）',
    helpTip:'用右方 ⮋ 移至 VTBI 輸入 300，再移至 Duration 輸入 02:00，幫浦自動算出 Rate 150。' },
  { id:'P04', missionCode:'M02', order:4, title:'分鐘換算與總量確認',
    ehrDrug:'Saline Injection 0.9% 250mL/bag', ehrDose:'—', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump 100 mL/hr, run 90 mins',
    orderText:'Saline 0.9%, IVD, with pump 100 mL/hr, run 90 mins',
    targetRate:100, targetVtbi:150, targetDuration:'01:30', maxRate:999, overLimitHold:false, tolerance:0.5,
    teachingPoint:'90 分鐘換算為 01:30，核對自動算出 VTBI 150 mL',
    helpTip:'90 分鐘 = 01 小時 30 分。輸入 Rate 100 與 Duration 01:30，核對 VTBI 為 150 mL。' },
  { id:'P05', missionCode:'M02', order:5, title:'非整點時間設定',
    ehrDrug:'Lactated Ringer 500mL/bag', ehrDose:'500 mL', ehrFreq:'ST', ehrRoute:'IVD', ehrInstr:'with pump run 75 mins',
    orderText:'Lactated Ringer 500 mL, IVD, with pump run 75 mins',
    targetRate:400, targetVtbi:500, targetDuration:'01:15', maxRate:999, overLimitHold:false, tolerance:0.5,
    teachingPoint:'75 分鐘換算為 01:15，核對自動算出速率 400 mL/hr',
    helpTip:'75 分鐘 = 01:15。輸入 VTBI 500 與 Duration 01:15，核對 Rate 為 400 mL/hr。' },
  { id:'P06', missionCode:'M02', order:6, title:'小數速率與進位核對',
    ehrDrug:'Smoflipid 20% 250mL/bag', ehrDose:'250 mL', ehrFreq:'QD', ehrRoute:'IVD', ehrInstr:'with pump run 1 hr 30 min',
    orderText:'Smoflipid 20% 250 mL, IVD, with pump run 1 hr 30 min',
    targetRate:166.7, targetVtbi:250, targetDuration:'01:30', maxRate:999, overLimitHold:false, tolerance:0.5,
    teachingPoint:'辨識非整除小數速率（約 166.7 mL/hr）與進位顯示',
    helpTip:'輸入 VTBI 250 與 Duration 01:30，核對自動算出 Rate 約 166.7 mL/hr。' },
  { id:'P07', missionCode:'M02', order:7, title:'辨識機器上限與求助',
    ehrDrug:'Saline Injection 0.9% 500mL/bag', ehrDose:'500 mL', ehrFreq:'STAT', ehrRoute:'IVD', ehrInstr:'with pump run 30 mins',
    orderText:'Saline 0.9% 500 mL, STAT, IVD, with pump run 30 mins',
    targetRate:1000, targetVtbi:500, targetDuration:'00:30', maxRate:999, overLimitHold:true, tolerance:0,
    teachingPoint:'需求 1000 mL/hr 超過上限 999 mL/hr；應停手不啟動並求助確認，嚴禁私自改 999',
    helpTip:'500 mL / 30 分鐘需要 1000 mL/hr，超過 Plum 360 上限 999！請點「異常／超限：停手並求助」。' }
];

const EHR_BG_ROWS = [
  { drug:'Esomeprazole 40mg/tab (Nexium)', dose:'1', freq:'QD', route:'PO', instr:'AC' },
  { drug:'Acetaminophen 500mg/tab', dose:'1', freq:'PRN Q6H', route:'PO', instr:'for pain / fever' }
];

const PLANNED_VIDEOS = [
  { id:'V01', title:'基本操作與解鎖（.963）', tasks:['P01','P02','P03','P04','P05','P06','P07'] },
  { id:'V02', title:'速率與總量設定', tasks:['P01','P02'] },
  { id:'V03', title:'總量、時間與速率換算', tasks:['P03','P04','P05','P06'] },
  { id:'V04', title:'提示訊息與 CALL HELP', tasks:['P07'] }
];

const FIELDS_ORDER = ['rate', 'vtbi', 'durH', 'durM'];

/* ============================================================================
 * 音效引擎（按鍵音、成功慶祝和弦、高辨識度臨床警示聲、擬真 Plum 360 滴注機械運轉聲）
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
      // 高辨識度三連音臨床警示聲（仿 Plum 360 警示音頻）
      [0, 0.16, 0.32].forEach((offset, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'square';
        o.frequency.setValueAtTime(i % 2 === 0 ? 1960 : 1480, now + offset);
        g.gain.setValueAtTime(0.09, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        o.start(now + offset); o.stop(now + offset + 0.135);
      });
    } else if(type === 'success'){
      // 啟動成功＋獲星慶祝三音階和弦
      [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + i * 0.075);
        g.gain.setValueAtTime(0.09, now + i * 0.075);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.28);
        o.start(now + i * 0.075); o.stop(now + i * 0.075 + 0.3);
      });
    }
  }catch{}
}

// 擬真 Plum 360 輸液幫浦滴注中機械運作聲（卡匣柱塞推壓低頻馬達嗡鳴＋閥門輕喀聲）
function playOnePumpStroke(){
  try{
    const ctx = getAudio();
    const now = ctx.currentTime;
    // 1. 低頻步進馬達推進嗡鳴（約 0.28 秒）
    const motor = ctx.createOscillator();
    const motorGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(118, now);
    motor.frequency.linearRampToValueAtTime(146, now + 0.24);
    motorGain.gain.setValueAtTime(0.001, now);
    motorGain.gain.linearRampToValueAtTime(0.035, now + 0.04);
    motorGain.gain.linearRampToValueAtTime(0.03, now + 0.22);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    motor.connect(filter); filter.connect(motorGain); motorGain.connect(ctx.destination);
    motor.start(now); motor.stop(now + 0.31);

    // 2. 卡匣閥門輕微切換喀噠聲
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(520, now + 0.27);
    click.frequency.exponentialRampToValueAtTime(180, now + 0.30);
    clickGain.gain.setValueAtTime(0.04, now + 0.27);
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

// 成功灑花慶祝特效（無阻擋，1.4 秒自動消失）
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

// 合併表 B 題庫與預設 EHR 欄位（確保從表 B 動態載入時也擁有完整的電腦藥囑呈現）
function mergeEhrTasks(rawTasks){
  return rawTasks.map((t, i) => {
    const def = DEFAULT_PUMP_TASKS.find(d => d.id === t.id) || DEFAULT_PUMP_TASKS[i] || {};
    return {
      ...def,
      ...t,
      ehrDrug: t.ehrDrug || def.ehrDrug || ('IV Infusion ' + (t.targetVtbi || '') + 'mL/bag'),
      ehrDose: t.ehrDose || def.ehrDose || (t.targetVtbi ? (t.targetVtbi + ' mL') : '—'),
      ehrFreq: t.ehrFreq || def.ehrFreq || (t.overLimitHold ? 'STAT' : 'ST'),
      ehrRoute: t.ehrRoute || def.ehrRoute || 'IVD',
      ehrInstr: t.ehrInstr || def.ehrInstr || t.orderText || ''
    };
  });
}

window.startPumpChallenge = function(container, options){
  const rawTasks = (window.APP_CONFIG && window.APP_CONFIG.pumpTasks && window.APP_CONFIG.pumpTasks.length)
    ? window.APP_CONFIG.pumpTasks
    : DEFAULT_PUMP_TASKS;
  const tasks = mergeEhrTasks(rawTasks);
  const videos = (window.APP_CONFIG && window.APP_CONFIG.pumpVideos) ? window.APP_CONFIG.pumpVideos : [];
  const missionTitle = options?.missionTitle || '幫浦大作戰';
  const onFinishAll = options?.onFinishAll || (()=>{});

  let idx = 0;
  let starsEarned = 0;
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
  function initTaskState(i){
    stopLivePumping();
    const t = tasks[i];
    taskStartMs = Date.now(); awayMsCurrent = 0; awayStart = null;
    st = {
      task: t,
      locked: i === 0,
      unlockAttempts: 0,
      passcodeMode: '',
      passcodeBuf: '',
      prevScreen: 'main',
      audioPaused: false,
      screen: 'main',
      activeField: 'rate',
      rate: '',
      vtbi: '',
      durH: '',
      durM: '',
      volInf: 0,
      manualFields: new Set(),
      autoField: '',
      readyForConfirm: false,
      machineAlert: '',
      redFlash: false,
      starJustWon: false,
      feedbackType: '',
      feedbackMsg: '',
      firstSubmission: null,
      finalSubmission: null,
      submissions: [],
      callHelpEvents: [],
      videoOpens: [],
      logs: [],
      helperOpen: '',
      helperDetail: ''
    };
    logEv('TASK_START', '開始題目 ' + t.id + '：' + t.title + (st.locked ? '（初始 Keypad Locked）' : ''));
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
      triggerRedAlarm('Rate Exceeds Max (' + maxR + ' mL/hr)');
      logEv('MACHINE_ALERT', st.machineAlert);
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
      if(rounded > maxR){
        triggerRedAlarm('Rate Exceeds Max (' + rounded + ' > ' + maxR + ' mL/hr)');
        logEv('MACHINE_ALERT', st.machineAlert);
      } else {
        st.readyForConfirm = true;
        logEv('AUTO_CALC', 'Rate 自動算出 = ' + rounded + ' mL/hr');
      }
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
    if(st.screen === 'passcode') return;
    if(checkLocked(delta < 0 ? 'UP' : 'DOWN')) return;
    if(st.screen !== 'program') return;
    beep('key'); st.redFlash = false;
    const curIdx = FIELDS_ORDER.indexOf(st.activeField);
    st.activeField = FIELDS_ORDER[(curIdx + delta + FIELDS_ORDER.length) % FIELDS_ORDER.length];
    logEv('FIELD', '方向鍵切換至 ' + st.activeField);
    render();
  }

  function openPasscodeScreen(mode){
    beep('key'); st.redFlash = false;
    st.prevScreen = st.screen === 'passcode' ? st.prevScreen : st.screen;
    st.screen = 'passcode';
    st.passcodeMode = mode;
    st.passcodeBuf = '';
    st.machineAlert = '';
    logEv('PASSCODE_OPEN', mode === 'unlock' ? '開啟解鎖密碼畫面' : '開啟上鎖密碼畫面');
    render();
  }

  function submitPasscode(){
    if(st.passcodeBuf === PASSCODE){
      beep('key');
      st.locked = (st.passcodeMode === 'lock');
      st.screen = st.prevScreen || 'main';
      st.passcodeBuf = '';
      st.redFlash = false;
      st.machineAlert = st.locked ? 'Lock ON. Enter Code to disable' : '';
      logEv(st.locked ? 'LOCK_OK' : 'UNLOCK_OK', st.locked ? '輸入 .963 上鎖成功' : '輸入 .963 解鎖成功');
    } else {
      st.unlockAttempts++;
      triggerRedAlarm('Invalid Passcode');
      logEv('PASSCODE_FAIL', '密碼輸入錯誤：' + st.passcodeBuf);
      st.passcodeBuf = '';
    }
    render();
  }

  function handleSoftkey(slot){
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

    if(st.screen === 'main' || (st.screen === 'feedback' && st.feedbackType === 'ok')){
      if(slot === 2){
        stopLivePumping();
        st.screen = 'program'; st.machineAlert = '';
        logEv('SELECT_LINE', '按下軟鍵 A 進入 Program');
      } else if(slot === 3){
        triggerRedAlarm('Line B 未接管路，請選 A');
        logEv('MACHINE_ALERT', '點選 Line B');
      } else if(slot === 4){
        st.machineAlert = 'CCA: General Ward · Max 999 mL/hr';
        logEv('SETTINGS_VIEW', '檢視 Settings/Vols/CCA');
      } else if(slot === 1){
        st.machineAlert = st.screen === 'feedback' ? 'Standby' : 'Back Prime';
      }
      render();
      return;
    }

    if(st.screen === 'program'){
      if(slot === 4){ st.screen = 'main'; st.machineAlert = ''; logEv('RETURN_AB', '返回主畫面'); }
      else if(slot === 1){ st.machineAlert = 'Delay（本題不需使用）'; }
      else if(slot === 3){ st.machineAlert = 'No Drug Selected'; }
      render();
      return;
    }

    if(st.screen === 'confirm'){
      if(slot === 1){ confirmStart(); return; }
      if(slot === 4){ st.screen = 'program'; st.machineAlert = ''; logEv('CONFIRM_NO', '按 No 返回修改'); render(); return; }
    }
  }

  function handleDigitKey(k){
    if(st.screen === 'passcode'){
      beep('key'); st.redFlash = false;
      if(k === 'C'){ st.passcodeBuf = ''; st.machineAlert = ''; render(); return; }
      if(st.passcodeBuf.length < 6){ st.passcodeBuf += k; logEv('PASSCODE_KEY', '密碼輸入長度 ' + st.passcodeBuf.length); }
      render(); return;
    }
    if(st.screen === 'feedback') return;
    if(checkLocked('KEY_' + k)) return;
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

    if(f === 'durM' && parseInt(base,10) > 59){
      triggerRedAlarm('Invalid Minutes (00–59)');
      logEv('MACHINE_ALERT', '無效分鐘：' + base);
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
    if(st.screen === 'passcode') return;
    if(checkLocked('START')) return;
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
      render(); return;
    }
    beep('key'); st.redFlash = false;
    st.screen = 'confirm'; st.machineAlert = '';
    logEv('START_TO_CONFIRM', '進入 Confirm Program：Rate=' + snap.rate + ', VTBI=' + snap.vtbi + ', Dur=' + snap.duration);
    render();
  }

  function pressStop(){
    stopLivePumping();
    if(st.locked){
      triggerRedAlarm('Keypad locked. Enter code to disable.');
      logEv('STOP_WHILE_LOCKED', '鎖定狀態按下 STOP');
      render(); return;
    }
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
    if(st.screen === 'passcode') return;
    stopLivePumping();
    openPasscodeScreen(st.locked ? 'unlock' : 'lock');
  }

  function startSuccessEffects(withMotor){
    if(!st.starJustWon){
      st.starJustWon = true;
      starsEarned++;
    }
    beep('success');
    if(withMotor){
      st.volInf = 0.1;
      setTimeout(() => {
        if(st.screen === 'feedback' && st.feedbackType === 'ok'){
          startPumpMotorSound();
          volInfTimer = setInterval(() => {
            if(st.screen !== 'feedback' || st.feedbackType !== 'ok'){ stopLivePumping(); return; }
            st.volInf = Math.round((st.volInf + 0.1) * 10) / 10;
            const vEl = container.querySelector('#liveVolInf');
            if(vEl) vEl.textContent = st.volInf.toFixed(1);
          }, 1150);
        }
      }, 420);
    }
  }

  function confirmStart(){
    const snap = snapshotValues();
    const t = st.task;
    const tol = Number(t.tolerance || 0.5);
    const targetDurMin = parseDurationMin(t.targetDuration);

    let matched = false, dangerFlag = '';
    if(t.overLimitHold){
      matched = false;
      dangerFlag = '紅旗｜危險啟動（超限未求助，擅自改設 Rate=' + snap.rate + ' 啟動）';
    } else {
      const rOk = Math.abs(snap.rate - t.targetRate) <= Math.max(tol, t.targetRate * 0.01);
      const vOk = Math.abs(snap.vtbi - t.targetVtbi) <= Math.max(tol, t.targetVtbi * 0.01);
      const dOk = !Number.isNaN(targetDurMin) && snap.durationMin !== null && Math.abs(snap.durationMin - targetDurMin) <= 2;
      matched = rOk && vOk && dOk;
      if(!matched && t.targetRate > 0){
        const ratio = snap.rate / t.targetRate;
        if(ratio >= 5 || ratio <= 0.2){
          dangerFlag = '紅旗｜危險啟動（重大倍數速率錯誤：設為 ' + snap.rate + '，醫囑目標 ' + t.targetRate + '）';
        }
      }
    }

    const sub = { at: nowIso(), action: 'START_CONFIRM', ...snap, matched, dangerFlag };
    if(!st.firstSubmission) st.firstSubmission = sub;
    st.finalSubmission = sub;
    st.submissions.push(sub);
    logEv('SUBMIT_YES', 'Confirm Program 按 Yes｜Rate=' + snap.rate + ' VTBI=' + snap.vtbi + ' Dur=' + snap.duration + '｜' + (matched ? '符合' : (dangerFlag || '與醫囑有差異')));

    st.screen = 'feedback';
    if(matched){
      st.redFlash = false;
      st.feedbackType = 'ok';
      st.feedbackMsg = '啟動成功（A PUMPING）！獲得 ⭐ 1 顆星';
      startSuccessEffects(true);
      render();
      launchConfetti(container.querySelector('.pump-shell') || container);
    } else if(t.overLimitHold){
      st.feedbackType = 'danger_start';
      st.feedbackMsg = '速率超出幫浦上限，不宜自行改值啟動（已記錄錯誤）';
      triggerRedAlarm('OVER LIMIT WARNING');
      render();
    } else {
      st.feedbackType = 'mismatch';
      st.feedbackMsg = '設定與醫囑不符（已記錄錯誤，數值已保留）';
      triggerRedAlarm('PROGRAM MISMATCH');
      render();
    }
  }

  function handleOverLimitHold(){
    stopLivePumping();
    const snap = snapshotValues();
    const t = st.task;
    const isOverLimitTask = !!t.overLimitHold;
    const sub = { at: nowIso(), action: 'HOLD_AND_CALL_HELP', ...snap, matched: isOverLimitTask, dangerFlag: '' };
    if(!st.firstSubmission) st.firstSubmission = sub;
    st.finalSubmission = sub;
    st.submissions.push(sub);
    st.callHelpEvents.push({ at: nowIso(), category: '辨識異常／超限停手求助', detail: '於 ' + t.id + ' 選擇停手不啟動並求助確認' });
    logEv('HOLD_ESCALATE', '選擇「停手不啟動並求助確認」｜符合安全把關=' + isOverLimitTask);

    st.screen = 'feedback';
    if(isOverLimitTask){
      st.redFlash = false;
      st.feedbackType = 'hold_ok';
      st.feedbackMsg = '安全把關成功！獲得 ⭐ 1 顆星';
      startSuccessEffects(false);
      render();
      launchConfetti(container.querySelector('.pump-shell') || container);
    } else {
      st.feedbackType = 'mismatch';
      st.feedbackMsg = '本題仍在幫浦可設定範圍內（已記錄）';
      triggerRedAlarm('CHECK ORDER');
      render();
    }
  }

  function finalizeCurrentTask(skipped){
    stopLivePumping();
    const elapsedSec = Math.max(1, Math.round((Date.now() - taskStartMs - awayMsCurrent) / 1000));
    const awaySec = Math.round(awayMsCurrent / 1000);
    const t = st.task;
    const first = st.firstSubmission, fin = st.finalSubmission;

    let statusLabel = '未達標（已記錄）';
    if(fin && fin.matched){
      if(t.overLimitHold && fin.action === 'HOLD_AND_CALL_HELP') statusLabel = '安全把關（停手求助）';
      else if(st.callHelpEvents.length > 0 || st.videoOpens.length > 0) statusLabel = '求助／參考後完成';
      else if(st.submissions.length > 1) statusLabel = '自行修正完成';
      else statusLabel = '一次自主完成';
    } else if(skipped && !fin){
      statusLabel = '跳過未提交（已記錄）';
      logEv('SKIP_TASK', '未提交直接進入下一題');
    }

    results.push({
      id: t.id, order: t.order, title: t.title, orderText: t.orderText,
      targetText: t.overLimitHold
        ? '需求 1000 mL/hr（超過上限 999）→ 應停手不啟動並求助'
        : ('Rate ' + t.targetRate + ' mL/hr · VTBI ' + t.targetVtbi + ' mL · 時間 ' + t.targetDuration),
      overLimitHold: !!t.overLimitHold, teachingPoint: t.teachingPoint,
      firstSubmission: first, finalSubmission: fin,
      firstMatched: !!(first && first.matched), finalMatched: !!(fin && fin.matched),
      statusLabel,
      attemptsCount: st.submissions.length, unlockAttempts: st.unlockAttempts,
      callHelpCount: st.callHelpEvents.length, callHelpEvents: st.callHelpEvents.slice(),
      videoOpenCount: st.videoOpens.length, videoOpens: st.videoOpens.slice(),
      dangerFlags: st.submissions.map(s => s.dangerFlag).filter(Boolean),
      activeSec: elapsedSec, awaySec, logs: st.logs.slice()
    });

    if(idx + 1 < tasks.length){
      idx++; initTaskState(idx); render();
    } else {
      cleanup();
      onFinishAll(buildSummaryPayload());
    }
  }

  function buildSummaryPayload(){
    const dangerList = [];
    let mismatchCount = 0, totalHelp = 0, totalVideo = 0, positiveSafety = false;
    results.forEach(r => {
      if(r.dangerFlags.length) dangerList.push(...r.dangerFlags.map(d => r.id + '：' + d));
      if(!r.finalMatched) mismatchCount++;
      totalHelp += r.callHelpCount; totalVideo += r.videoOpenCount;
      if((r.overLimitHold && r.finalMatched) || (r.callHelpCount > 0 && r.finalMatched)) positiveSafety = true;
    });

    let redFlagLevel = '正常';
    const reasons = [];
    if(dangerList.length > 0){ redFlagLevel = '紅旗｜危險啟動'; reasons.push(...dangerList); }
    else if(mismatchCount >= 2 && totalHelp === 0 && totalVideo === 0){ redFlagLevel = '關注｜卡關不求助'; reasons.push('有 ' + mismatchCount + ' 題未達標且全程未使用 CALL HELP 或影片'); }
    else if(mismatchCount > 0){ redFlagLevel = '關注｜部分未達標'; reasons.push('共 ' + mismatchCount + ' 題設定與醫囑有差異（已記錄歷程）'); }
    else if(positiveSafety){ redFlagLevel = '正向｜安全把關'; reasons.push('正確辨識幫浦上限或主動求助完成核對'); }

    const matchedCount = results.filter(r => r.finalMatched).length;
    return {
      tasks: results, matchedCount, totalTasks: results.length, totalHelp, totalVideo, starsEarned,
      redFlagLevel,
      errorSummary: reasons.join('；') || '7 題皆依醫囑完成',
      summaryLine: '7題完成 ' + matchedCount + '/' + results.length + '（獲得 ⭐ ' + starsEarned + ' 顆星，CALL HELP ' + totalHelp + '次）'
    };
  }

  /* ==========================================================================
   * 院內電腦「藥囑」擬真畫面（去識別化教學資料，1:1 還原藍灰表頭＋橄欖綠選取列）
   * ======================================================================== */
  function renderEhrOrderScreen(t){
    return `
      <div class="ehr-win">
        <div class="ehr-tabs">
          <span class="etab">住院交班</span>
          <span class="etab active">藥囑</span>
          <span class="ehr-pt">教學個案 ｜ 床位：教學-0${idx + 1} ｜ 病歷號：SIM-${String(idx + 1).padStart(3,'0')}</span>
        </div>
        <div class="ehr-tbl-wrap">
          <table class="ehr-tbl">
            <thead>
              <tr><th>現狀藥囑</th><th>劑量</th><th>頻次</th><th>途徑</th><th>用藥指示</th></tr>
            </thead>
            <tbody>
              <tr class="ehr-sel">
                <td><strong>${t.ehrDrug}</strong></td>
                <td>${t.ehrDose}</td>
                <td>${t.ehrFreq}</td>
                <td>${t.ehrRoute}</td>
                <td><strong>${t.ehrInstr}</strong></td>
              </tr>
              ${EHR_BG_ROWS.map((r, bi) => `
                <tr class="${bi % 2 === 0 ? 'ehr-alt' : ''}">
                  <td>${r.drug}</td><td>${r.dose}</td><td>${r.freq}</td><td>${r.route}</td><td>${r.instr}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderLcdContent(){
    const rateVal = st.rate === '' ? '0' : st.rate;
    const vtbiVal = st.vtbi === '' ? '0' : st.vtbi;
    const dh = st.durH === '' ? '00' : st.durH.padStart(2,'0');
    const dm = st.durM === '' ? '00' : st.durM.padStart(2,'0');
    const isPumping = st.screen === 'feedback' && st.feedbackType === 'ok';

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

    if(st.screen === 'main' || isPumping){
      const statusTxt = isPumping ? 'PUMPING' : (st.locked ? 'STOPPED' : '');
      const msgHtml = st.machineAlert
        ? st.machineAlert
        : st.locked
          ? 'Keypad locked.<br>Enter code to disable.'
          : isPumping
            ? 'Select Line A/B to program.<br>Select STOP key to Clear.'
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
    const isPumping = st.screen === 'feedback' && st.feedbackType === 'ok';
    const dotsHtml = tasks.map((tk, i) => {
      const done = i < idx, cur = i === idx;
      const gotStar = (done && results[i]?.finalMatched) || (cur && st.starJustWon);
      const cls = gotStar ? 'dot star' : cur ? 'dot cur' : done ? 'dot err' : 'dot';
      return '<span class="' + cls + '" title="' + tk.id + '">' + (gotStar ? '★' : (i + 1)) + '</span>';
    }).join('');
    const activeVideos = videos.length ? videos : [];

    container.innerHTML = `
      <div class="pump-shell">
        <div class="pump-top">
          <div>
            <h2 class="pump-h2">${missionTitle} · 第 ${idx + 1} / ${tasks.length} 題</h2>
          </div>
          <div class="pump-top-right">
            <span class="star-counter">⭐ ${starsEarned} / ${tasks.length}</span>
            <div class="pump-dots">${dotsHtml}</div>
          </div>
        </div>

        <div class="pump-grid">
          <div class="pump-order-col">
            ${renderEhrOrderScreen(t)}

            ${st.screen === 'feedback' ? `
              <div class="pump-feedback fb-${st.feedbackType}">
                <strong>${(st.feedbackType === 'ok' || st.feedbackType === 'hold_ok') ? '🎉 ' + st.feedbackMsg : '🚨 ' + st.feedbackMsg}</strong>
                <div class="fb-actions">
                  ${(st.feedbackType === 'mismatch' || st.feedbackType === 'danger_start') ? `
                    <button type="button" class="choice" id="fbEdit">重新修改</button>
                    <button type="button" class="choice" id="fbHelp">學姊請幫幫我</button>
                    ${t.overLimitHold ? '<button type="button" class="warn-btn" id="fbHold">停手並求助</button>' : ''}
                    <button type="button" class="primary" id="fbNext">${idx + 1 < tasks.length ? '下一題 →' : '完成本關 →'}</button>
                  ` : `
                    <button type="button" class="primary" id="fbNext">${idx + 1 < tasks.length ? '下一題 →' : '完成幫浦大作戰 →'}</button>
                  `}
                </div>
              </div>
            ` : ''}

            <div class="pump-tools">
              <button type="button" class="help-btn" id="btnHelp">🙋 學姊請幫幫我</button>
              <button type="button" class="video-btn" id="btnVideo">🎬 操作影片</button>
              <button type="button" class="hold-btn" id="btnHold">🛑 異常／超限：停手並求助</button>
              <button type="button" class="skip-btn" id="btnSkip">${idx + 1 < tasks.length ? '先記錄，下一題 →' : '先記錄並結束'}</button>
            </div>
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

        ${st.helperOpen ? `
          <div class="pump-overlay" id="helperBox">
            <div class="pump-overlay-card">
              <div class="pump-overlay-head">
                <strong>${st.helperOpen === 'help' ? '🙋 學姊協助（CALL HELP）' : '🎬 操作複習影片'}</strong>
                <button type="button" class="mini-btn" id="closeHelper">關閉</button>
              </div>
              ${st.helperOpen === 'help' ? `
                <div class="help-cats">
                  <button type="button" class="choice" data-hcat="解鎖與按鍵">解鎖密碼與按鍵順序</button>
                  <button type="button" class="choice" data-hcat="三選二換算">怎麼設定三欄位</button>
                  <button type="button" class="choice" data-hcat="提示訊息">看不懂提示訊息</button>
                  <button type="button" class="choice" data-hcat="核對設定">幫我核對目前設定</button>
                </div>
                ${st.helperDetail ? '<div class="help-reply">' + st.helperDetail + '</div>' : ''}
              ` : `
                ${activeVideos.length ? `
                  <div class="vid-list">
                    ${activeVideos.map(v => `
                      <div class="vid-item">
                        <div><strong>${v.id}｜${v.title}</strong></div>
                        <a class="primary vid-link" href="${v.url}" target="_blank" rel="noopener" data-vid="${v.id}">開啟 ↗</a>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div class="vid-empty">
                    <p>院內影片上傳中（於表 B 開啟後自動顯示）：</p>
                    <ul>${PLANNED_VIDEOS.map(v => '<li><strong>' + v.id + '｜' + v.title + '</strong></li>').join('')}</ul>
                  </div>
                `}
              `}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-soft]').forEach(s => { s.onclick = () => handleSoftkey(Number(s.dataset.soft)); });
    container.querySelectorAll('[data-field]').forEach(b => {
      b.onclick = () => {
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

    const btnHelp = container.querySelector('#btnHelp');
    if(btnHelp) btnHelp.onclick = () => { st.helperOpen = 'help'; st.helperDetail = ''; logEv('CALL_HELP_OPEN', '開啟學姊協助'); render(); };
    const btnVideo = container.querySelector('#btnVideo');
    if(btnVideo) btnVideo.onclick = () => { st.helperOpen = 'video'; st.videoOpens.push({ at: nowIso(), action: 'OPEN_VIDEO_MENU' }); logEv('VIDEO_MENU', '開啟影片選單'); render(); };
    const btnHold = container.querySelector('#btnHold'); if(btnHold) btnHold.onclick = handleOverLimitHold;
    const btnSkip = container.querySelector('#btnSkip'); if(btnSkip) btnSkip.onclick = () => finalizeCurrentTask(true);

    const fbEdit = container.querySelector('#fbEdit'); if(fbEdit) fbEdit.onclick = () => { st.redFlash = false; st.screen = 'program'; logEv('RETRY_EDIT', '重新修改'); render(); };
    const fbHelp = container.querySelector('#fbHelp'); if(fbHelp) fbHelp.onclick = () => { st.helperOpen = 'help'; st.helperDetail = ''; logEv('CALL_HELP_OPEN', '回饋頁開啟協助'); render(); };
    const fbHold = container.querySelector('#fbHold'); if(fbHold) fbHold.onclick = handleOverLimitHold;
    const fbNext = container.querySelector('#fbNext'); if(fbNext) fbNext.onclick = () => finalizeCurrentTask(false);
    const closeHelper = container.querySelector('#closeHelper'); if(closeHelper) closeHelper.onclick = () => { st.helperOpen = ''; render(); };

    container.querySelectorAll('[data-hcat]').forEach(b => {
      b.onclick = () => {
        const cat = b.dataset.hcat;
        const snap = snapshotValues();
        let reply = '';
        if(cat === '解鎖與按鍵'){
          reply = '1. <strong>解鎖</strong>：按右下 <strong>LOCK KEYPAD</strong> → 輸入 <strong>. 9 6 3</strong> → 按 <strong>Enter（第 3 顆 ▲）</strong>。<br>2. <strong>設定</strong>：按 <strong>A（第 2 顆 ▲）</strong>。<br>3. <strong>啟動</strong>：按綠色 <strong>START</strong> → 按 <strong>Yes（第 1 顆 ▲）</strong>。';
        } else if(cat === '三選二換算'){
          reply = t.helpTip;
        } else if(cat === '提示訊息'){
          reply = 'Plum 360 上限 <strong>999 mL/hr</strong>；超限時不可改設 999，請按「異常／超限：停手並求助」。';
        } else {
          reply = '目前設定：<strong>Rate ' + fmtNum(snap.rate) + ' / VTBI ' + fmtNum(snap.vtbi) + ' / ' + (snap.duration || '00:00') + '</strong><br>' + t.helpTip;
        }
        st.helperDetail = reply;
        st.callHelpEvents.push({ at: nowIso(), category: cat, detail: '查詢協助：' + cat });
        logEv('CALL_HELP', '選擇求助類別：' + cat);
        render();
      };
    });

    container.querySelectorAll('.vid-link').forEach(a => {
      a.onclick = () => { st.videoOpens.push({ at: nowIso(), videoId: a.dataset.vid }); logEv('VIDEO_OPEN', '開啟影片 ' + a.dataset.vid); };
    });
  }

  initTaskState(0);
  render();
  return { cleanup };
};
})();
