<?php require __DIR__.'/../app/lib.php';
$u=me();if($u&&empty($_SESSION['csrf']))$_SESSION['csrf']=bin2hex(random_bytes(16));
out(hook('me',['user'=>$u,'csrf'=>$u?$_SESSION['csrf']:null,'google'=>!empty($C['google']['enabled'])&&!empty($C['google']['id']),
 'ws'=>$u?q('SELECT w.id,w.name,w.kind,m.role FROM workspaces w JOIN workspace_members m ON m.workspace_id=w.id WHERE m.user_id=? AND w.deleted_at IS NULL ORDER BY w.kind,w.id',[$u['id']])->fetchAll():[],
 'identities'=>$u?q("SELECT id,email FROM oauth_identities WHERE user_id=?",[$u['id']])->fetchAll():[]]));
