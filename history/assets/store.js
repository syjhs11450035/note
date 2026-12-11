// The app store owns its complete view; editor.js only supplies an insert callback.
Book.Store = (() => {
  const categories = [['all','所有應用'],['productivity','辦公效率'],['writing','寫作'],['visual','圖像與繪圖'],['media','影音'],['other','其他']];
  const commands = p => { try { const x=JSON.parse(p.commands||'[]'); return Array.isArray(x)?x:[] } catch { return [] } };
  const appIcon = p => p.icon || ({productivity:'🗂️',writing:'✍️',visual:'🎨',media:'▶️',other:'🧩'}[p.category]||'🧩');
  const catName = id => categories.find(x=>x[0]===id)?.[1] || '其他';
  const owners = list => [...new Map(list.map(p=>[String(p.owner_id),p])).values()];
  const timestamp = value => {
    const raw=String(value??'').trim();
    if(!raw||raw==='內建')return null;
    const normalized=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)?raw.replace(' ','T')+'Z':raw;
    const time=Date.parse(normalized);
    return Number.isFinite(time)?time:null;
  };

  async function insertPackage(p, cmd, insert) {
    if (!insert) return toast('目前頁面不支援插入應用');
    const defs=commands(p);
    if(!defs.length)return toast('這個應用還沒有設定插入指令');
    const dialog=document.createElement('dialog');dialog.className='app-dialog store-insert-dialog';
    dialog.innerHTML=`<header class="store-insert-head"><div><span class="store-kicker">插入應用</span><h2>${esc(p.title)}</h2><p>${esc(p.owner_name||'未知作者')} · ${esc(p.name)}</p></div><button type="button" class="icon-btn" data-dismiss aria-label="關閉">×</button></header><div class="store-insert-layout"><section class="store-insert-form"><label class="store-insert-control"><span>指令</span><select data-command>${defs.map((item,i)=>`<option value="${i}" ${item.id===cmd.id?'selected':''}>${esc(item.label)} · ${esc(item.id)}</option>`).join('')}</select></label><small class="store-insert-hint" data-command-help></small><div class="store-insert-fields"></div><label class="store-insert-control"><span>說明</span><input type="text" data-description maxlength="200" placeholder="可留空，或補充這段內容的用途"></label></section><aside class="store-insert-preview"><span class="store-kicker">文件呼叫預覽</span><div class="store-preview-block"><code data-syntax></code></div><p>確認指令和參數後，按「插入」加入文件。</p></aside></div><footer class="store-insert-actions"><button type="button" class="btn" data-dismiss>取消</button><button type="button" class="btn pri" data-confirm>${mi('add')}插入文件</button></footer>`;
    document.body.append(dialog);
    const commandSelect=dialog.querySelector('[data-command]'),fieldBox=dialog.querySelector('.store-insert-fields'),preview=dialog.querySelector('[data-syntax]'),help=dialog.querySelector('[data-command-help]');
    let active=cmd;
    const renderFields=()=>{
      active=defs[Number(commandSelect.value)]||defs[0];
      help.textContent=active.description||'';
      const schema=Array.isArray(active.inputs)?active.inputs:[];
      const fields=schema.length?schema:[{id:'args',label:'參數',type:'text',example:p.name.includes('cube')?"R U R' U'":p.name.includes('youtube')?'https://youtu.be/xxxxxxxxxxx':'輸入文字或網址'}];
      fieldBox.innerHTML=fields.map(f=>{
        const id=`store-input-${esc(f.id)}`,label=esc(f.label||f.id),example=esc(f.example||'');
        if(f.type==='select')return `<label class="store-insert-control" for="${id}"><span>${label}</span><select id="${id}" data-param="${esc(f.id)}">${(f.options||[]).map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select>${example?`<small>範例：${example}</small>`:''}</label>`;
        return `<label class="store-insert-control" for="${id}"><span>${label}</span><input id="${id}" data-param="${esc(f.id)}" type="text" maxlength="2000" placeholder="${example||'輸入內容'}">${example?`<small>範例：${example}</small>`:''}</label>`;
      }).join('');
      updatePreview();
    };
    const getValues=()=>Object.fromEntries([...fieldBox.querySelectorAll('[data-param]')].map(el=>[el.dataset.param,el.value]));
    const makeArgs=()=>{
      const values=getValues();
      if(!Array.isArray(active.inputs)||!active.inputs.length)return values.args||'';
      const params=new URLSearchParams();
      (active.inputs||[]).forEach(f=>params.set(f.id,values[f.id]||''));
      return params.toString();
    };
    const updatePreview=()=>{if(!active)return;const desc=dialog.querySelector('[data-description]').value.trim(),args=makeArgs();preview.textContent=`{${p.owner_id}/${p.name},${active.id}${args?' '+args:''}}[${desc}]`};
    const close=()=>dialog.close();
    dialog.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=close);
    dialog.addEventListener('close',()=>dialog.remove());
    commandSelect.onchange=renderFields;
    dialog.querySelector('[data-description]').oninput=updatePreview;
    fieldBox.oninput=updatePreview;fieldBox.onchange=updatePreview;
    dialog.querySelector('[data-confirm]').onclick=async()=>{
      const description=dialog.querySelector('[data-description]').value.trim(),args=makeArgs();
      close();
      await insert({owner:String(p.owner_id),ownerName:p.owner_name||'',package:p.name,command:active.id,args,description});
      api('plugins','track',{owner:Number(p.owner_id),name:p.name}).catch(()=>{});
    };
    commandSelect.value=String(Math.max(0,defs.indexOf(cmd)));renderFields();dialog.showModal();
  }

  async function open({page='recommended',query='',insert,editable=true}={}) {
    let packages;
    try { packages=await api('plugins','store'); } catch(e) { toast(e.message); return; }
    if(!Array.isArray(packages)){toast('商店資料格式錯誤');return;}
    let active=page, searchText=query, category='all', developer='', selected='';
    const dialog=document.createElement('dialog'); dialog.className='app-dialog plugin-store-dialog';
    dialog.innerHTML=`<header class="store-topbar"><a class="store-brand" href="#" aria-label="商店首頁"><span class="store-brand-mark">▦</span><span><b>Book</b><small>應用商店</small></span></a><label class="store-global-search">${mi('search')}<input type="search" data-global-search placeholder="搜尋應用、功能或作者" value="${esc(searchText)}"></label><div class="store-account"><span class="plugin-user-icon">${esc((S.user?.name||'U').slice(0,1).toLocaleUpperCase())}</span><span>${esc(S.user?.name||'使用者')}</span><button class="icon-btn" data-close aria-label="關閉商店" title="關閉">×</button></div></header><div class="store-layout"><aside class="store-rail"><span class="store-rail-label">探索</span><button data-page="recommended">${mi('star')}<span>推薦</span></button><button data-page="latest">${mi('schedule')}<span>最新</span></button><button data-page="hot">${mi('trending_up')}<span>熱榜</span></button><button data-page="search">${mi('search')}<span>搜尋</span></button><span class="store-rail-label store-rail-gap">應用</span><button data-page="all">${mi('apps')}<span>所有應用</span></button><button data-page="developers">${mi('group')}<span>創作者</span></button><button data-page="upload">${mi('upload_file')}<span>上傳應用</span></button><div class="store-rail-bottom"><button data-manage>${mi('settings')}<span>我的應用</span></button><small>安全執行 · 未驗證套件會先詢問</small></div></aside><main class="store-main"><div class="store-content"></div></main></div>`;
    document.body.append(dialog);
    const content=dialog.querySelector('.store-content');
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.querySelector('.store-brand').onclick=e=>{e.preventDefault();active='recommended';render()};
    dialog.querySelector('[data-global-search]').onkeydown=e=>{if(e.key==='Enter'){searchText=e.target.value;active='search';render()}};
    dialog.querySelectorAll('.store-rail [data-page]').forEach(b=>b.onclick=()=>{active=b.dataset.page;render()});
    dialog.querySelector('[data-manage]').onclick=manage;

    const card=p=>{const cmds=commands(p),first=cmds[0],id=esc(`${p.owner_id}/${p.name}`);return `<article class="store-app-card"><button class="store-card-open" data-detail="${id}" aria-label="查看 ${esc(p.title)}"><span class="store-app-icon">${esc(appIcon(p))}</span><span class="store-card-title">${esc(p.title)}</span></button><p class="store-card-description">${esc(p.description||'為文件和白板提供的小工具。')}</p><div class="store-card-meta"><button data-developer="${esc(p.owner_id)}">${esc(p.owner_name||'未知作者')}</button><span>${esc(catName(p.category))}</span>${p.owner_id!=='0'&&p.owner_id!==0?'<span class="store-unverified-tag">未驗證</span>':''}</div><div class="store-card-bottom"><span class="store-use-count">${mi('bolt')} ${Number(p.usage_count)||0} 次使用</span><button class="btn pri store-insert" data-insert="${id}" data-command="0" ${editable&&first?'':'disabled'}>${mi('add')}插入</button></div></article>`};
    const cards=list=>list.length?`<div class="store-app-grid">${list.map(card).join('')}</div>`:'<div class="store-empty"><span>⌕</span><b>沒有找到應用</b><p>試試其他關鍵字或工具類型。</p></div>';
    const search=()=>packages.filter(p=>`${p.title} ${p.name} ${p.owner_name} ${p.description} ${commands(p).map(c=>`${c.label} ${c.id} ${c.description}`).join(' ')}`.toLocaleLowerCase().includes(searchText.trim().toLocaleLowerCase()));
    function bind(){
      content.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{active=b.dataset.page;render()});
      content.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;render()});
      content.querySelectorAll('[data-developer]').forEach(b=>b.onclick=()=>{developer=b.dataset.developer;active='developers';render()});
      content.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>{selected=b.dataset.detail;active='detail';render()});
      content.querySelectorAll('[data-insert]').forEach(b=>b.onclick=async()=>{const p=packages.find(x=>`${x.owner_id}/${x.name}`===b.dataset.insert),cmd=commands(p||{})[Number(b.dataset.command)];if(p&&cmd){dialog.close();await insertPackage(p,cmd,insert)}});
      content.querySelectorAll('[data-upload]').forEach(b=>b.onclick=uploadForm);
      content.querySelectorAll('[data-manage]').forEach(b=>b.onclick=manage);
      content.querySelectorAll('[data-owner-card]').forEach(b=>b.onclick=()=>{developer=b.dataset.ownerCard;active='developers';render()});
      content.querySelectorAll('[data-search-input]').forEach(el=>el.oninput=()=>{searchText=el.value;const global=dialog.querySelector('[data-global-search]');if(global)global.value=searchText;updateSearchResults()});
    }
    const updateSearchResults=()=>{const results=content.querySelector('[data-search-results]');if(results){results.innerHTML=cards(search());bind()}};
    function heading(kicker,title,sub=''){return `<div class="store-page-heading"><div><span class="store-kicker">${kicker}</span><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${active!=='upload'?`<button class="btn store-upload-cta" data-page="upload">${mi('add')}上傳應用</button>`:''}</div>`}
    function render(){
      dialog.querySelectorAll('.store-rail [data-page]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.page===active)));
      if(active==='detail'){
        const p=packages.find(x=>`${x.owner_id}/${x.name}`===selected);if(!p){active='recommended';return render()}
        content.innerHTML=`<button class="store-back" data-page="recommended">${mi('arrow_back')}返回商店</button><section class="store-detail"><div class="store-detail-head"><span class="store-app-icon store-app-icon-large">${esc(appIcon(p))}</span><div><span class="store-kicker">${esc(catName(p.category))}</span><h1>${esc(p.title)}</h1><p>由 <button class="store-text-link" data-developer="${esc(p.owner_id)}">${esc(p.owner_name||'未知作者')}</button> 建立 · ${p.owner_id===0||p.owner_id==='0'?'Book 官方':'社群創作者'}</p></div><button class="btn pri store-detail-insert" data-insert="${esc(`${p.owner_id}/${p.name}`)}" data-command="0" ${editable&&commands(p).length?'':'disabled'}>${mi('add')}插入應用</button></div><p class="store-detail-description">${esc(p.description||'')}</p><div class="store-preview"><div class="store-preview-title">${mi('visibility')}創作者預覽</div><div class="store-preview-canvas">${esc(p.preview||'此應用尚未提供預覽內容。')}</div><small>預覽文字由創作者提供</small></div><div class="store-commands"><div><span class="store-kicker">設定與插入</span><h2>可用指令</h2></div>${commands(p).map((cmd,i)=>`<article class="store-command-row"><span class="store-command-icon">${mi('terminal')}</span><span class="store-command-copy"><b>${esc(cmd.label)} <code>${esc(cmd.id)}</code></b><small>${esc(cmd.description||'填寫參數並插入文件')}</small></span><button class="btn pri" data-insert="${esc(`${p.owner_id}/${p.name}`)}" data-command="${i}" ${editable?'':'disabled'}>${mi('add')}插入</button></article>`).join('')||'<p class="sm">尚未設定指令。</p>'}</div><div class="store-syntax-note"><b>文件語法</b><code>{${esc(p.owner_id)}/${esc(p.name)},指令ID 參數}[說明]</code></div></section>`;
      }else if(active==='search'){
        content.innerHTML=`${heading('探索工具','搜尋應用','搜尋名稱、功能、指令或創作者。')}<label class="store-search-box">${mi('search')}<input data-search-input type="search" value="${esc(searchText)}" placeholder="例如：魔術方塊、圖片、公式" autofocus></label><div data-search-results>${cards(search())}</div>`;
      }else if(active==='all'){
        content.innerHTML=`${heading('應用目錄','所有應用','依照你的工作方式，找到合適的工具。')}<div class="store-category-tabs">${categories.map(([id,label])=>`<button class="${category===id?'selected':''}" data-category="${id}">${id==='all'?mi('apps'):id==='productivity'?mi('work'):id==='writing'?mi('edit'):id==='visual'?mi('palette'):id==='media'?mi('play_circle'):mi('extension')}${label}</button>`).join('')}</div>${cards(packages.filter(p=>category==='all'||(p.category||'other')===category))}`;
      }else if(active==='developers'){
        const author=packages.find(p=>String(p.owner_id)===developer);const list=packages.filter(p=>!developer||String(p.owner_id)===developer);
        content.innerHTML=author?`<button class="store-back" data-page="all">${mi('arrow_back')}所有創作者</button><div class="store-author-banner"><span class="store-author-avatar">${esc((author.owner_name||'U').slice(0,1).toUpperCase())}</span><div><span class="store-kicker">創作者作品頁</span><h1>${esc(author.owner_name||'創作者')}</h1><p>${list.length} 個公開應用</p></div></div><h2 class="store-section-title">全部作品</h2>${cards(list)}`:`${heading('創作者社群','開發者作品','看看創作者分享的應用與工具。')}<div class="store-author-grid">${owners(packages).map(p=>`<button class="store-author-card" data-owner-card="${esc(p.owner_id)}"><span class="store-author-avatar">${esc((p.owner_name||'U').slice(0,1).toUpperCase())}</span><span><b>${esc(p.owner_name||'創作者')}</b><small>${packages.filter(x=>String(x.owner_id)===String(p.owner_id)).length} 個應用</small></span>${mi('chevron_right')}</button>`).join('')||'<p class="sm">尚無公開作品。</p>'}</div>`;
      }else if(active==='upload'){
        content.innerHTML=`${heading('創作者工具','上傳應用','把你建立的 JavaScript 工具分享給工作區。')}<section class="store-upload-panel"><span class="store-upload-icon">${mi('deployed_code')}</span><h2>讓你的工具出現在應用商店</h2><p>設定名稱、圖示、指令和參數表，再加入 JavaScript 程式碼。未驗證開發者的應用，使用者執行前會先確認。</p><button class="btn pri" data-upload>${mi('add')}建立新應用</button><button class="btn" data-manage>${mi('settings')}管理我的應用</button></section>`;
      }else{
        const lists=active==='latest'?[...packages].map((p,index)=>({p,index,time:timestamp(p.updated_at)})).sort((a,b)=>{if(a.time!==null&&b.time!==null&&a.time!==b.time)return b.time-a.time;if(a.time!==null)return-1;if(b.time!==null)return 1;return a.index-b.index}).map(x=>x.p):active==='hot'?[...packages].sort((a,b)=>(Number(b.usage_count)||0)-(Number(a.usage_count)||0)):[...packages].sort((a,b)=>(Number(b.owner_id)===0?1:0)-(Number(a.owner_id)===0?1:0));
        const title=active==='latest'?['剛剛上架','最新應用','看看創作者最近發布的工具。']:active==='hot'?['大家正在用','熱門應用','依使用次數排列的社群熱門工具。']:['為你的工作加點工具','精選推薦','插入實用應用，讓文件與白板更好用。'];
        content.innerHTML=`${heading(title[0],title[1],title[2])}<section class="store-hero"><div><span>BOOK APP STORE</span><h2>把想法變成可用工具</h2><p>從文件、繪圖到影音，挑選適合你的應用。</p><button class="btn store-hero-button" data-page="all">探索所有應用 ${mi('arrow_forward')}</button></div><div class="store-hero-art"><span>✦</span><span>▤</span><span>◈</span></div></section><div class="store-section-head"><h2>${active==='latest'?'最近上架':active==='hot'?'熱門應用':'推薦給你'}</h2><button data-page="all">查看全部 ${mi('arrow_forward')}</button></div>${cards(lists.slice(0,12))}`;
      }
      bind();
    }
    async function uploadForm(){
      const v=await askDialog({className:'store-editor-dialog',title:'建立商店應用',message:'設定應用資訊、指令和輸入欄位。未驗證開發者的程式會在執行前詢問使用者。',fields:[{name:'name',label:'應用 ID（英文小寫）',placeholder:'my-tool'},{name:'title',label:'顯示名稱'},{name:'icon',label:'應用圖示',required:false,value:'🧩',placeholder:'例如：🧊、🖼️、📊'},{name:'category',label:'工具類型',type:'select',value:'productivity',options:categories.slice(1).map(([value,label])=>({value,label}))},{name:'description',label:'應用說明',required:false,placeholder:'簡單描述應用功能'},{name:'preview',label:'預覽內容',type:'textarea',required:false,rows:3,placeholder:'填入創作者提供的預覽文字'},{name:'commands',label:'指令表 JSON',type:'textarea',rows:7,maxlength:6000,value:'[{"id":"run","label":"執行工具","description":"工具功能","inputs":[{"id":"url","label":"網址","type":"text","example":"https://example.com"}]}]'},{name:'source',label:'JavaScript 程式碼',type:'textarea',rows:14,maxlength:100000,value:'return { render(api, context) {\n  api.text(context.params.url || context.args || "Hello");\n} };'}],submit:'上傳應用'});
      if(!v)return;try{await api('plugins','save',v);toast('應用已上傳');dialog.close()}catch(e){toast(e.message)}
    }
    const globalSearch=dialog.querySelector('[data-global-search]');
    globalSearch.oninput=e=>{searchText=e.target.value;if(active==='search'){const box=content.querySelector('[data-search-input]');if(box)box.value=searchText;updateSearchResults()}};
    globalSearch.onkeydown=e=>{if(e.key==='Enter'){searchText=e.target.value;active='search';render();const box=content.querySelector('[data-search-input]');box?.focus();box?.setSelectionRange(searchText.length,searchText.length)}};
    render();dialog.showModal();
  }

  async function upload(){return open({page:'upload'})}
  async function manage(){
    try{const items=await api('plugins','mine');if(!items.length)return toast('你尚未上傳應用');const v=await askDialog({title:'我的商店應用',message:'選擇一個應用刪除。重新上傳相同的應用 ID 可更新內容。',fields:[{name:'id',label:'應用',type:'select',options:items.map(p=>({value:String(p.id),label:`${p.icon||'🧩'} ${p.title} · ${p.name}`}))}],submit:'繼續',secondary:'返回'});if(!v||v.action==='secondary')return;const ok=await askDialog({title:'刪除應用',message:'刪除後文件中的應用呼叫將無法執行。',submit:'刪除',danger:true});if(ok){await api('plugins','delete',{id:Number(v.id)});toast('應用已刪除')}}catch(e){toast(e.message)}
  }
  return {open,upload,manage};
})();
