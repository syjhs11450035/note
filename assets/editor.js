// Document editing UI and commands.
const EDIT_COLORS=[['黑','#202124'],['白','#ffffff'],['紅','#d93025'],['橙','#f29900'],['黃','#fbbc04'],['綠','#188038'],['藍','#1a73e8'],['紫','#9334e6'],['灰','#80868b']];
const colorSwatches=()=>EDIT_COLORS.map(([name,color])=>`<button type="button" class="color-swatch" data-swatch="${color}" aria-label="${name}" title="${name}" style="background:${color}"></button>`).join('');
function plainDoc(g,el,error){
  $('#share-status')?.remove();
  const ro=g.role==='viewer';let ver=g.ver,timer=0;
  el.innerHTML=`<div class="plain-head"><span class="plain-cause"></span><button class="btn" id="plain-retry">重新載入完整編輯器</button></div>
    <div class="plain-toolbar" role="toolbar" aria-label="基本文字格式">${ro?'':`<button class="btn" data-cmd="bold" title="粗體">B</button><button class="btn" data-cmd="italic" title="斜體"><i>I</i></button><button class="btn" data-cmd="underline" title="底線"><u>U</u></button><button class="btn" data-hl title="螢光筆">🖍</button><select data-block aria-label="段落樣式"><option value="p">內文</option><option value="h1">標題 1</option><option value="h2">標題 2</option><option value="h3">標題 3</option><option value="blockquote">引用</option></select><button class="btn" data-cmd="insertUnorderedList" title="項目符號清單">清單</button><button class="btn" data-cmd="insertOrderedList" title="編號清單">編號</button><select data-font aria-label="字型"><option value="">預設字型</option><option>Arial</option><option>Microsoft JhengHei</option><option>Georgia</option><option>monospace</option></select><span class="color-picker"><input type="color" data-color aria-label="文字顏色" title="文字顏色">${colorSwatches()}</span>`}</div>
    <div class="plain-desk"><div id="plain-ed" class="plain-doc" ${ro?'':'contenteditable="true" spellcheck="true"'}></div></div>`;
  const doc=$('#plain-ed'),st=$('#st'),cause=$('.plain-cause');doc.innerHTML=g.data||'<p></p>';cause.textContent=error?.message?'完整編輯器無法連線，已切換本機精簡模式。':'本機精簡模式';cause.title=error?.message||'';st.textContent=ro?'唯讀':'精簡編輯器';st.dataset.state=ro?'readonly':'saved';
  const status=(s,state)=>{st.textContent=s;st.dataset.state=state};
  const save=async()=>{status('儲存中…','saving');try{ver=(await api('nodes','save',{id:g.node.id,data:doc.innerHTML,ver})).ver;status('已儲存','saved')}catch(x){status(x.message,'error')}};
  const schedule=()=>{status('未儲存…','pending');clearTimeout(timer);timer=setTimeout(save,1000)};
  doc.addEventListener('input',schedule);
  el.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{doc.focus();document.execCommand(b.dataset.cmd,false,null);schedule()});
  el.querySelector('[data-block]')?.addEventListener('change',ev=>{doc.focus();document.execCommand('formatBlock',false,ev.target.value);schedule()});
  el.querySelector('[data-font]')?.addEventListener('change',ev=>{if(ev.target.value){doc.focus();document.execCommand('fontName',false,ev.target.value);schedule()}});
  el.querySelector('[data-color]')?.addEventListener('input',ev=>{doc.focus();document.execCommand('foreColor',false,ev.target.value);schedule()});
  el.querySelectorAll('[data-swatch]').forEach(b=>b.onclick=()=>{doc.focus();document.execCommand('foreColor',false,b.dataset.swatch);schedule()});
  el.querySelector('[data-hl]')?.addEventListener('click',()=>{doc.focus();document.execCommand('hiliteColor',false,'#ffff00');schedule()});
  $('#plain-retry').onclick=()=>Book.types.doc.open(g,el);
}
Book.types.doc={icon:'📝',label:'文件',async open(g,el){const ro=g.role==='viewer';let ver=g.ver,T,Z=1,paint=null,edit=!ro;el.innerHTML='<div class="sm">載入編輯器…</div>';
  try{T=await tiptap()}catch(e){plainDoc(g,el,e);return}
  const F=[['預設',''],['微軟正黑體','Microsoft JhengHei'],['標楷體','DFKai-SB, BiauKai'],['明體','PMingLiU, serif'],['等寬','Courier New, monospace']],S=[12,14,16,18,20,24,28,32,40],ZL=Array.from({length:18},(_,i)=>(i+3)*10);
  el.innerHTML=`<div id="hd"></div><div class="dwrap"><div class="desk"><div class="zoomer"><div class="doc" id="ed"></div></div></div><aside id="cmt" class="cmt"></aside></div><input type="file" id="fi" hidden><input type="file" id="mi" accept=".md,.txt" hidden>
  `;
  const st=$('#st'),status=(text,state)=>{st.textContent=text;st.dataset.state=state},save=debounce(async()=>{status('儲存中…','saving');try{ver=(await api('nodes','save',{id:g.node.id,data:ed.getHTML(),ver})).ver;status('已儲存','saved')}catch(x){status(x.message,'error')}},1200);
  const ed=new T.core.Editor({element:$('#ed'),editable:edit,content:g.data||'<p></p>',extensions:[...T.x,...(Book.docExt||[])],
    editorProps:{handlePaste(v,e){const t=e.clipboardData.getData('text/plain'),m=t.trim().match(/^\{(\d+)\/([a-z][a-z0-9_-]{1,39}),([a-z][a-z0-9_-]{0,31})(?: ([^{}\[\]]{0,2000}))?\}\[([^\]\r\n]{0,200})\]$/);if(m){ed.commands.insertContent({type:'pluginCall',attrs:{owner:m[1],package:m[2],command:m[3],args:m[4]||'',description:m[5]||''}});return true}if(!e.clipboardData.getData('text/html')&&/^(#{1,3} |[-*] |\d+\. |> |```)|\*\*[^*]+\*\*|\[\[file:/m.test(t)){ed.commands.insertContent(md2html(t));return true}return false}},
    onUpdate(){status('未儲存…','pending');save()}});
  Book.emit('doc.ready',{ed,g,el});
  const c=()=>ed.chain().focus(),dd=$('#ed'),zm=$('.zoomer'),desk=$('.desk'),pageW=793.7,fitMax=()=>Math.max(.3,Math.min(2,(desk.clientWidth-24)/pageW));
  const applyZ=()=>{Z=Math.min(Z,fitMax());dd.style.transform=`scale(${Z})`;zm.style.width=pageW*Z+'px';zm.style.height=dd.offsetHeight*Z+'px';const z=$('#zs');if(z)z.value=String(Math.round(Z*100))};
  const zoom=v=>{Z=Math.min(2,Math.max(.3,Math.round(v*10)/10));applyZ()};
  const pageObserver=new ResizeObserver(applyZ);pageObserver.observe(dd);pageObserver.observe(desk);applyZ();
  ed.view.dom.addEventListener('mouseup',()=>{if(!paint)return;const{from,to,empty}=ed.state.selection;if(empty)return;const m=paint;paint=null;c().command(({tr})=>{m.forEach(x=>tr.addMark(from,to,x));return true}).run()});
  async function cmts(){const l=await api('comments','list',null,'&node='+g.node.id);
    $('#cmt').innerHTML=l.length?l.map(x=>`<div class="cmi ${x.resolved?'rs':''}"><b>${esc(x.name)}</b> <span class="sm">${esc(x.created_at)}</span><div>${esc(x.body)}</div><div><button data-l="${x.id}">定位</button>${!ro?`<button data-r="${x.id}">${x.resolved?'重新開啟':'解決'}</button><button data-d="${x.id}">刪除</button>`:''}</div></div>`).join(''):'<div class="sm">尚無註解</div>';
    $('#cmt').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{let a=1e9,z=0;ed.state.doc.descendants((n,p)=>{if(n.marks.some(m=>m.type.name==='comment'&&m.attrs.cid==b.dataset.l)){a=Math.min(a,p);z=Math.max(z,p+n.nodeSize)}});z?c().setTextSelection({from:a,to:z}).run():toast('找不到對應的文字')});
    $('#cmt').querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{try{await api('comments','resolve',{id:b.dataset.r});cmts()}catch(x){toast(x.message)}});
    $('#cmt').querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{const ok=await askDialog({title:'刪除註解',message:'刪除後無法復原。',submit:'刪除',danger:true});if(!ok)return;try{await api('comments','delete',{id:b.dataset.d});
      c().command(({tr,state})=>{state.doc.descendants((n,p)=>n.marks.forEach(m=>{if(m.type.name==='comment'&&m.attrs.cid==b.dataset.d)tr.removeMark(p,p+n.nodeSize,m)}));return true}).run();cmts()}catch(x){toast(x.message)}})}
  if(g.node.id)cmts().catch(x=>toast(x.message));
  function shareHref(path){
    if(typeof path!=='string'||!/^\/\d+\/[a-zA-Z0-9_-]{4,24}\/?$/.test(path))throw new Error('分享連結格式無效，請重新建立');
    const basePath=new URL(document.baseURI).pathname;
    const base=basePath.endsWith('/')?basePath:`${basePath}/`;
    return new URL(base+path.replace(/^\/+/,''),location.origin).href;
  }
  function showShareLink(url){
    const dialog=document.createElement('dialog');dialog.className='app-dialog share-result-dialog';
    dialog.innerHTML=`<div class="share-result"><header><div><span class="share-result-mark">✓</span><div><span class="store-kicker">分享連結已準備好</span><h2>複製連結並分享</h2></div></div><button type="button" class="icon-btn" data-close aria-label="關閉">×</button></header><p>收件者可依此文件的分享權限檢視內容；附件不會公開。</p><label class="share-link-field"><span>分享網址</span><input type="text" value="${esc(url)}" readonly data-share-url></label><div class="share-copy-status" role="status" aria-live="polite" data-copy-status>按下「複製連結」即可複製；也可以選取網址手動複製。</div><footer><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">開啟連結</a><button type="button" class="btn pri" data-copy-link>${mi('content_copy')}複製連結</button></footer></div>`;
    document.body.append(dialog);
    const input=dialog.querySelector('[data-share-url]'),status=dialog.querySelector('[data-copy-status]');
    const close=()=>dialog.close();dialog.querySelector('[data-close]').onclick=close;
    dialog.addEventListener('close',()=>dialog.remove());
    dialog.querySelector('[data-copy-link]').onclick=async()=>{
      let copied=false;
      try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard API unavailable');await navigator.clipboard.writeText(url);copied=true}catch{}
      if(!copied){input.focus();input.select();try{copied=document.execCommand('copy')}catch{copied=false}}
      if(copied){status.textContent='已複製到剪貼簿';toast('分享連結已複製')}
      else{input.focus();input.select();status.textContent='瀏覽器未允許自動複製，網址已選取；請按 Ctrl+C 或長按複製。';toast('網址已選取，請手動複製')}
    };
    dialog.showModal();
  }
  async function manageShares(){
    try{
      const links=await api('shares','list',null,'&node='+g.node.id);if(!links.length)return toast('目前沒有分享連結');
      const accessName={members:'工作區成員',selected:'指定帳號',public:'任何持有連結者'};
      const v=await askDialog({title:'管理分享連結',message:'選擇連結後可複製，或選擇「撤銷連結」將它停用。',fields:[{name:'key',label:'分享連結',type:'select',options:links.map((x,i)=>({value:String(i),label:`/${x.user_id}/${x.code} · ${accessName[x.access]||x.access}`}))}],submit:'顯示連結',secondary:'撤銷連結'});
      if(!v)return;const item=links[Number(v.key)];if(!item)return;
      if(v.action==='secondary'){
        const ok=await askDialog({title:'撤銷分享連結',message:`撤銷 /${item.user_id}/${item.code} 後，持有此連結的人將無法再檢視文件。`,submit:'確認撤銷',danger:true});
        if(!ok)return;await api('shares','revoke',{code:item.code,owner:item.user_id});toast('分享連結已撤銷');return;
      }
      showShareLink(shareHref(`/${item.user_id}/${item.code}`));
    }catch(x){toast(x.message)}
  }
  const pluginInsert=async item=>{if(!edit)return toast('請先切換到編輯模式');c().insertContent({type:'pluginCall',attrs:{owner:item.owner,ownerName:item.ownerName,package:item.package,command:item.command,args:item.args,description:item.description}}).run()};
  const pluginStore=(page='recommended',query='')=>Book.Store.open({page,query,insert:pluginInsert,editable:edit});
  const pluginUpload=()=>Book.Store.upload();
  const myPlugins=()=>Book.Store.manage();
  const K={ // 命令表：[名稱, 執行, 快捷鍵, 需要可編輯]
    undo:['復原',()=>c().undo().run(),'Ctrl+Z',1],redo:['重做',()=>c().redo().run(),'Ctrl+Y',1],print:['列印',()=>window.print(),'Ctrl+P'],
    spell:['拼字檢查',()=>{const d=ed.view.dom;d.spellcheck=!d.spellcheck;toast('拼字檢查：'+(d.spellcheck?'開':'關'))}],
    painter:['格式複製',()=>{paint=ed.state.storedMarks||ed.state.selection.$from.marks();toast('請選取要套用格式的文字')},'',1],
    cut:['剪下',()=>{ed.view.focus();document.execCommand('cut')},'Ctrl+X',1],copy:['複製',()=>{ed.view.focus();document.execCommand('copy')},'Ctrl+C'],sel:['全選',()=>c().selectAll().run(),'Ctrl+A'],clr:['清除格式',()=>c().unsetAllMarks().clearNodes().run(),'',1],
    zin:['放大',()=>zoom(Z+.1)],zout:['縮小',()=>zoom(Z-.1)],z100:['縮放 100%',()=>zoom(1)],cpanel:['顯示／隱藏註解面板',()=>$('.dwrap').classList.toggle('nocm')],
    hide:['隱藏功能區',()=>{const h=$('#hd .hd'),s=h.classList.toggle('slim');$('#hd').querySelectorAll('[data-c=hide]').forEach(b=>{b.setAttribute('aria-pressed',String(s));const i=b.querySelector('.msym');i&&(i.textContent=s?'expand_more':'expand_less')})},'Ctrl+Shift+F'],
    open:['返回文件清單',()=>{location.hash=`#/w/${g.node.workspace_id}${g.node.parent_id?'/f/'+g.node.parent_id:''}`}],dx:['匯出 Word（.docx）',()=>exportDocx(ed,g.node.name).catch(x=>toast('匯出失敗：'+x.message))],save:['儲存',async()=>{await save.flush();if(st.dataset.state!=='error')toast('已儲存')},'Ctrl+S',1],share:['分享文件',async()=>{const v=await askDialog({title:'分享文件',message:'建立後會顯示分享網址，你可以按「複製連結」再複製。任何持有連結者可免登入閱讀文件；附件不會公開。',fields:[{name:'access',label:'誰可以檢視',type:'select',value:'members',options:[{value:'members',label:'工作區成員（需登入）'},{value:'selected',label:'指定已註冊帳號（需登入）'},{value:'public',label:'任何持有連結者（免登入）'}]},{name:'emails',label:'指定帳號 Email（多個請用逗號或換行分開）',type:'textarea',required:false},{name:'code',label:'自訂短碼（留空則產生 4 碼）',required:false,placeholder:'4–24 個字元'}],submit:'建立分享連結',secondary:'管理既有連結'});if(!v)return;if(v.action==='secondary')return manageShares();try{const j=await api('shares','create',{node:g.node.id,access:v.access,emails:v.emails,code:v.code});showShareLink(shareHref(j.url))}catch(e){toast(e.message)}},'',1],view:['排版檢視',()=>window.open(`api/view.php?id=${g.node.id}&layout=article`)],pview:['列印版',()=>window.open(`api/view.php?id=${g.node.id}&layout=print`)],
    b:['粗體',()=>c().toggleBold().run(),'Ctrl+B',1],i:['斜體',()=>c().toggleItalic().run(),'Ctrl+I',1],u:['底線',()=>c().toggleUnderline().run(),'Ctrl+U',1],s:['刪除線',()=>c().toggleStrike().run(),'',1],hl:['螢光筆',()=>c().toggleHighlight().run(),'',1],
    p:['內文',()=>c().setParagraph().run(),'',1],h1:['標題 1',()=>c().toggleHeading({level:1}).run(),'',1],h2:['標題 2',()=>c().toggleHeading({level:2}).run(),'',1],h3:['標題 3',()=>c().toggleHeading({level:3}).run(),'',1],
    al:['靠左對齊',()=>c().setTextAlign('left').run(),'',1],ac:['置中對齊',()=>c().setTextAlign('center').run(),'',1],ar:['靠右對齊',()=>c().setTextAlign('right').run(),'',1],aj:['左右對齊',()=>c().setTextAlign('justify').run(),'',1],
    ul:['項目符號清單',()=>c().toggleBulletList().run(),'',1],ol:['編號清單',()=>c().toggleOrderedList().run(),'',1],q:['引用',()=>c().toggleBlockquote().run(),'',1],code:['程式碼區塊',()=>c().toggleCodeBlock().run(),'',1],hr:['分隔線',()=>c().setHorizontalRule().run(),'',1],
    link:['連結',async()=>{const v=await askDialog({title:'插入連結',fields:[{name:'url',label:'網址',type:'url',placeholder:'https://example.com',required:false}],submit:'套用連結',secondary:'移除連結'});if(!v)return;if(v.action==='secondary'||!v.url)return c().unsetLink().run();if(!/^https?:\/\//i.test(v.url))return toast('只接受 http(s) 網址');c().setLink({href:v.url}).run()},'',1],
    tbl:['插入表格',()=>c().insertTable({rows:3,cols:3,withHeaderRow:true}).run(),'',1],tr:['表格：加一列',()=>c().addRowAfter().run(),'',1],tc:['表格：加一欄',()=>c().addColumnAfter().run(),'',1],td:['刪除表格',()=>c().deleteTable().run(),'',1],
    cm:['註解',async()=>{if(ed.state.selection.empty)return toast('請先選取要註解的文字');const v=await askDialog({title:'新增註解',fields:[{name:'body',label:'註解內容',type:'textarea',maxlength:1000}],submit:'新增註解'});if(!v)return;try{const j=await api('comments','add',{node:g.node.id,body:v.body});c().setMark('comment',{cid:String(j.id)}).run();cmts()}catch(x){toast(x.message)}},'',1],
    fi:['插入附件',()=>$('#fi').click(),'',1],mi:['匯入 Markdown 檔',()=>$('#mi').click(),'',1],
    stats:['字數統計',()=>{const t=ed.state.doc.textContent;toast(`字元 ${t.replace(/\s/g,'').length}，字詞 ${(t.match(/[\u4e00-\u9fff]|[A-Za-z0-9]+/g)||[]).length}`)}],
    findreplace:['尋找與取代',async()=>{const v=await askDialog({title:'尋找與取代',fields:[{name:'find',label:'尋找文字',maxlength:500},{name:'replace',label:'取代為',maxlength:500,required:false}],submit:'全部取代',secondary:'尋找'});if(!v)return;if(!v.find)return toast('請輸入要尋找的文字');const found=[];ed.state.doc.descendants((n,pos)=>{if(!n.isText||!n.text)return;let at=0;while((at=n.text.indexOf(v.find,at))!==-1){found.push({from:pos+at,to:pos+at+v.find.length});at+=v.find.length}});if(!found.length)return toast('找不到符合的文字');if(v.action==='secondary'){const p=found.find(x=>x.from>=ed.state.selection.to)||found[0];c().setTextSelection({from:p.from,to:p.to}).run();return toast(`找到 ${found.length} 處`)}const tr=ed.state.tr;[...found].reverse().forEach(p=>tr.insertText(v.replace||'',p.from,p.to));ed.view.dispatch(tr);toast(`已取代 ${found.length} 處`)},'',1],
    'plugin-upload':['上傳',pluginUpload], 'plugin-mine':['我的套件',myPlugins], 'plugin-home':['推薦',()=>pluginStore('recommended')], 'plugin-latest':['最新',()=>pluginStore('latest')], 'plugin-hot':['熱榜',()=>pluginStore('hot')], 'plugin-search':['搜尋',()=>pluginStore('search')], 'plugin-developers':['開發者作品',()=>pluginStore('developers')], 'plugin-categories':['所有應用',()=>pluginStore('all')], 'plugin-store':['套件商店',()=>pluginStore('recommended')], 'plugin-insert':['插入套件呼叫',()=>pluginStore('recommended'),'',1]};
  const ext=Book.menuExt||[];ext.forEach((e,i)=>K['x'+i]=[e[0],()=>e[1]({ed,g,el})]);
  $('#share-status')?.addEventListener('click',()=>K.share[1]());
  const MENUS=[['檔案',['open','save','share','dx','print']],['常用',['undo','redo','cut','copy','sel','clr','painter','findreplace','b','i','u','s','hl','h1','h2','h3','p','al','ac','ar','aj','ul','ol','q','code']],
    ['應用',['plugin-home','plugin-latest','plugin-hot','plugin-search','plugin-developers','plugin-categories','plugin-insert','plugin-mine','plugin-upload']],['插入',['tbl','tr','tc','td','hr','link','fi','mi']],['自訂',[...ext.map((_,i)=>'x'+i),'plugin-mine','plugin-upload']],['校閱',['spell','cm','stats']],['檢視',['view','pview','zin','zout','z100','cpanel','hide']]];
  const TB={
    '檔案':['open','save','share','dx','print'],
    '常用':['undo','redo','cut','copy','sel','clr','painter','findreplace',`@<select id="ff" aria-label="字型">${F.map(f=>`<option value="${f[1]}">${f[0]}</option>`).join('')}</select>`,`@<select id="fz" aria-label="字型大小"><option value="">字級</option>${S.map(z=>`<option>${z}</option>`).join('')}</select>`,`@<span class="color-picker"><input type="color" id="co" value="#000000" aria-label="文字顏色" title="文字顏色"> <span class="color-swatches">${colorSwatches()}</span></span>`,'BR','b','i','u','s','hl','h1','h2','h3','p','al','ac','ar','aj','ul','ol','q','code'],
    '插入':['tbl','tr','tc','td','|','hr','link','fi','mi','plugin-insert'],
    '應用':['plugin-home','plugin-latest','plugin-hot','plugin-search','plugin-developers','plugin-categories','plugin-insert','plugin-mine','plugin-upload'],
    '自訂':[...(ext.length?ext.map((_,i)=>'x'+i):[]),'plugin-mine','plugin-upload',...(ext.length?[]:['@<span class="sm extension-empty">自訂命令會顯示在這裡。</span>'])],
    '校閱':['spell','cm','stats'],
    '檢視':['view','pview','|',`@<select id="zs" aria-label="縮放比例">${ZL.map(z=>`<option ${z===100?'selected':''}>${z}</option>`).join('')}</select>`,'zin','zout','z100','|','cpanel','hide']
  };
  const hd=docHeader($('#hd'),K,MENUS,TB,{edit:()=>edit,setMode:v=>{edit=v&&!ro;ed.setEditable(edit);hd.refresh()}});
  $('#hd').addEventListener('ribbon:panel',()=>{const z=$('#zs');if(z)z.value=String(Math.round(Z*100))});
  addEventListener('keydown',e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==='f'&&$('#hd')){e.preventDefault();K.hide[1]()}});
  $('#tbr').onchange=e=>{if(e.target.id==='zs')zoom(e.target.value/100);else if(e.target.id==='ff')e.target.value?c().setFontFamily(e.target.value).run():c().unsetFontFamily().run();else if(e.target.id==='fz'&&e.target.value)c().setMark('textStyle',{fontSize:e.target.value+'px'}).run()};
  $('#tbr').oninput=e=>{if(e.target.id==='co')c().setColor(e.target.value).run()};
  $('#tbr').addEventListener('click',e=>{const sw=e.target.closest('[data-swatch]');if(sw){$('#co').value=sw.dataset.swatch;c().setColor(sw.dataset.swatch).run()}});
  $('#fi').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>1048576)return toast('附件不可超過 1 MB');const r=new FileReader();
    r.onload=async()=>{try{const j=await api('files','upload',{node:g.node.id,name:f.name,data:r.result.split(',')[1]});c().insertContent({type:'fileRef',attrs:{id:String(j.id),name:j.name}}).run()}catch(x){toast(x.message)}};r.readAsDataURL(f)};
  $('#mi').onchange=async e=>{const f=e.target.files[0];e.target.value='';f&&c().insertContent(md2html(await f.text())).run()}}};
