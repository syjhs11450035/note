// TipTap setup, Word export, and reusable document toolbar behavior.
let TT;async function tiptap(){if(TT)return TT;const v='2.10.3',D=m=>m.default||m[Object.keys(m).find(k=>k!=='default')];
  const N=['core','starter-kit','extension-underline','extension-text-style','extension-color','extension-font-family','extension-text-align','extension-table','extension-table-row','extension-table-header','extension-table-cell','extension-link','extension-highlight'];
  const cdns=[
    {pkg:n=>`https://esm.sh/@tiptap/${n}@${v}`,pm:n=>`https://esm.sh/@tiptap/pm@${v}/${n}`},
    {pkg:n=>`https://cdn.jsdelivr.net/npm/@tiptap/${n}@${v}/+esm`,pm:n=>`https://cdn.jsdelivr.net/npm/@tiptap/pm@${v}/${n}/+esm`}
  ];let M,pst,pvw,last;
  for(const cdn of cdns){try{M=await Promise.all(N.map(n=>import(cdn.pkg(n))));[pst,pvw]=await Promise.all([import(cdn.pm('state')),import(cdn.pm('view'))]);break}catch(e){M=null;last=e}}
  if(!M)throw new Error(`編輯器套件載入失敗：請確認網路可連線到 esm.sh 或 jsDelivr。${last?.message||''}`);
  const core=M[0],{Node,Mark,Extension,nodeInputRule}=core,[,sk,ul,ts,co,ff,ta,tb,tr,th,td,lk,hl]=M.map((m,i)=>i?D(m):m);
  const FontSize=Extension.create({name:'fontSize',addGlobalAttributes(){return[{types:['textStyle'],attributes:{fontSize:{default:null,parseHTML:e=>e.style.fontSize||null,renderHTML:a=>a.fontSize?{style:`font-size:${a.fontSize}`}:{}}}}]}});
  const Comment=Mark.create({name:'comment',inclusive:false,addAttributes(){return{cid:{default:null,parseHTML:e=>e.getAttribute('data-cid'),renderHTML:a=>({'data-cid':a.cid})}}},parseHTML(){return[{tag:'mark[data-cid]'}]},renderHTML({HTMLAttributes}){return['mark',HTMLAttributes,0]}});
  const FileRef=Node.create({name:'fileRef',group:'inline',inline:true,atom:true,addAttributes(){return{id:{default:null,parseHTML:e=>e.getAttribute('data-file')},name:{default:'',parseHTML:e=>e.getAttribute('data-name')}}},parseHTML(){return[{tag:'img[data-file]'},{tag:'a[data-file]'}]},
    renderHTML({node}){const{id,name}=node.attrs,u=`./api/files.php?a=get&id=${id}`;return /\.(png|jpe?g|gif|webp)$/i.test(name||'')?['img',{src:u,'data-file':id,'data-name':name}]:['a',{href:u,'data-file':id,'data-name':name},'📎 '+name]}});
  const PluginCall=Node.create({name:'pluginCall',group:'inline',inline:true,atom:true,selectable:true,
    addAttributes(){return{owner:{default:'',parseHTML:e=>e.getAttribute('data-plugin-owner')},ownerName:{default:'',parseHTML:e=>e.getAttribute('data-plugin-owner-name')},package:{default:'',parseHTML:e=>e.getAttribute('data-plugin-name')},command:{default:'',parseHTML:e=>e.getAttribute('data-plugin-command')},args:{default:'',parseHTML:e=>e.getAttribute('data-plugin-args')},description:{default:'',parseHTML:e=>e.getAttribute('data-plugin-description')}}},
    parseHTML(){return[{tag:'span[data-book-plugin="1"]'}]},
    renderHTML({node}){const a=node.attrs,owner=String(a.owner??''),author=String(a.ownerName||owner||'未知使用者').replace(/[\[\]{}]/g,''),pkg=String(a.package??''),command=String(a.command??''),args=a.args?` ${a.args}`:'';return['span',{'data-book-plugin':'1','data-plugin-owner':owner,'data-plugin-owner-name':String(a.ownerName??''),'data-plugin-name':pkg,'data-plugin-command':command,'data-plugin-args':String(a.args??''),'data-plugin-description':String(a.description??''),title:`{${owner}/${pkg},${command}${args}}[${a.description||''}]`},`JS · ${author}/${pkg} · ${command}`]},
    addInputRules(){return[nodeInputRule({find:/\{(\d+)\/([a-z][a-z0-9_-]{1,39}),([a-z][a-z0-9_-]{0,31})(?: ([^{}\[\]]{0,2000}))?\}\[([^\]\r\n]{0,200})\]$/,type:this.type,getAttributes:m=>({owner:m[1],ownerName:'',package:m[2],command:m[3],args:m[4]||'',description:m[5]||''})})]},
    addNodeView(){return({node})=>{const dom=document.createElement('span');dom.className='plugin-call';dom.contentEditable='false';let current=node,embed;const render=()=>{embed?.destroy();dom.replaceChildren();embed=Book.createPluginEmbed?Book.createPluginEmbed(current.attrs):null;if(embed)dom.append(embed.element);else dom.textContent=`JS · ${current.attrs.package}/${current.attrs.command}`};render();return{dom,update(next){if(next.type!==node.type)return false;if(current.eq(next))return true;current=next;render();return true},destroy(){embed?.destroy()}}}}});
  const Pages=Extension.create({name:'pages',addProseMirrorPlugins(){const key=new pst.PluginKey('pages'),mm=96/25.4,M=25.4*mm,P=(297-2*25.4)*mm,gap=24,stride=P+2*M+gap;
    const sp=h=>{const e=document.createElement('div');e.className='pg-spacer';e.contentEditable='false';e.style.height=h+'px';e.appendChild(document.createElement('i'));return e};
    return[new pst.Plugin({key,state:{init:()=>pvw.DecorationSet.empty,apply(tr,o){const m=tr.getMeta(key);return m?pvw.DecorationSet.create(tr.doc,m.map(b=>pvw.Decoration.widget(b.pos,()=>sp(b.h),{side:-1,key:'pg'+b.pos+'_'+b.h}))):o.map(tr.mapping,tr.doc)}},
      props:{decorations:s=>key.getState(s)},
      view(v){let raf=0,last='[]';const run=()=>{raf=0;let sum=0,added=0,i=0,pos=0,end=0;const br=[];
        for(const el of v.dom.children){if(el.classList.contains('pg-spacer')){sum+=el.offsetHeight;continue}
          const h=el.offsetHeight+10,virt=el.offsetTop-sum+added,pg=Math.floor(virt/stride);
          if(virt>pg*stride+0.5&&virt+h>pg*stride+P&&h<=P){const d=Math.round((pg+1)*stride-virt);br.push({pos,h:d});added+=d}
          end=el.offsetTop-sum+added+h;const n=v.state.doc.maybeChild(i++);if(!n)break;pos+=n.nodeSize}
        const pc=Math.max(1,Math.floor(Math.max(0,end-10)/stride)+1);const box=v.dom.parentElement;if(box)box.style.minHeight=((pc-1)*stride+297*mm)+'px';
        const j=JSON.stringify(br);if(j!==last){last=j;v.dispatch(v.state.tr.setMeta(key,br))}};
        const q=()=>{raf||(raf=requestAnimationFrame(run))};q();addEventListener('resize',q);return{update:q,destroy(){removeEventListener('resize',q)}}}})]}});
  return TT={core,x:[Pages,sk,ul,ts,co,ff,ta.configure({types:['heading','paragraph']}),tb,tr,th,td,lk.configure({openOnClick:false}),hl.configure({multicolor:false}),FontSize,Comment,FileRef,PluginCall]}}
async function exportDocx(ed,title){let X;try{X=await import('https://esm.sh/docx@8.5.0')}catch(e){X=await import('https://cdn.jsdelivr.net/npm/docx@8.5.0/+esm')}const{Document,Packer,Paragraph,TextRun,HeadingLevel,AlignmentType,Table,TableRow,TableCell,WidthType,ExternalHyperlink,BorderStyle}=X;
  const AL={left:AlignmentType.LEFT,center:AlignmentType.CENTER,right:AlignmentType.RIGHT,justify:AlignmentType.JUSTIFIED};
  const run=n=>{if(n.type==='hardBreak')return new TextRun({break:1});if(n.type==='fileRef')return new TextRun('📎 '+n.attrs.name);
    const o={text:n.text||''};let link;for(const m of n.marks||[]){const a=m.attrs||{};
      if(m.type==='bold')o.bold=true;if(m.type==='italic')o.italics=true;if(m.type==='underline')o.underline={};if(m.type==='strike')o.strike=true;if(m.type==='code')o.font='Courier New';if(m.type==='link')link=a.href;
      if(m.type==='textStyle'){if(/^#[0-9a-f]{6}$/i.test(a.color||''))o.color=a.color.slice(1);if(a.fontSize)o.size=Math.round(parseFloat(a.fontSize)*1.5);if(a.fontFamily)o.font=String(a.fontFamily).split(',')[0].replace(/["']/g,'').trim()}}
    const r=new TextRun(o);return link?new ExternalHyperlink({link,children:[r]}):r};
  const kids=n=>(n.content||[]).map(run);
  const blk=(n,d=0)=>{switch(n.type){
    case 'paragraph':return[new Paragraph({children:kids(n),alignment:AL[n.attrs?.textAlign],indent:d?{left:720*d}:undefined})];
    case 'heading':return[new Paragraph({heading:HeadingLevel['HEADING_'+n.attrs.level],children:kids(n),alignment:AL[n.attrs?.textAlign]})];
    case 'bulletList':case 'orderedList':return n.content.flatMap((li,i)=>li.content.flatMap((c,j)=>c.type==='paragraph'?[new Paragraph({children:[...(n.type==='orderedList'&&j===0?[new TextRun((i+1)+'. ')]:[]),...kids(c)],bullet:n.type==='bulletList'?{level:Math.min(d,8)}:undefined,indent:n.type==='orderedList'?{left:720*(d+1)}:undefined})]:blk(c,d+1)));
    case 'blockquote':return n.content.flatMap(c=>blk(c,d+1));
    case 'codeBlock':return(n.content?.[0]?.text||'').split('\n').map(t=>new Paragraph({children:[new TextRun({text:t,font:'Courier New'})]}));
    case 'horizontalRule':return[new Paragraph({border:{bottom:{style:BorderStyle.SINGLE,size:6,color:'999999',space:1}}})];
    case 'table':return[new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:n.content.map(r=>new TableRow({children:r.content.map(c=>new TableCell({columnSpan:c.attrs.colspan||1,children:c.content.flatMap(x=>blk(x))}))}))})];
    default:return[]}};
  const doc=new Document({sections:[{children:[new Paragraph({heading:HeadingLevel.TITLE,children:[new TextRun(title)]}),...(ed.getJSON().content||[]).flatMap(n=>blk(n))]}]});
  const a=document.createElement('a');a.href=URL.createObjectURL(await Packer.toBlob(doc));a.download=title+'.docx';a.click()}
function docHeader(box,K,TABS,TB,st){
  const icons={open:'folder_open',save:'save',share:'share',dx:'download',view:'visibility',pview:'article',print:'print',undo:'undo',redo:'redo',cut:'content_cut',copy:'content_copy',sel:'select_all',clr:'format_clear',painter:'format_paint',findreplace:'find_in_page',zin:'zoom_in',zout:'zoom_out',z100:'center_focus_strong',cpanel:'comment',hide:'visibility_off',tbl:'table',tr:'table_rows',tc:'view_column',td:'delete',hr:'horizontal_rule',link:'link',cm:'add_comment',fi:'attach_file',mi:'upload_file',spell:'spellcheck',stats:'query_stats',b:'format_bold',i:'format_italic',u:'format_underlined',s:'strikethrough_s',hl:'format_ink_highlighter','plugin-upload':'upload_file','plugin-mine':'code','plugin-store':'store','plugin-home':'star','plugin-latest':'schedule','plugin-hot':'trending_up','plugin-search':'search','plugin-developers':'group','plugin-categories':'apps','plugin-insert':'extension',p:'format_paragraph',h1:'looks_one',h2:'looks_two',h3:'looks_3',al:'format_align_left',ac:'format_align_center',ar:'format_align_right',aj:'format_align_justify',ul:'format_list_bulleted',ol:'format_list_numbered',q:'format_quote',code:'code'};
  const command=id=>{const k=K[id];if(!k)return'';const name=k[0],symbol=icons[id]||'extension';return`<button type="button" class="btn" data-c="${id}" data-tip="${esc(name)}" title="${esc(name)}${k[2]?' · '+esc(k[2]):''}" aria-label="${esc(name)}" ${k[3]?'data-e':''}>${mi(symbol)}</button>`};
  const render=name=>(TB[name]||[]).map(x=>x==='BR'?'<span class="tb-break" aria-hidden="true"></span>':x==='|'?'':typeof x==='string'&&x.startsWith('@')?x.slice(1):command(x)).join('');
  box.innerHTML=`<div class="hd"><div class="ah"><nav class="mm ribbon-tabs" role="tablist" aria-label="文件功能區">${TABS.map(([n],i)=>`<button type="button" role="tab" class="mb" data-tab="${i}" aria-selected="false">${esc(n)}</button>`).join('')}</nav><div class="ms"><select id="md" aria-label="編輯模式"><option value="edit">✎ 編輯</option><option value="view">👁 檢視</option></select> <button type="button" class="btn" data-c="hide" aria-label="隱藏功能區" aria-pressed="false">${mi('expand_less')}</button></div></div><div class="tbw"><div class="tbr" role="toolbar" aria-label="編輯（常用）" id="tbr"></div></div></div>`;
  const tabs=[...box.querySelectorAll('[data-tab]')],tbr=box.querySelector('#tbr');let active=0;
  const refresh=()=>{box.querySelectorAll('[data-e]').forEach(b=>b.disabled=!st.edit());['ff','fz','co','zs'].forEach(i=>{const e=box.querySelector('#'+i);e&&(e.disabled=!st.edit()&&i!=='zs')});const mode=box.querySelector('#md');if(mode)mode.value=st.edit()?'edit':'view'};
  const select=i=>{active=(i+tabs.length)%tabs.length;tabs.forEach((b,n)=>b.setAttribute('aria-selected',String(n===active)));const name=TABS[active][0];tbr.setAttribute('aria-label',name+'功能');tbr.innerHTML=render(name);refresh();box.dispatchEvent(new CustomEvent('ribbon:panel',{detail:{name}}))};
  tabs.forEach((b,i)=>{b.onclick=()=>select(i);b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();select(e.key==='Home'?0:e.key==='End'?tabs.length-1:active+(e.key==='ArrowRight'?1:-1));tabs[active].focus()}});
  box.onclick=e=>{const tab=e.target.closest('[data-tab]');if(tab)return;const b=e.target.closest('[data-c]');if(b&&!b.disabled){const cmd=K[b.dataset.c]?.[1];cmd&&cmd(b)}};
  tbr.onkeydown=e=>{if(!['ArrowRight','ArrowLeft'].includes(e.key)||/SELECT|INPUT/.test(e.target.tagName))return;const els=[...tbr.querySelectorAll('button:not([hidden]):not([disabled])')],x=els.indexOf(e.target);if(x<0)return;e.preventDefault();els[(x+(e.key==='ArrowRight'?1:-1)+els.length)%els.length].focus()};
  box.querySelector('#md').onchange=e=>st.setMode(e.target.value==='edit');
  select(Math.max(0,TABS.findIndex(([n])=>n==='常用')));return{refresh,select};
}
