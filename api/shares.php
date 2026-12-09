<?php require __DIR__.'/../app/lib.php';$u=me();$a=$_GET['a']??'';$b=body();
if(in_array($a,['create','list','revoke','inbox'],true)){if(!$u)fail('請先登入',401);csrf();}
function share_code(){
  $alphabet='0123456789abcdefghjkmnpqrstvwxyz';$hash=hash('sha256',random_bytes(16),true);$n=unpack('N',substr($hash,0,4))[1];$code='';for($i=0;$i<4;$i++){$code.=$alphabet[$n&31];$n>>=5;}return $code;
}
function share_html($html){
  $html=clean($html);
  $html=preg_replace('~<img\b[^>]*data-file[^>]*>~i','',$html);
  return preg_replace('~<a\b(?=[^>]*data-file)[^>]*>.*?</a>~is','<span>（附件未公開）</span>',$html);
}
switch($a){
case 'inbox':
  out(q("SELECT s.code,s.user_id owner_id,n.id node_id,n.name,u.name owner_name,w.name workspace_name,s.created_at FROM short_link_users r JOIN short_links s ON s.code=r.code AND s.user_id=r.owner_id JOIN nodes n ON n.id=s.node_id JOIN users u ON u.id=s.user_id JOIN workspaces w ON w.id=n.workspace_id WHERE r.user_id=? AND s.access='selected' AND n.type='doc' AND n.deleted_at IS NULL AND w.deleted_at IS NULL ORDER BY s.created_at DESC",[$u['id']])->fetchAll());
case 'create':
  $n=node((int)($b['node']??0),$u,true);if($n['type']!=='doc')fail('目前只支援分享文件');
  $access=$b['access']??'members';if(!in_array($access,['members','selected','public'],true))fail('分享對象設定無效');
  $emails=array_values(array_unique(array_filter(array_map('strtolower',preg_split('/[\s,;]+/',trim((string)($b['emails']??'')))))));$ids=[];
  if($access==='selected'){
    if(!$emails||count($emails)>50)fail('請填入 1 至 50 個已註冊帳號 Email');
    foreach($emails as $email){if(!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Email 格式無效');$id=q('SELECT id FROM users WHERE email=?',[$email])->fetchColumn();if(!$id)fail('找不到帳號：'.$email);$ids[]=(int)$id;}
  }
  $custom=trim((string)($b['code']??''));if($custom!==''&&!preg_match('/^[a-zA-Z0-9_-]{4,24}$/',$custom))fail('自訂短碼需為 4–24 個英文字母、數字、底線或連字號');
  $code=$custom;
  if($code!==''){$taken=q('SELECT node_id FROM short_links WHERE user_id=? AND code=?',[$u['id'],$code])->fetchColumn();if($taken&&$taken!=$n['id'])fail('這個短碼已被使用');}
  else{for($i=0;$i<32;$i++){$code=share_code();if(!q('SELECT 1 FROM short_links WHERE user_id=? AND code=?',[$u['id'],$code])->fetchColumn())break;}if(q('SELECT 1 FROM short_links WHERE user_id=? AND code=?',[$u['id'],$code])->fetchColumn())fail('無法產生短碼，請再試一次');}
  db()->beginTransaction();try{$existing=q('SELECT node_id FROM short_links WHERE user_id=? AND code=?',[$u['id'],$code])->fetchColumn();
    if($existing)q('UPDATE short_links SET access=? WHERE user_id=? AND code=?',[$access,$u['id'],$code]);else q('INSERT INTO short_links(code,user_id,node_id,access) VALUES(?,?,?,?)',[$code,$u['id'],$n['id'],$access]);
    q('DELETE FROM short_link_users WHERE owner_id=? AND code=?',[$u['id'],$code]);foreach($ids as $id)q('INSERT INTO short_link_users(code,owner_id,user_id) VALUES(?,?,?)',[$code,$u['id'],$id]);db()->commit();
  }catch(Throwable $e){db()->rollBack();throw $e;}
  out(['url'=>'/'.$u['id'].'/'.$code,'code'=>$code]);
case 'list':
  $n=node((int)($_GET['node']??0),$u);out(q('SELECT code,user_id,access,created_at FROM short_links WHERE node_id=? ORDER BY created_at DESC',[$n['id']])->fetchAll());
case 'revoke':
  $code=(string)($b['code']??'');$owner=(int)($b['owner']??$u['id']);$row=q('SELECT node_id FROM short_links WHERE user_id=? AND code=?',[$owner,$code])->fetch();if(!$row)fail('找不到分享連結',404);node((int)$row['node_id'],$u,true);
  q('DELETE FROM short_link_users WHERE owner_id=? AND code=?',[$owner,$code]);q('DELETE FROM short_links WHERE user_id=? AND code=?',[$owner,$code]);out(['ok'=>1]);
case 'resolve':
  $code=(string)($_GET['code']??'');$uid=(int)($_GET['user']??0);if(!preg_match('/^[a-zA-Z0-9_-]{4,24}$/',$code))fail('分享連結無效',404);
  if(!$u){$ip=$_SERVER['REMOTE_ADDR']??'unknown';$ipHash=hash('sha256',__DIR__.'|'.$ip);$now=time();q('DELETE FROM share_lookup_attempts WHERE attempted_at<?',[$now-86400]);if(q('SELECT COUNT(*) FROM share_lookup_attempts WHERE ip_hash=? AND attempted_at>?',[$ipHash,$now-3600])->fetchColumn()>=30)fail('查詢次數過多，請稍後再試',429);q('INSERT INTO share_lookup_attempts(ip_hash,attempted_at) VALUES(?,?)',[$ipHash,$now]);}
  $r=q('SELECT n.id,n.name,n.type,n.workspace_id,s.access FROM short_links s JOIN nodes n ON n.id=s.node_id JOIN workspaces w ON w.id=n.workspace_id WHERE s.code=? AND s.user_id=? AND n.deleted_at IS NULL AND w.deleted_at IS NULL',[$code,$uid])->fetch();if(!$r||$r['type']!=='doc')fail('分享連結無效',404);
  if($r['access']==='public'){}elseif(!$u)fail('請登入並確認你有檢視權限',401);elseif($r['access']==='members'){if(!role($r['workspace_id'],$u['id']))fail('分享連結無效',404);}elseif($r['access']==='selected'){if(!q('SELECT 1 FROM short_link_users WHERE code=? AND owner_id=? AND user_id=?',[$code,$uid,$u['id']])->fetchColumn())fail('分享連結無效',404);}else fail('分享連結無效',404);
  $data=q('SELECT data FROM node_content WHERE node_id=?',[$r['id']])->fetchColumn();out(['shared'=>1,'name'=>$r['name'],'html'=>share_html((string)$data)]);
default:fail('未知的請求',404);}
