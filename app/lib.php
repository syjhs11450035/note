<?php
$C=require __DIR__.'/config.php';
session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax','secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off']);
session_start(); header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
set_exception_handler(function(Throwable $e){
  error_log((string)$e);
  $message=str_contains($e->getMessage(),'PHP DOM extension missing')?'伺服器缺少 PHP DOM 擴充（php-xml）。請安裝對應 PHP 版本的 XML 套件並重啟 PHP 服務。':'伺服器處理失敗，請查看 PHP 錯誤紀錄。';
  if(!headers_sent()){http_response_code(500);header('Content-Type: application/json; charset=utf-8');}
  echo json_encode(['error'=>$message],JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);
});
const OKTAGS=['p','br','b','strong','i','em','u','s','h1','h2','h3','ul','ol','li','blockquote','a','div','span','pre','code','hr','table','thead','tbody','tr','th','td','colgroup','col','mark','sub','sup','img'];
$HOOKS=[]; function on($n,$f){global $HOOKS;$HOOKS[$n][]=$f;}
function hook($n,$d=null){global $HOOKS;foreach($HOOKS[$n]??[] as $f){$r=$f($d);if($r!==null)$d=$r;}return $d;}
foreach(glob(__DIR__.'/plugins/*.php')?:[] as $f) if(basename($f)!=='README.php') require $f;
function db(){
  static $p; global $C; if($p) return $p; $f=$C['db']['file']; $new=!file_exists($f);
  $p=new PDO('sqlite:'.$f,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
  $p->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;');
  if($new) $p->exec("
CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,password_hash TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE oauth_identities(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,provider TEXT NOT NULL,sub TEXT NOT NULL,email TEXT,UNIQUE(provider,sub));
CREATE TABLE workspaces(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,kind TEXT NOT NULL DEFAULT 'personal',owner_id INTEGER NOT NULL);
CREATE TABLE workspace_members(workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN('owner','editor','viewer')),PRIMARY KEY(workspace_id,user_id));
CREATE TABLE nodes(id INTEGER PRIMARY KEY AUTOINCREMENT,workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,parent_id INTEGER,type TEXT NOT NULL,name TEXT NOT NULL,owner_id INTEGER NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP,deleted_at TEXT);
CREATE INDEX nodes_p ON nodes(workspace_id,parent_id);
CREATE TABLE node_content(node_id INTEGER PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE,data TEXT NOT NULL DEFAULT '',ver INTEGER NOT NULL DEFAULT 1,updated_at TEXT,updated_by INTEGER);
CREATE TABLE tasks(id INTEGER PRIMARY KEY AUTOINCREMENT,node_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,group_id TEXT,title TEXT NOT NULL,assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,status TEXT NOT NULL DEFAULT 'todo',due TEXT,created_by INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX tasks_n ON tasks(node_id);
-- 預留（尚未使用）：版本歷史、指定分享、公開連結
CREATE TABLE node_versions(id INTEGER PRIMARY KEY AUTOINCREMENT,node_id INTEGER NOT NULL,data TEXT,saved_by INTEGER,saved_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE node_shares(node_id INTEGER NOT NULL,user_id INTEGER NOT NULL,role TEXT NOT NULL,PRIMARY KEY(node_id,user_id));
CREATE TABLE public_links(token TEXT PRIMARY KEY,node_id INTEGER NOT NULL);");
  $p->exec('CREATE TABLE IF NOT EXISTS attachments(id INTEGER PRIMARY KEY AUTOINCREMENT,node_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,data BLOB NOT NULL,created_by INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP)');
  $p->exec('CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY AUTOINCREMENT,node_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,parent_id INTEGER,user_id INTEGER NOT NULL,body TEXT NOT NULL,resolved INTEGER NOT NULL DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP)');
  // Additive migrations keep existing installations and stable workspace/user IDs intact.
  $cols=$p->query('PRAGMA table_info(workspaces)')->fetchAll(PDO::FETCH_COLUMN,1);
  if(!in_array('deleted_at',$cols,true))$p->exec('ALTER TABLE workspaces ADD COLUMN deleted_at TEXT');
  $p->exec("CREATE TABLE IF NOT EXISTS workspace_events(id INTEGER PRIMARY KEY AUTOINCREMENT,workspace_id INTEGER NOT NULL,user_id INTEGER NOT NULL,actor_id INTEGER,event TEXT NOT NULL,role TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
    CREATE INDEX IF NOT EXISTS workspace_events_lookup ON workspace_events(workspace_id,id);
    CREATE TABLE IF NOT EXISTS short_links(code TEXT NOT NULL,user_id INTEGER NOT NULL,node_id INTEGER NOT NULL,access TEXT NOT NULL DEFAULT 'members',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(code,user_id));
    CREATE TABLE IF NOT EXISTS short_link_users(code TEXT NOT NULL,owner_id INTEGER NOT NULL,user_id INTEGER NOT NULL,PRIMARY KEY(code,owner_id,user_id));
    CREATE TABLE IF NOT EXISTS share_lookup_attempts(ip_hash TEXT NOT NULL,attempted_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS share_lookup_ip ON share_lookup_attempts(ip_hash,attempted_at);
    CREATE TABLE IF NOT EXISTS js_packages(id INTEGER PRIMARY KEY AUTOINCREMENT,owner_id INTEGER NOT NULL,name TEXT NOT NULL,title TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',commands TEXT NOT NULL,source TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(owner_id,name));
    CREATE INDEX IF NOT EXISTS js_packages_store ON js_packages(published,updated_at DESC);");
  $shareCols=$p->query('PRAGMA table_info(short_links)')->fetchAll(PDO::FETCH_COLUMN,1);
  if(!in_array('access',$shareCols,true))$p->exec("ALTER TABLE short_links ADD COLUMN access TEXT NOT NULL DEFAULT 'members'");
  $pluginCols=$p->query('PRAGMA table_info(js_packages)')->fetchAll(PDO::FETCH_COLUMN,1);
  if(!in_array('category',$pluginCols,true))$p->exec("ALTER TABLE js_packages ADD COLUMN category TEXT NOT NULL DEFAULT 'other'");
  if(!in_array('icon',$pluginCols,true))$p->exec("ALTER TABLE js_packages ADD COLUMN icon TEXT NOT NULL DEFAULT '🧩'");
  if(!in_array('preview',$pluginCols,true))$p->exec("ALTER TABLE js_packages ADD COLUMN preview TEXT NOT NULL DEFAULT ''");
  $p->exec('CREATE TABLE IF NOT EXISTS js_plugin_usage(owner_id INTEGER NOT NULL,name TEXT NOT NULL,uses INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(owner_id,name))');
  // Frequent membership, task and attachment lookups; IF NOT EXISTS keeps this safe for existing databases.
  $p->exec('CREATE INDEX IF NOT EXISTS workspace_members_user ON workspace_members(user_id); CREATE INDEX IF NOT EXISTS attachments_creator ON attachments(created_by); CREATE INDEX IF NOT EXISTS comments_node ON comments(node_id,id); CREATE INDEX IF NOT EXISTS tasks_assignee ON tasks(assignee_id);');
  return $p;
}
function out($d,$c=200){http_response_code($c);echo json_encode($d,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);exit;}
function fail($m,$c=400){out(['error'=>$m],$c);}
function body(){static $b;return $b??=(json_decode(file_get_contents('php://input'),true)?:[]);}
function q($s,$a=[]){$t=db()->prepare($s);$t->execute($a);return $t;}
function me(){return isset($_SESSION['uid'])?q('SELECT id,name,email FROM users WHERE id=?',[$_SESSION['uid']])->fetch():null;}
function need(){$u=me();if(!$u)fail('請先登入',401);return $u;}
function csrf(){if($_SERVER['REQUEST_METHOD']==='POST'&&!hash_equals($_SESSION['csrf']??'',$_SERVER['HTTP_X_CSRF']??''))fail('驗證失敗，請重新整理頁面',403);}
function loginAs($id){session_regenerate_id(true);$_SESSION['uid']=$id;$_SESSION['csrf']=bin2hex(random_bytes(16));}
function newUser($name,$email,$hash){
  q('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)',[$name,$email,$hash]);$id=db()->lastInsertId();
  q("INSERT INTO workspaces(name,kind,owner_id) VALUES('我的空間','personal',?)",[$id]);
  q("INSERT INTO workspace_members VALUES(?,?,'owner')",[db()->lastInsertId(),$id]);return $id;}
function role($ws,$uid){return q('SELECT m.role FROM workspace_members m JOIN workspaces w ON w.id=m.workspace_id WHERE m.workspace_id=? AND m.user_id=? AND w.deleted_at IS NULL',[$ws,$uid])->fetchColumn();}
function ws_need($ws,$u,$write=false){$r=role($ws,$u['id']);if(!$r||($write&&$r==='viewer'))fail('沒有權限',403);return $r;}
function node($id,$u,$write=false){$n=q('SELECT * FROM nodes WHERE id=? AND deleted_at IS NULL',[$id])->fetch();if(!$n)fail('找不到項目',404);ws_need($n['workspace_id'],$u,$write);return $n;}
function http($url,$post=null,$h=[]){$c=curl_init($url);curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>1,CURLOPT_TIMEOUT=>15,CURLOPT_HTTPHEADER=>$h]);
  if($post!==null){curl_setopt($c,CURLOPT_POST,1);curl_setopt($c,CURLOPT_POSTFIELDS,http_build_query($post));}return json_decode((string)curl_exec($c),true);}
function css_ok($s){$o=[];foreach(explode(';',$s) as $d){if(strpos($d,':')===false)continue;[$k,$v]=array_map('trim',explode(':',$d,2));$k=strtolower($k);
  if(in_array($k,['color','background-color'])&&preg_match('/^(#[0-9a-f]{3,8}|rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)|[a-z]+)$/i',$v))$o[]="$k:$v";
  elseif($k==='font-size'&&preg_match('/^\d{1,3}(\.\d+)?(px|pt|em|rem)$/',$v))$o[]="$k:$v";
  elseif($k==='font-family'&&preg_match('/^[\w\s,"\'\-\x{4e00}-\x{9fff}]{1,120}$/u',$v))$o[]="$k:$v";
  elseif($k==='text-align'&&in_array($v,['left','right','center','justify']))$o[]="$k:$v";}return implode(';',$o);}
function clean($h){ // 文件 HTML 白名單過濾，防 XSS
  if(!class_exists('DOMDocument'))throw new RuntimeException('PHP DOM extension missing');
  $FILE='~^(?:\./api/|api/|/api/)files\.php\?a=get&id=\d+$~';$AT=['a'=>['href','data-file','data-name'],'img'=>['src','data-file','data-name'],'td'=>['colspan','rowspan','data-colwidth','style'],'th'=>['colspan','rowspan','data-colwidth','style'],'mark'=>['data-cid'],'p'=>['style'],'h1'=>['style'],'h2'=>['style'],'h3'=>['style'],'span'=>['style','data-book-plugin','data-plugin-owner','data-plugin-owner-name','data-plugin-name','data-plugin-command','data-plugin-args','data-plugin-description'],'div'=>['style']];
  $d=new DOMDocument();libxml_use_internal_errors(1);$d->loadHTML('<?xml encoding="utf-8"?><body>'.$h.'</body>');
  $w=function($n)use(&$w,$FILE,$AT){foreach(iterator_to_array($n->childNodes) as $c){if($c->nodeType!==XML_ELEMENT_NODE)continue;$w($c);$t=$c->nodeName;
    if(in_array($t,['script','style','iframe','object','embed','form','input']))$n->removeChild($c);
    elseif(!in_array($t,OKTAGS)){while($c->firstChild)$n->insertBefore($c->firstChild,$c);$n->removeChild($c);}
    else{foreach(iterator_to_array($c->attributes) as $at){$k=$at->name;$v=$at->value;$ok=in_array($k,$AT[$t]??[]);
      if($ok){if($k==='style'){$v=css_ok($v);$ok=$v!=='';}
        elseif($k==='href')$ok=preg_match('~^(https?:|mailto:)~i',$v)||preg_match($FILE,$v);
        elseif($k==='src')$ok=preg_match($FILE,$v);
        elseif(in_array($k,['data-file','data-cid','colspan','rowspan','data-plugin-owner']))$ok=ctype_digit($v);
        elseif($k==='data-book-plugin')$ok=$v==='1';
        elseif($k==='data-plugin-owner-name')$v=mb_substr($v,0,80);
        elseif($k==='data-plugin-name')$ok=preg_match('/^[a-z][a-z0-9_-]{1,39}$/',$v);
        elseif($k==='data-plugin-command')$ok=preg_match('/^[a-z][a-z0-9_-]{0,31}$/',$v);
        elseif(in_array($k,['data-plugin-args','data-plugin-description']))$v=mb_substr($v,0,$k==='data-plugin-args'?2000:200);
        elseif($k==='data-colwidth')$ok=preg_match('/^[\d,]+$/',$v);
        elseif($k==='data-name')$v=mb_substr($v,0,200);}
      if(!$ok)$c->removeAttribute($k);else $c->setAttribute($k,$v);}
      if($t==='img'&&!$c->hasAttribute('src'))$n->removeChild($c);}}};
  $b=$d->getElementsByTagName('body')->item(0);$w($b);$o='';foreach($b->childNodes as $c)$o.=$d->saveHTML($c);return $o;}
