<?php require __DIR__.'/../app/lib.php';$u=need();csrf();$a=$_GET['a']??'';$b=body();
switch($a){
case 'create':
  $n=trim($b['name']??'');if($n===''||mb_strlen($n)>80)fail('請輸入團隊名稱');
  q("INSERT INTO workspaces(name,kind,owner_id) VALUES(?,'team',?)",[$n,$u['id']]);$id=db()->lastInsertId();
  q("INSERT INTO workspace_members VALUES(?,?,'owner')",[$id,$u['id']]);q("INSERT INTO workspace_events(workspace_id,user_id,actor_id,event,role) VALUES(?,?,?,'created','owner')",[$id,$u['id'],$u['id']]);out(['id'=>$id]);
case 'members':$ws=(int)($_GET['ws']??0);ws_need($ws,$u);
  out(q('SELECT u.id,u.name,u.email,m.role FROM workspace_members m JOIN users u ON u.id=m.user_id WHERE m.workspace_id=?',[$ws])->fetchAll());
case 'events':$ws=(int)($_GET['ws']??0);if(ws_need($ws,$u)!=='owner')fail('只有擁有者可以查看團隊紀錄',403);
  out(q('SELECT e.id,e.user_id,e.actor_id,e.event,e.role,e.created_at,u.name user_name,a.name actor_name FROM workspace_events e LEFT JOIN users u ON u.id=e.user_id LEFT JOIN users a ON a.id=e.actor_id WHERE e.workspace_id=? ORDER BY e.id DESC LIMIT 100',[$ws])->fetchAll());
case 'add':
  $ws=(int)($b['ws']??0);if(ws_need($ws,$u)!=='owner')fail('只有擁有者可以管理成員',403);
  $k=q("SELECT kind FROM workspaces WHERE id=?",[$ws])->fetchColumn();if($k!=='team')fail('個人空間不能新增成員');
  $r=in_array($b['role']??'',['editor','viewer'])?$b['role']:'viewer';
  $t=q('SELECT id FROM users WHERE email=?',[strtolower(trim($b['email']??''))])->fetchColumn();if(!$t)fail('找不到這個 Email，對方需要先註冊');if((int)$t===(int)$u['id'])fail('你已是團隊擁有者');
  $old=q('SELECT role FROM workspace_members WHERE workspace_id=? AND user_id=?',[$ws,$t])->fetchColumn();if($old==='owner')fail('無法修改團隊擁有者');
  q("INSERT INTO workspace_members VALUES(?,?,?) ON CONFLICT(workspace_id,user_id) DO UPDATE SET role=excluded.role",[$ws,$t,$r]);q('INSERT INTO workspace_events(workspace_id,user_id,actor_id,event,role) VALUES(?,?,?,?,?)',[$ws,$t,$u['id'],$old?'role_changed':'joined',$r]);out(['ok'=>1]);
case 'remove':
  $ws=(int)($b['ws']??0);if(ws_need($ws,$u)!=='owner')fail('只有擁有者可以管理成員',403);
  $t=(int)($b['user']??0);$r=q('SELECT role FROM workspace_members WHERE workspace_id=? AND user_id=?',[$ws,$t])->fetchColumn();if($r&&$r!=='owner'){q("INSERT INTO workspace_events(workspace_id,user_id,actor_id,event,role) VALUES(?,?,?,'removed',?)",[$ws,$t,$u['id'],$r]);q('DELETE FROM workspace_members WHERE workspace_id=? AND user_id=?',[$ws,$t]);}out(['ok'=>1]);
case 'leave':
  $ws=(int)($b['ws']??0);$r=ws_need($ws,$u);$to=(int)($b['transfer']??0);$next=null;if($r==='owner'){$next=q('SELECT role FROM workspace_members WHERE workspace_id=? AND user_id=? AND user_id!=?',[$ws,$to,$u['id']])->fetchColumn();if(!$next)fail('請選擇接任的團隊成員');}db()->beginTransaction();try{
    if($r==='owner'){
      q("INSERT INTO workspace_events(workspace_id,user_id,actor_id,event,role) VALUES(?,?,?,'ownership_transferred',?)",[$ws,$to,$u['id'],$next]);q("UPDATE workspace_members SET role='owner' WHERE workspace_id=? AND user_id=?",[$ws,$to]);}
    q("INSERT INTO workspace_events(workspace_id,user_id,actor_id,event,role) VALUES(?,?,?,'left',?)",[$ws,$u['id'],$u['id'],$r]);q('DELETE FROM workspace_members WHERE workspace_id=? AND user_id=?',[$ws,$u['id']]);db()->commit();
  }catch(Throwable $e){db()->rollBack();throw $e;}out(['ok'=>1]);
case 'delete':
  $ws=(int)($b['ws']??0);if(ws_need($ws,$u)!=='owner')fail('只有擁有者可以刪除團隊',403);
  if(q("SELECT kind FROM workspaces WHERE id=?",[$ws])->fetchColumn()!=='team')fail('只能刪除團隊空間');
  db()->beginTransaction();try{q("INSERT INTO workspace_events(workspace_id,user_id,actor_id,event,role) VALUES(?,?,?,'deleted','owner')",[$ws,$u['id'],$u['id']]);q('UPDATE workspaces SET deleted_at=CURRENT_TIMESTAMP WHERE id=?',[$ws]);db()->commit();}catch(Throwable $e){db()->rollBack();throw $e;}out(['ok'=>1]);
default:fail('未知的請求',404);}
