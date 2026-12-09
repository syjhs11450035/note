<?php require __DIR__.'/../app/lib.php';require __DIR__.'/../app/layouts.php';$u=need();
$n=node((int)($_GET['id']??0),$u);if($n['type']!=='doc')fail('只能檢視文件');
$L=layouts();$lay=isset($L[$_GET['layout']??''])?$_GET['layout']:'article';
$h=(string)q('SELECT data FROM node_content WHERE node_id=?',[$n['id']])->fetchColumn();
$h=preg_replace_callback('/\[\[file:(\d+)\|([^\]<>"]*)\]\]/',fn($m)=>preg_match('/\.(png|jpe?g|gif|webp)$/i',$m[2])?'<img src="files.php?a=get&id='.$m[1].'" alt="'.$m[2].'">':'<a href="files.php?a=get&id='.$m[1].'">📎 '.$m[2].'</a>',$h);
$h=preg_replace('~(?:/api/|\./api/|api/)files\.php\?a=get(?:&amp;|&)id=(\d+)~','files.php?a=get&id=$1',$h);
header('Content-Type: text/html; charset=utf-8');header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");
echo '<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.htmlspecialchars($n['name']).'</title><style>'.$L[$lay].'</style><body><div class="page"><h1>'.htmlspecialchars($n['name']).'</h1>'.$h.'</div>';
