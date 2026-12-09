<?php require __DIR__.'/../app/lib.php';$u=need();csrf();$a=$_GET['a']??'';$b=body();
function todo($id,$u,$w=false){$n=node($id,$u,$w);if($n['type']!=='todo')fail('不是待辦清單');return $n;}
switch($a){
case 'list':
  $n=todo((int)($_GET['node']??0),$u);
  out(['role'=>role($n['workspace_id'],$u['id']),'me'=>$u['id'],
   'members'=>q('SELECT u.id,u.name FROM workspace_members m JOIN users u ON u.id=m.user_id WHERE m.workspace_id=?',[$n['workspace_id']])->fetchAll(),
   'tasks'=>q('SELECT t.id,t.group_id,t.title,t.assignee_id,t.status,t.due,u.name AS assignee FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id WHERE t.node_id=? ORDER BY t.id',[$n['id']])->fetchAll()]);
case 'create': // all=true：全員各一份，進度互不影響（課程作業）
  $n=todo((int)($b['node']??0),$u,true);$title=trim($b['title']??'');if($title===''||mb_strlen($title)>200)fail('請輸入標題');
  $due=preg_match('/^\d{4}-\d{2}-\d{2}$/',$b['due']??'')?$b['due']:null;
  if(!empty($b['all'])){$g=bin2hex(random_bytes(6));$members=q('SELECT user_id FROM workspace_members WHERE workspace_id=?',[$n['workspace_id']])->fetchAll(PDO::FETCH_COLUMN);
    db()->beginTransaction();try{foreach($members as $m)
      q('INSERT INTO tasks(node_id,group_id,title,assignee_id,due,created_by) VALUES(?,?,?,?,?,?)',[$n['id'],$g,$title,$m,$due,$u['id']]);db()->commit();}
    catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}}
  else{$as=!empty($b['assignee'])?(int)$b['assignee']:null;if($as&&!role($n['workspace_id'],$as))fail('指派對象不在工作區');
    q('INSERT INTO tasks(node_id,title,assignee_id,due,created_by) VALUES(?,?,?,?,?)',[$n['id'],$title,$as,$due,$u['id']]);}
  hook('task.created',['node'=>$n['id'],'user'=>$u['id']]);out(['ok'=>1]);
case 'update':
  $t=q('SELECT * FROM tasks WHERE id=?',[(int)($b['id']??0)])->fetch();if(!$t)fail('找不到待辦',404);
  $n=todo($t['node_id'],$u);$ed=role($n['workspace_id'],$u['id'])!=='viewer';
  if(!$ed&&$t['assignee_id']!=$u['id'])fail('沒有權限',403);
  $st=$b['status']??$t['status'];if(!in_array($st,['todo','doing','done']))fail('狀態無效');
  $ti=$ed?trim($b['title']??$t['title']):$t['title'];if($ti==='')fail('標題不可空白');
  q('UPDATE tasks SET status=?,title=? WHERE id=?',[$st,$ti,$t['id']]);hook('task.updated',['id'=>$t['id'],'status'=>$st,'user'=>$u['id']]);out(['ok'=>1]);
case 'delete':
  $t=q('SELECT node_id FROM tasks WHERE id=?',[(int)($b['id']??0)])->fetch();if(!$t)fail('找不到待辦',404);
  todo($t['node_id'],$u,true);q('DELETE FROM tasks WHERE id=?',[(int)$b['id']]);out(['ok'=>1]);
default:fail('未知的請求',404);}
