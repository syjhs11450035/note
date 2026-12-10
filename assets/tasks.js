// Task-list behavior.
Book.types.todo={icon:'✅',label:'待辦',async open(g,el){
  const L={todo:'待處理',doing:'進行中',done:'已完成'};let only=false;
  const draw=async()=>{const d=await api('tasks','list',null,'&node='+g.node.id),ed=d.role!=='viewer',T=d.tasks.filter(t=>!only||t.assignee_id==d.me),n=T.filter(t=>t.status==='done').length;
    el.innerHTML=`${ed?`<div class="bar"><input id="ti" placeholder="待辦標題" style="flex:1;min-width:160px"><select id="as"><option value="">未指派</option><option value="all">全員各一份（互不影響）</option>${d.members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select><button class="btn pri" id="ad">新增</button></div>`:''}
    <label class="sm"><input type="checkbox" id="mine" ${only?'checked':''} style="width:auto"> 只看我的</label>
    <div class="prog"><i style="width:${T.length?n/T.length*100:0}%"></i></div><div class="sm">完成 ${n} / ${T.length}</div>
    <table><tr><th>待辦</th><th>負責人</th><th>狀態</th><th></th></tr>${T.map(t=>`<tr><td>${esc(t.title)}</td><td>${esc(t.assignee||'—')}</td><td><select data-s="${t.id}" ${ed||t.assignee_id==d.me?'':'disabled'}>${Object.entries(L).map(([k,v])=>`<option value="${k}" ${k===t.status?'selected':''}>${v}</option>`).join('')}</select></td><td>${ed?`<button class="btn" data-x="${t.id}">刪除</button>`:''}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">還沒有待辦</td></tr>'}</table>`;
    $('#mine').onchange=e=>{only=e.target.checked;draw()};
    const wrap=f=>async()=>{try{await f();draw()}catch(x){toast(x.message)}};
    const ad=$('#ad');ad&&(ad.onclick=wrap(async()=>{const v=$('#as').value;await api('tasks','create',{node:g.node.id,title:$('#ti').value,all:v==='all',assignee:v==='all'?null:v})}));
    el.querySelectorAll('[data-s]').forEach(s=>s.onchange=wrap(()=>api('tasks','update',{id:s.dataset.s,status:s.value})));
    el.querySelectorAll('[data-x]').forEach(b=>b.onclick=wrap(()=>api('tasks','delete',{id:b.dataset.x})))};
  draw()}};
