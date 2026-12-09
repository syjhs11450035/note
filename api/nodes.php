<?php require __DIR__.'/../app/lib.php';$u=need();csrf();$a=$_GET['a']??'';$b=body();
const TYPES=['folder','doc','board','todo'];
switch($a){
case 'list':
  $ws=(int)($_GET['ws']??0);ws_need($ws,$u);$p=($_GET['parent']??'')!==''?(int)$_GET['parent']:null;$path=[];
  for($c=$p;$c;){$n=q('SELECT id,name,parent_id,workspace_id FROM nodes WHERE id=? AND deleted_at IS NULL',[$c])->fetch();
    if(!$n||$n['workspace_id']!=$ws)fail('找不到資料夾',404);array_unshift($path,['id'=>$n['id'],'name'=>$n['name']]);$c=$n['parent_id'];}
  out(['path'=>$path,'items'=>q("SELECT id,type,name FROM nodes WHERE workspace_id=? AND parent_id IS ? AND deleted_at IS NULL ORDER BY (type!='folder'),name",[$ws,$p])->fetchAll()]);
case 'create':
  $ws=(int)($b['ws']??0);ws_need($ws,$u,true);$p=!empty($b['parent'])?(int)$b['parent']:null;$t=$b['type']??'folder';$name=trim($b['name']??'');
  if(!in_array($t,TYPES))fail('類型無效');if($name===''||mb_strlen($name)>160)fail('名稱需為 1–160 字');
  if($p){$pn=node($p,$u,true);if($pn['workspace_id']!=$ws||$pn['type']!=='folder')fail('位置無效');}
  q("INSERT INTO nodes(workspace_id,parent_id,type,name,owner_id) VALUES(?,?,?,?,?)",[$ws,$p,$t,$name,$u['id']]);$id=db()->lastInsertId();
  if($t!=='folder')q("INSERT INTO node_content(node_id,data) VALUES(?,?)",[$id,$t==='board'?'[{"id":1,"kind":"pin","x":0,"y":0,"t":"0, 0"}]':'']);
  hook('node.created',['id'=>$id,'type'=>$t,'ws'=>$ws,'user'=>$u['id']]);out(['id'=>$id]);
case 'get':
  $n=node((int)($_GET['id']??0),$u);$c=q('SELECT data,ver FROM node_content WHERE node_id=?',[$n['id']])->fetch()?:['data'=>'','ver'=>1];
  out(['node'=>$n,'data'=>$c['data'],'ver'=>(int)$c['ver'],'role'=>role($n['workspace_id'],$u['id'])]);
case 'save':
  $n=node((int)($b['id']??0),$u,true);$d=$b['data']??'';if(!is_string($d))fail('內容格式無效');
  if($n['type']==='doc'){if(strlen($d)>500000)fail('文件太大');$d=clean($d);}
  elseif($n['type']==='board'){$j=json_decode($d,true);if(!is_array($j)||count($j)>500||strlen($d)>500000)fail('白板資料無效');
    $items=[];foreach($j as $x){if(!is_array($x))fail('白板資料無效');
      foreach(['id','x','y','from','to'] as $k)if(isset($x[$k])&&!is_numeric($x[$k]))fail('白板資料無效');
      if(isset($x['t'])&&!is_scalar($x['t']))fail('白板資料無效');$kind=$x['kind']??'note';if(!in_array($kind,['line','note','pin','stroke','file'],true))fail('白板項目類型無效');
      $item=['id'=>(int)($x['id']??0),'kind'=>$kind,'x'=>max(-1000000,min(1000000,(int)($x['x']??0))),'y'=>max(-1000000,min(1000000,(int)($x['y']??0)))];
      if($kind==='line'){$item['from']=(int)($x['from']??0);$item['to']=(int)($x['to']??0);}
      elseif($kind==='stroke'){$points=$x['points']??[];if(!is_array($points)||count($points)>600)fail('畫筆筆跡無效');$item['points']=[];foreach($points as $pt){if(!is_array($pt)||!is_numeric($pt['x']??null)||!is_numeric($pt['y']??null))fail('畫筆座標無效');$item['points'][]=['x'=>max(-1000000,min(1000000,(int)$pt['x'])),'y'=>max(-1000000,min(1000000,(int)$pt['y']))];}}
      elseif($kind==='file'){$fid=(int)($x['fileId']??0);$f=q('SELECT id,name,mime FROM attachments WHERE id=? AND node_id=?',[$fid,$n['id']])->fetch();if(!$f||(!str_starts_with($f['mime'],'image/')&&$f['mime']!=='application/pdf'))fail('白板附件無效');$item['fileId']=$fid;$item['fileType']=$f['mime']==='application/pdf'?'pdf':'image';$item['name']=$f['name'];}
      else $item['t']=mb_substr((string)($x['t']??''),0,2000);$items[]=$item;}
    $d=json_encode($items,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);}
  else fail('此類型不能儲存內容');
  $s=q('UPDATE node_content SET data=?,ver=ver+1,updated_at=CURRENT_TIMESTAMP,updated_by=? WHERE node_id=? AND ver=?',[$d,$u['id'],$n['id'],(int)($b['ver']??0)]);
  if(!$s->rowCount())fail('內容已被其他人更新，請重新載入',409);
  hook('node.saved',['id'=>$n['id'],'type'=>$n['type'],'user'=>$u['id']]);out(['ver'=>(int)$b['ver']+1]);
case 'rename':
  $n=node((int)($b['id']??0),$u,true);$name=trim($b['name']??'');if($name===''||mb_strlen($name)>160)fail('名稱需為 1–160 字');
  q('UPDATE nodes SET name=? WHERE id=?',[$name,$n['id']]);out(['ok'=>1]);
case 'delete':$n=node((int)($b['id']??0),$u,true);
  q('WITH RECURSIVE descendants(id) AS (SELECT id FROM nodes WHERE id=? UNION ALL SELECT n.id FROM nodes n JOIN descendants d ON n.parent_id=d.id) UPDATE nodes SET deleted_at=COALESCE(deleted_at,CURRENT_TIMESTAMP) WHERE id IN (SELECT id FROM descendants)',[$n['id']]);out(['ok'=>1]);
case 'move':
  $n=node((int)($b['id']??0),$u,true);$to=!empty($b['to'])?(int)$b['to']:null;
  if($to){$t=node($to,$u,true);if($t['workspace_id']!=$n['workspace_id']||$t['type']!=='folder')fail('目標無效');
    for($c=$to;$c;$c=q('SELECT parent_id FROM nodes WHERE id=?',[$c])->fetchColumn())if($c==$n['id'])fail('不能移到自己的子資料夾');}
  q('UPDATE nodes SET parent_id=? WHERE id=?',[$to,$n['id']]);out(['ok'=>1]);
default:fail('未知的請求',404);}
