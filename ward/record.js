let selectedAnswer='',answerHistory=[],answerSubmissions=[],marks=[],record=null,link=null;
function logAnswerSelection(choice){selectedAnswer=choice;answerHistory.push({sequence:answerHistory.length+1,choice,at:new Date().toISOString()})}
function submitAnswerSelection(){answerSubmissions.push({sequence:answerSubmissions.length+1,choice:selectedAnswer,selectionSequence:answerHistory.length,at:new Date().toISOString()})}
function answerAuditText(r){const history=r.choiceHistory||[], submissions=r.choiceSubmissions||[];return ['提交答案：'+r.choice,'首次選擇：'+(history[0]?.choice||'未記錄'),'點選歷程（臺灣時間）',...history.map(h=>h.sequence+'. '+h.choice+'（'+new Date(h.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})+'）'),'提交歷程',...submissions.map(h=>h.sequence+'. '+h.choice+'（第 '+h.selectionSequence+' 次點選後提交）')].join('\n')}
const report=document.getElementById('report'),el=id=>document.getElementById(id);
function resetReport(){
 selectedAnswer='';answerHistory=[];answerSubmissions=[];marks=[];record=null;el('recordBtn').hidden=true;
 release();
}
function release(){
 if(link)URL.revokeObjectURL(link);link=null;
 el('pages').replaceChildren();el('savePDF').removeAttribute('href');
 el('sendPDF').onclick=null;el('statusPDF').textContent=''
}
function completeReport(){
 const date=new Date();
 record={date:date.toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}),text:original,choice:selectedAnswer,choiceHistory:answerHistory.map(h=>({...h})),choiceSubmissions:answerSubmissions.map(h=>({...h})),marks:marks.slice(),file:'NurseStart_M01_'+date.getTime()+'.pdf'};
 el('recordBtn').hidden=false;
}
const tenure=el('tenure'),music=el('music');
let sound=true,entry=true;
for(const [title,range] of [
 ['未滿 1 年',['未滿 1 個月',...Array.from({length:11},(_,i)=>(i+1)+' 個月')]],
 ['1–5 年',Array.from({length:5},(_,i)=>(i+1)+' 年至未滿 '+(i+2)+' 年')],
 ['6 年以上',['6–10 年','11–15 年','16–20 年','21–25 年','26 年以上']]
]){
 const g=document.createElement('optgroup');g.label=title;
 range.forEach(t=>{const opt=new Option(t,t);opt.dataset.group=title==='6 年以上'?t:title;g.append(opt)});tenure.append(g)
}
tenure.onchange=()=>{const v=tenure.selectedOptions[0]?.dataset.group;el('group').textContent=v&&v!==tenure.value?'統計區間　'+v:''}
let requested=0,arrived=false;
function enterLab(audible){
 arrived=true;sound=audible;
 if(audible)startMusic();else stopMusic();
 el('arrival').hidden=true;el('profile').hidden=false;fitForm();soundUI()
}
el('enterLab').onclick=()=>enterLab(true);
el('silentEntry').onclick=()=>enterLab(false);

function soundUI(){
 for(const b of document.querySelectorAll('.sound')){
  b.textContent=sound&&!music.paused?'♫ 關閉音樂':'♫ 開啟音樂';
  b.setAttribute('aria-label',b.textContent.slice(2))
 }
}
function stopMusic(){
 ++requested;music.autoplay=false;music.pause()
}
function startMusic(){
 if(!sound||el('panel').open||document.hidden||(!music.paused&&music.readyState>=2))return;
 const id=++requested;
 music.muted=false;
 const pending=music.play();
 if(pending)pending.catch(err=>{
  if(id!==requested||!sound)return;
  soundUI();
  if(entry&&!arrived&&err.name==='NotAllowedError'&&!el('profile').contains(document.activeElement)){
   el('arrival').hidden=false;el('profile').hidden=true;fitForm()
  }
  if(err.name==='NotSupportedError')el('privacy').textContent='暫時無法載入音樂，仍可進入學習。'
 })
}
function changeTrack(file){
 if(music.getAttribute('src')!==file){stopMusic();music.src=file;music.load()}
 startMusic()
}
music.addEventListener('playing',()=>{if(!sound||el('panel').open||document.hidden)stopMusic();
 else if(entry&&!arrived){arrived=true;el('arrival').hidden=true;el('profile').hidden=false;fitForm()}
 soundUI()
})
music.addEventListener('pause',soundUI)
document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{
 sound=!sound||music.paused;
 if(sound)startMusic();else stopMusic();
 soundUI()
});
function unlockAudio(e){
 if(e.target?.closest?.('.sound,#arrival')||(!entry&&report.open))return;
 if(entry&&!el('arrival').hidden)return;
 if(entry)arrived=true;
 startMusic()
}
for(const ev of ['touchstart','touchend','pointerdown','pointerup','click','keydown','input','change','submit'])document.addEventListener(ev,unlockAudio,{capture:true,passive:true})
window.addEventListener('pageshow',startMusic)
window.addEventListener('pagehide',stopMusic)
document.addEventListener('visibilitychange',()=>document.hidden?stopMusic():startMusic())
el('panel').addEventListener('close',startMusic)
function fitForm(){
 const v=window.visualViewport;if(!v)return;
 report.style.maxHeight=Math.max(160,v.height-28)+'px';
 if(report.open&&document.activeElement?.matches('#profile input')){
  report.style.top=v.offsetTop+10+'px';report.style.bottom='auto';report.style.marginBlock='0';
  document.activeElement.scrollIntoView({block:'center'})
 }else{report.style.top='';report.style.bottom='';report.style.marginBlock=''}
}
window.visualViewport?.addEventListener('resize',fitForm);window.visualViewport?.addEventListener('scroll',fitForm);
el('profile').addEventListener('focusin',()=>setTimeout(fitForm,150));
el('profile').addEventListener('focusout',()=>setTimeout(fitForm,180));
function welcome(){
 entry=true;el('brand').textContent='NurseStart Lab';el('caption').textContent='開始學習';
 el('welcome').hidden=false;el('exitPDF').hidden=true;el('profile').hidden=false;el('output').hidden=true;
 el('makePDF').textContent='進入病房地圖　→';el('errorPDF').textContent='';
 report.classList.add('start');report.showModal();report.focus();soundUI();fitForm();changeTrack('garden.mp3')
}
report.addEventListener('cancel',e=>{if(entry)e.preventDefault()})
function showReport(){
 entry=false;report.classList.remove('start');el('brand').textContent='MISSION 01　·　午後的給藥時光';
 el('caption').textContent='第一關學習紀錄';el('welcome').hidden=true;el('exitPDF').hidden=false;el('makePDF').textContent='預覽 PDF';
 el('profile').hidden=false;el('output').hidden=true;el('errorPDF').textContent='';if(!report.open)report.showModal();
 report.scrollTop=0;fitForm();el('profile').requestSubmit()
}
el('recordBtn').onclick=showReport;
el('editPDF').hidden=true;el('editPDF').onclick=()=>{release();el('profile').hidden=false;el('output').hidden=true;report.scrollTop=0};
el('exitPDF').onclick=()=>report.close();report.onclose=release;
function pdf(images){
 const bytes=[],offsets=[0],enc=new TextEncoder();let length=0;
 function put(v){let data=typeof v==='string'?enc.encode(v):v;bytes.push(data);length+=data.length}
 function obj(i){offsets[i]=length;put(i+' 0 obj\n')}
 put('%PDF-1.4\n%âãÏÓ\n');obj(1);put('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
 obj(2);put('<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj\n');
 images.forEach((data,i)=>{
 let p=3+i*3;obj(p);put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Pic '+(p+1)+' 0 R >> >> /Contents '+(p+2)+' 0 R >>\nendobj\n');
 obj(p+1);put('<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.length+' >>\nstream\n');put(data);put('\nendstream\nendobj\n');
 let draw='q 595 0 0 842 0 0 cm /Pic Do Q\n';obj(p+2);put('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream\nendobj\n')
 });
 let xref=length;put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 offsets.slice(1).forEach(v=>put(String(v).padStart(10,'0')+' 00000 n \n'));
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new File(bytes,record.file,{type:'application/pdf'})
}
async function drawReport(){
 const bag=new Image();bag.src='bag.jpg';await bag.decode();
 let sheet,c,y,images=[],page=0;
 const ink='#192f44',teal='#006960',slate='#526679';
 function box(x,t,w,h,color){c.fillStyle=color;c.fillRect(x,t,w,h)}
 function text(s,x,t,size=32,color=ink,bold=false,max=1010){
 c.font=(bold?'bold ':'')+size+'px system-ui, sans-serif';c.fillStyle=color;c.fillText(s,x,t,max)}
 function pageStart(){
 sheet=document.createElement('canvas');sheet.width=1190;sheet.height=1684;c=sheet.getContext('2d');
 box(0,0,1190,1684,'white');box(0,0,1190,15,teal);text('NurseStart Lab',80,93,42,teal,true);text('MISSION  01     /     午後的給藥時光',650,90,26,slate,true);
 text('第一關學習紀錄',80,192,60,ink,true);text('完成時間（臺灣）  '+record.date,80,248,28,slate);
 box(80,283,1030,120,'#edf7f5');
 const field=(x,k,v,w)=>{text(k,x,326,24,teal,true);text(v,x,374,32,ink,true,w)};
 field(106,'單位',el('unit').value.trim()||'未填寫',318);
 field(458,'員編',el('staff').value.trim()||'未填寫',290);
 field(792,'護理工作總年資',tenure.value,290);
 box(80,1578,1030,2,'#cfdfdd');text('個人學習紀錄　·　請確認收件人後再分享',80,1636,24,slate);
 text('M01   /   '+String(++page).padStart(2,'0'),942,1636,25,teal,true);y=473;
 }
 function endPage(){
 const raw=sheet.toDataURL('image/jpeg',.94).split(',')[1];images.push(Uint8Array.from(atob(raw),s=>s.charCodeAt(0)));
 const img=new Image();img.alt='學習紀錄第 '+page+' 頁';img.src='data:image/jpeg;base64,'+raw;el('pages').append(img);
 sheet.width=sheet.height=1
 }
 function room(h){if(y+h>1550){endPage();pageStart()}}
 function head(n,s){room(135);text(n,80,y,30,teal,true);text(s,154,y,35,ink,true,950);y+=62}
 function lines(s){
 c.font='32px system-ui, sans-serif';let buf='';function line(){room(49);text(buf,154,y,32,ink,false,946);y+=49;buf='';c.font='32px system-ui, sans-serif'}
 for(let a of s.replace(/\n{3,}/g,'\n\n')){if(a==='\n'){line();continue}if(c.measureText(buf+a).width>942&&!'，。！？、；）」』'.includes(a))line();buf+=a}
 if(buf)line();y+=31
 }
 pageStart();head('01','看完影片，你觀察到什麼？');lines(record.text);
 head('02','畫面中的紅框代表什麼？');lines(answerAuditText(record));
 room(575);head('03','圈出本次醫囑的劑量');
 const sets=record.marks.length>1?[record.marks[0],record.marks.at(-1)]:[record.marks[0]];
 sets.forEach((m,i)=>{
 const x=154+i*474;box(x,y-20,449,242,'#f1f5f6');text(sets.length===1?'本次圈選':i?'最後圈選':'首次圈選',x+12,y+15,25,slate,true);
 const yy=Math.max(0,Math.min(614,Math.round(m.y-141)));c.drawImage(bag,0,yy,744,282,x+10,y+36,429,163);
 c.save();c.beginPath();c.rect(x+10,y+36,429,163);c.clip();c.translate(x+10,y+36);c.scale(429/744,163/282);c.translate(0,-yy);
 c.strokeStyle='#d11125';c.lineWidth=6;c.beginPath();
 if(m.points.length<4||m.tap)c.ellipse(m.hit?151:m.x,m.hit?430:m.y,m.hit?96:45,35,0,0,Math.PI*2);else m.points.forEach(([px,py],k)=>k?c.lineTo(px,py):c.moveTo(px,py));c.stroke();c.restore()
 });
 y+=288;box(80,y-35,6,185,teal);text('案例回顧',112,y,31,teal,true);y+=54;
 lines('醫囑 2000 mg 需 2 支，影片只取 1 支。依院內 ISO 規範，非一劑量藥物請用紅筆圈出藥袋上的劑量。');
 endPage();return pdf(images)
}
el('profile').onsubmit=async e=>{
 e.preventDefault();
 if(entry){if(!await beginAttempt())return;entry=false;report.close();report.classList.remove('start');startMusic();startView();return}
 release();el('makePDF').disabled=true;el('errorPDF').textContent='';
 try{
 const file=await drawReport();if(!report.open)return;
 link=URL.createObjectURL(file);
 const save=el('savePDF'),share=el('sendPDF'),status=el('statusPDF');
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let supported=false;try{supported=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
 save.href=link;save.download=file.name;save.removeAttribute('target');save.textContent=ios&&supported?'儲存到檔案':'下載 PDF';
 el('profile').hidden=true;el('output').hidden=false;report.scrollTop=0;
 status.textContent=ios?'選「儲存到檔案」後，在系統選單再點「儲存到檔案」。':'請在重整或重新進入第一關前儲存紀錄。';
 async function send(saving){
 try{await navigator.share({files:[file],title:'第一關學習紀錄'})}
 catch(err){status.textContent=err.name==='AbortError'?'已取消，可重新操作。':'若無法儲存，請在 Safari 開啟網站操作。';if(err.name!=='AbortError')fallback()}
 }
 function fallback(){
 const a=document.createElement('a');a.href=link;a.target='_blank';a.rel='noopener';a.textContent='開啟 PDF';status.append('　',a)
 }
 share.hidden=!supported;share.onclick=()=>send(false);
 save.onclick=ev=>{
 if(ios&&supported){ev.preventDefault();send(true);return}
 status.textContent='若未出現下載，請開啟 PDF 後使用裝置的儲存或分享功能。';fallback()
 };
 if(!supported&&ios)status.textContent='若無法下載，請用「開啟 PDF」或改用 Safari。';
 fallback();
 }catch(err){el('errorPDF').textContent='產生紀錄時發生問題，請再試一次。'}finally{el('makePDF').disabled=false}
}

