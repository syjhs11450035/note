<?php require __DIR__.'/../app/lib.php';$a=$_GET['a']??'';$G=$C['google'];
function go($e=''){header('Location: ../'.($e?'#/?err='.urlencode($e):''));exit;}
switch($a){
case 'start':
  if(empty($G['enabled']))fail('Google 登入目前已暫停');if(empty($G['id']))fail('尚未設定 Google 登入');$_SESSION['gs']=bin2hex(random_bytes(16));
  header('Location: https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query(['client_id'=>$G['id'],'redirect_uri'=>$G['redirect'],'response_type'=>'code','scope'=>'openid email profile','state'=>$_SESSION['gs'],'prompt'=>'select_account']));exit;
case 'cb':
  if(empty($G['enabled']))go('Google 登入目前已暫停');
  $state=$_GET['state']??'';if(!isset($_SESSION['gs'])||!is_string($state)||!hash_equals($_SESSION['gs'],$state))go('Google 登入驗證失敗，請再試一次');unset($_SESSION['gs']);
  if(empty($_GET['code'])||!is_string($_GET['code']))go('Google 登入驗證失敗，請再試一次');
  $t=http('https://oauth2.googleapis.com/token',['code'=>$_GET['code']??'','client_id'=>$G['id'],'client_secret'=>$G['secret'],'redirect_uri'=>$G['redirect'],'grant_type'=>'authorization_code']);
  if(empty($t['access_token']))go('無法連線到 Google，請稍後再試');
  $g=http('https://openidconnect.googleapis.com/v1/userinfo',null,['Authorization: Bearer '.$t['access_token']]);
  if(empty($g['sub'])||empty($g['email_verified']))go('Google 帳號的 Email 尚未驗證');
  $e=strtolower($g['email']);$own=q("SELECT user_id FROM oauth_identities WHERE provider='google' AND sub=?",[$g['sub']])->fetchColumn();
  if(me()){if($own&&$own!=$_SESSION['uid'])go('這個 Google 帳號已綁定在其他帳號');
    if(!$own)q("INSERT INTO oauth_identities(user_id,provider,sub,email) VALUES(?,?,?,?)",[$_SESSION['uid'],'google',$g['sub'],$e]);go();}
  if($own){loginAs($own);go();}
  if(q('SELECT 1 FROM users WHERE email=?',[$e])->fetch())go('此 Email 已有帳號，請先用密碼登入，再綁定 Google');
  $id=newUser($g['name']??$e,$e,null);q("INSERT INTO oauth_identities(user_id,provider,sub,email) VALUES(?,?,?,?)",[$id,'google',$g['sub'],$e]);loginAs($id);go();
case 'unlink':
  $u=need();csrf();$c=q("SELECT COUNT(*) FROM oauth_identities WHERE user_id=?",[$u['id']])->fetchColumn();
  if($c<=1&&!q('SELECT password_hash FROM users WHERE id=?',[$u['id']])->fetchColumn())fail('至少要保留一種登入方式');
  q('DELETE FROM oauth_identities WHERE id=? AND user_id=?',[(int)(body()['id']??0),$u['id']]);out(['ok'=>1]);
default:fail('未知的請求',404);}
