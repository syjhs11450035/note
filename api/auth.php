<?php require __DIR__.'/../app/lib.php';$a=$_GET['a']??'';$b=body();
switch($a){
case 'register':
  $e=strtolower(trim($b['email']??''));$n=trim($b['name']??'');$p=$b['password']??'';
  if(!filter_var($e,FILTER_VALIDATE_EMAIL))fail('Email 格式不正確');
  if($n===''||mb_strlen($n)>80)fail('請輸入名稱（80 字以內）');
  if(strlen($p)<8)fail('密碼至少 8 個字元');
  if(q('SELECT 1 FROM users WHERE email=?',[$e])->fetch())fail('這個 Email 已經註冊');
  loginAs(newUser($n,$e,password_hash($p,PASSWORD_DEFAULT)));out(['ok'=>1]);
case 'login':
  $u=q('SELECT id,password_hash FROM users WHERE email=?',[strtolower(trim($b['email']??''))])->fetch();
  if(!$u||!$u['password_hash']||!password_verify($b['password']??'',$u['password_hash']))fail('Email 或密碼錯誤',401);
  loginAs($u['id']);out(['ok'=>1]);
case 'logout':session_destroy();out(['ok'=>1]);
default:fail('未知的請求',404);}
