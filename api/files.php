<?php require __DIR__.'/../app/lib.php';$u=need();csrf();$a=$_GET['a']??'';$b=body();
const EXT=['png'=>'image/png','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','gif'=>'image/gif','webp'=>'image/webp','pdf'=>'application/pdf','txt'=>'text/plain','md'=>'text/plain','csv'=>'text/csv',
 'docx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.document','xlsx'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','pptx'=>'application/vnd.openxmlformats-officedocument.presentationml.presentation'];
const MAXF=1048576,QUOTA=31457280; // 單檔 1 MB、每人 30 MB
switch($a){
case 'upload':
  $n=node((int)($b['node']??0),$u,true);if($n['type']==='folder')fail('請在文件或白板內插入附件');
  $name=preg_replace('/[\[\]|<>"\\\\\/]/','_',basename(trim($b['name']??'')));$ext=strtolower(pathinfo($name,PATHINFO_EXTENSION));
  if(!isset(EXT[$ext]))fail('不支援的檔案類型');
  $raw=base64_decode($b['data']??'',true);if($raw===false||$raw==='')fail('檔案內容無效');
  if(strlen($raw)>MAXF)fail('附件不可超過 1 MB');
  if(q('SELECT COALESCE(SUM(size),0) FROM attachments WHERE created_by=?',[$u['id']])->fetchColumn()+strlen($raw)>QUOTA)fail('已達個人附件上限（30 MB）');
  if(strpos(EXT[$ext],'image/')===0&&!@getimagesizefromstring($raw))fail('圖片檔案無效');
  $s=db()->prepare('INSERT INTO attachments(node_id,name,mime,size,data,created_by) VALUES(?,?,?,?,?,?)');
  $s->bindValue(1,$n['id']);$s->bindValue(2,$name);$s->bindValue(3,EXT[$ext]);$s->bindValue(4,strlen($raw));$s->bindValue(5,$raw,PDO::PARAM_LOB);$s->bindValue(6,$u['id']);$s->execute();
  $id=db()->lastInsertId();hook('file.uploaded',['id'=>$id,'node'=>$n['id'],'user'=>$u['id']]);out(['id'=>$id,'name'=>$name,'syntax'=>"[[file:$id|$name]]"]);
case 'get':
  $f=q('SELECT * FROM attachments WHERE id=?',[(int)($_GET['id']??0)])->fetch();if(!$f){http_response_code(404);exit;}
  node($f['node_id'],$u);$img=strpos($f['mime'],'image/')===0;$d=is_resource($f['data'])?stream_get_contents($f['data']):$f['data'];
  header('Content-Type: '.$f['mime']);header('X-Content-Type-Options: nosniff');header('Content-Security-Policy: sandbox');header('Cache-Control: private, max-age=3600');
  header('Content-Disposition: '.($img?'inline':'attachment')."; filename*=UTF-8''".rawurlencode($f['name']));echo $d;exit;
default:fail('未知的請求',404);}
