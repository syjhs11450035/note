<?php
$path=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH)?:'/';
if(preg_match('~^/\d+/[a-zA-Z0-9_-]{4,24}/?$~',$path)){
  header('Content-Type: text/html; charset=utf-8');readfile(__DIR__.'/index.html');return true;
}
if(preg_match('~^/js/(\d+)/?$~',$path,$m)){
  $_GET['owner']=$m[1];require __DIR__.'/api/js.php';return true;
}
return false;
