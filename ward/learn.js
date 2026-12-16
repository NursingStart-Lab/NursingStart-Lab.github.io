const ENDPOINT='https://script.google.com/macros/s/AKfycbxGbts2TSbvZR8WK0fr1WAFVzrDkp5HDXFjIHBfWiCYLczSI7oJ6s5G3iHNqTZO7VGTdQ/exec';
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
 if(!attempt||Object.keys(values).some(k=>attempt[k]!==values[k]))attempt={id:crypto.randomUUID(),...values};
 const submit=el('makePDF');submit.disabled=true;el('errorPDF').textContent='正在建立練習紀錄…';
 try{
 await api({...attempt,action:'start'});el('errorPDF').textContent='';doneSaved=false;
 key='ward-demo-'+unit+'-'+staff;n=0;try{n=Math.min(5,Math.max(0,parseInt(localStorage.getItem(key))||0))}catch{}render();return true
 }catch{el('errorPDF').textContent='未能寫入總表，請確認連線後重試。';return false}
 finally{submit.disabled=false}
}
async function syncResult(){
 const b=el('go');if(!b||b.disabled||doneSaved)return;const current=attempt.id;
 b.disabled=true;b.textContent='正在儲存…';
 try{await api({...attempt,action:'done',text:record.text,choice:answerAuditText(record),choiceFinal:record.choice,choiceHistory:record.choiceHistory,choiceSubmissions:record.choiceSubmissions,hit:record.marks.some(m=>m.hit)});
 if(current!==attempt?.id)return;doneSaved=true;b.textContent='已寫入總表 · 完成任務';b.onclick=()=>finish(0)}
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
 notice.textContent=unit+' · 第一關已完成 '+rows.filter(r=>r[1]==='已完成').length+' / '+rows.length+' 人';
 for(const [staff,state,stamp] of rows){const item=document.createElement('div');item.className='person';
 const s=document.createElement('strong');s.textContent=staff+'　'+state;const time=document.createElement('small');time.textContent=stamp;item.append(s,time);list.append(item)}
 }catch{notice.textContent='查詢未成功，請確認單位及鑰匙。多次失敗請五分鐘後再試。'}
 finally{el('find').disabled=false;el('lookup').disabled=false}
}

