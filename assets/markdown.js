// Convert the Markdown subset used by paste and file import into safe HTML.
const md2html=s=>{s=String(s??'');const il=x=>esc(x).replace(/\[\[file:(\d+)\|([^\]]*)\]\]/g,'<a data-file="$1" data-name="$2" href="./api/files.php?a=get&amp;id=$1">📎 $2</a>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<i>$1</i>').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2">$1</a>');
  let o='',L=s.replace(/\r/g,'').split('\n'),i=0,ls=null;const cl=()=>{if(ls){o+=`</${ls}>`;ls=null}};
  while(i<L.length){let l=L[i++],m;
    if(/^```/.test(l)){cl();let c=[];while(i<L.length&&!/^```/.test(L[i]))c.push(L[i++]);i++;o+='<pre><code>'+esc(c.join('\n'))+'</code></pre>';continue}
    if(m=l.match(/^(#{1,3}) (.*)/)){cl();o+=`<h${m[1].length}>${il(m[2])}</h${m[1].length}>`;continue}
    if(m=l.match(/^[-*] (.*)/)){if(ls!=='ul'){cl();o+='<ul>';ls='ul'}o+=`<li><p>${il(m[1])}</p></li>`;continue}
    if(m=l.match(/^\d+\. (.*)/)){if(ls!=='ol'){cl();o+='<ol>';ls='ol'}o+=`<li><p>${il(m[1])}</p></li>`;continue}
    cl();if(m=l.match(/^> ?(.*)/)){o+=`<blockquote><p>${il(m[1])}</p></blockquote>`;continue}
    if(/^---+$/.test(l)){o+='<hr>';continue}if(l.trim())o+=`<p>${il(l)}</p>`}
  cl();return o};
