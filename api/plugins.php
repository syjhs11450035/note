<?php require __DIR__.'/../app/lib.php';require __DIR__.'/../app/builtin_plugins.php';$u=me();$a=$_GET['a']??'';$b=body();
if(in_array($a,['save','mine','delete','track'],true)){if(!$u)fail('請先登入',401);csrf();}
function command_list($raw){
  $list=is_string($raw)?json_decode($raw,true):$raw;if(!is_array($list)||array_keys($list)!==range(0,count($list)-1)||count($list)<1||count($list)>40)fail('請提供 1–40 個指令');$out=[];$seen=[];
  foreach($list as $x){if(!is_array($x))fail('指令格式無效');$id=trim((string)($x['id']??''));$label=trim((string)($x['label']??''));$desc=trim((string)($x['description']??''));if(!preg_match('/^[a-z][a-z0-9_-]{0,31}$/',$id)||isset($seen[$id]))fail('指令 ID 需為不重複的小寫英數字、底線或連字號');if($label===''||mb_strlen($label)>80||mb_strlen($desc)>240)fail('指令名稱或說明長度無效');$seen[$id]=1;$cmd=['id'=>$id,'label'=>$label,'description'=>$desc];$inputs=$x['inputs']??[];if(!is_array($inputs)||count($inputs)>8)fail('每個指令最多可設定 8 個輸入欄位');$cmd['inputs']=[];foreach($inputs as $f){if(!is_array($f))fail('輸入欄位格式無效');$key=trim((string)($f['id']??''));$name=trim((string)($f['label']??''));$type=$f['type']??'text';$example=trim((string)($f['example']??''));if(!preg_match('/^[a-z][a-z0-9_-]{0,23}$/',$key)||$name===''||mb_strlen($name)>60||!in_array($type,['text','select'],true)||mb_strlen($example)>160)fail('輸入欄位設定無效');$entry=['id'=>$key,'label'=>$name,'type'=>$type,'example'=>$example];if($type==='select'){$options=$f['options']??[];if(!is_array($options)||count($options)<1||count($options)>20)fail('下拉選單需有 1 至 20 個選項');$entry['options']=array_values(array_map(fn($v)=>mb_substr(trim((string)$v),0,80),$options));}$cmd['inputs'][]=$entry;}$out[]=$cmd;}
  return json_encode($out,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);
}
switch($a){
case 'store':
  $rows=q('SELECT p.id,p.owner_id,p.name,p.title,p.description,p.commands,p.category,p.icon,p.preview,p.updated_at,u.name owner_name,COALESCE((SELECT uses FROM js_plugin_usage x WHERE x.owner_id=p.owner_id AND x.name=p.name),0) usage_count FROM js_packages p JOIN users u ON u.id=p.owner_id WHERE p.published=1 ORDER BY p.updated_at DESC,p.title COLLATE NOCASE')->fetchAll();
  foreach(builtin_plugins() as $pkg){$pkg['id']=0;$pkg['icon']=$pkg['icon']??'🧩';$pkg['preview']=$pkg['preview']??'';$pkg['usage_count']=(int)q('SELECT uses FROM js_plugin_usage WHERE owner_id=0 AND name=?',[$pkg['name']])->fetchColumn();$pkg['commands']=json_encode($pkg['commands'],JSON_UNESCAPED_UNICODE);$pkg['updated_at']='內建';$rows[]=$pkg;}
  out($rows);
case 'mine':
  if(!$u)fail('請先登入',401);out(q('SELECT id,owner_id,name,title,description,commands,category,icon,preview,updated_at FROM js_packages WHERE owner_id=? ORDER BY updated_at DESC',[$u['id']])->fetchAll());
case 'save':
  $name=trim((string)($b['name']??''));$title=trim((string)($b['title']??''));$desc=trim((string)($b['description']??''));$code=$b['source']??'';$category=$b['category']??'other';$icon=trim((string)($b['icon']??'🧩'));$preview=trim((string)($b['preview']??''));
  if(!in_array($category,['productivity','writing','visual','media','other'],true))fail('工具類型無效');
  if(mb_strlen($icon)>12||mb_strlen($preview)>1000)fail('圖示或預覽文字太長');
  if(!preg_match('/^[a-z][a-z0-9_-]{1,39}$/',$name))fail('套件名稱需以小寫英文字母開頭，使用 2–40 個英數字、底線或連字號');
  if($title===''||mb_strlen($title)>80||mb_strlen($desc)>500)fail('套件名稱或說明長度無效');if(!is_string($code)||trim($code)===''||strlen($code)>100000)fail('JavaScript 原始碼需為 1–100 KB');$commands=command_list($b['commands']??'');
  q("INSERT INTO js_packages(owner_id,name,title,description,commands,source,category,icon,preview,published,updated_at) VALUES(?,?,?,?,?,?,?,?,?,1,CURRENT_TIMESTAMP) ON CONFLICT(owner_id,name) DO UPDATE SET title=excluded.title,description=excluded.description,commands=excluded.commands,source=excluded.source,category=excluded.category,icon=excluded.icon,preview=excluded.preview,published=1,updated_at=CURRENT_TIMESTAMP",[$u['id'],$name,$title,$desc,$commands,$code,$category,$icon,$preview]);
  out(['ok'=>1,'name'=>$name]);
case 'track':
  $owner=(int)($b['owner']??-1);$name=(string)($b['name']??'');if(!preg_match('/^[a-z][a-z0-9_-]{1,39}$/',$name))fail('套件無效');
  if($owner===0){$known=false;foreach(builtin_plugins() as $pkg)if($pkg['name']===$name)$known=true;if(!$known)fail('找不到套件',404);}
  else if(!q('SELECT 1 FROM js_packages WHERE owner_id=? AND name=? AND published=1',[$owner,$name])->fetchColumn())fail('找不到套件',404);
  q('INSERT INTO js_plugin_usage(owner_id,name,uses) VALUES(?,?,1) ON CONFLICT(owner_id,name) DO UPDATE SET uses=uses+1,updated_at=CURRENT_TIMESTAMP',[$owner,$name]);out(['ok'=>1]);
case 'delete':
  $n=(int)($b['id']??0);$s=q('DELETE FROM js_packages WHERE id=? AND owner_id=?',[$n,$u['id']]);if(!$s->rowCount())fail('找不到你的套件',404);out(['ok'=>1]);
default:fail('未知的請求',404);}
