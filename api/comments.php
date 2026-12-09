<?php require __DIR__.'/../app/lib.php';$u=need();csrf();$a=$_GET['a']??'';$b=body();
function cnode($id,$u,$w=false){$n=node($id,$u,$w);if($n['type']!=='doc')fail('只有文件可以註解');return $n;}
switch($a){
case 'list':$n=cnode((int)($_GET['node']??0),$u);
  out(q('SELECT c.id,c.body,c.resolved,c.created_at,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE c.node_id=? ORDER BY c.id',[$n['id']])->fetchAll());
case 'add':$n=cnode((int)($b['node']??0),$u,true);$t=trim($b['body']??'');if($t===''||mb_strlen($t)>1000)fail('註解需為 1–1000 字');
  q('INSERT INTO comments(node_id,user_id,body) VALUES(?,?,?)',[$n['id'],$u['id'],$t]);out(['id'=>db()->lastInsertId()]);
case 'resolve':$c=q('SELECT * FROM comments WHERE id=?',[(int)($b['id']??0)])->fetch();if(!$c)fail('找不到註解',404);cnode($c['node_id'],$u,true);
  q('UPDATE comments SET resolved=1-resolved WHERE id=?',[$c['id']]);out(['ok'=>1]);
case 'delete':$c=q('SELECT * FROM comments WHERE id=?',[(int)($b['id']??0)])->fetch();if(!$c)fail('找不到註解',404);$n=cnode($c['node_id'],$u,true);
  if($c['user_id']!=$u['id']&&role($n['workspace_id'],$u['id'])!=='owner')fail('只能刪除自己的註解',403);q('DELETE FROM comments WHERE id=?',[$c['id']]);out(['ok'=>1]);
default:fail('未知的請求',404);}
