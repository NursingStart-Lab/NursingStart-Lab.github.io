const ENDPOINT='https://script.google.com/macros/s/AKfycbx-LtOSnY--Ed9vShcjb9ITRV4LvdfifXratRuIaP8OrzkZ_rRe6l0DrwA-KKFMn5FlAg/exec';
let catalog=[],active,profileData;
const safeHtml=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let attempt,doneSaved=false;
async function api(data){
 const response=await fetch(ENDPOINT,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(data),signal:AbortSignal.timeout?.(60000)});
 const answer=await response.json();if(!response.ok||!answer.ok)throw Error('request');return answer
}
async function beginAttempt(){
 const staff=el('staff').value.trim().toUpperCase(),unit=el('unit').value;
 if(!/^TEST[A-Z0-9_-]{1,16}$/.test(staff)){el('errorPDF').textContent='請使用 TEST 開頭的虛擬員編，例如 TEST01。';return false}
 el('staff').value=staff;
 const values={staff,unit,tenure:tenure.value};
 const submit=el('makePDF');submit.disabled=true;el('errorPDF').textContent='正在讀取教案…';
 try{
 profileData={...values,id:crypto.randomUUID()};
 const result=await api({...profileData,action:'load'});
 catalog=result.lessons;n=result.progress;attempt=null;active=null;resetReport();doneSaved=false;
 if(!catalog.length){el('errorPDF').textContent='目前沒有開放的教案。';return false}
 names.splice(0,5,...pos.map((_,j)=>catalog[j]?.title||'尚未開放'));
 render();el('errorPDF').textContent='';return true
 }catch{el('errorPDF').textContent='無法連線至測試表，請稍後重試。';return false}
 finally{submit.disabled=false}
}
async function syncResult(){
 const b=el('go');if(!b||b.disabled||doneSaved)return;const current=attempt.id;
 b.disabled=true;b.textContent='正在儲存…';
 try{await api({...attempt,action:'done',text:record.text,choice:record.choice,hit:record.marks.some(m=>m.hit)});
 if(current!==attempt?.id)return;doneSaved=true;n=Math.max(n,Number(active.id));render();b.textContent='已寫入測試表 · 完成任務';b.onclick=()=>finish(Number(active.id)-1)}
 catch{b.textContent='尚未儲存 · 點此重試';b.onclick=syncResult}
 finally{b.disabled=false}
}
const audit=el('audit'),list=el('list'),notice=el('notice');
function showAudit(){audit.showModal();el('pin').focus()}
el('inspect').onclick=showAudit;el('inspectMap').onclick=showAudit;
audit.onclose=()=>{list.replaceChildren();notice.textContent='';el('pin').value=''};
el('back').onclick=()=>audit.close();
el('lookup').onchange=()=>{list.replaceChildren();notice.textContent='';el('pin').value=''};
el('query').onsubmit=async e=>{
 e.preventDefault();list.replaceChildren();const unit=el('lookup').value;
 const secret=el('pin').value;el('pin').value='';notice.textContent='查詢中…';el('find').disabled=true;el('lookup').disabled=true;
 try{const {rows}=await api({action:'view',unit,key:secret});if(!audit.open||unit!==el('lookup').value)return;
 notice.textContent=unit+' · 已完成 '+rows.filter(r=>r[1]==='已完成').length+' / '+rows.length+' 筆關卡紀錄';
 for(const [staff,state,stamp,mission] of rows){const item=document.createElement('div');item.className='person';
 const s=document.createElement('strong');s.textContent=staff+'　關卡 '+mission+'　'+state;const time=document.createElement('small');time.textContent=stamp;item.append(s,time);list.append(item)}
 }catch{notice.textContent='查詢未成功，請確認單位及鑰匙。多次失敗請五分鐘後再試。'}
 finally{el('find').disabled=false;el('lookup').disabled=false}
}
