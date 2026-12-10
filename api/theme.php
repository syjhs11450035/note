<?php require __DIR__.'/../app/lib.php';require __DIR__.'/../app/layouts.php';
header('Content-Type: text/css; charset=utf-8');header('Cache-Control: public, max-age=3600');echo themes()[$_GET['name']??'auto']??'';
