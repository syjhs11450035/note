// Account registration, login, and authentication view.
let mode='login';
function authView(){const reg=mode==='register',m=location.hash.match(/err=([^&]+)/);
  $('#app').innerHTML=`<div class="auth"><h1>Book</h1><p>${reg?'建立帳號，開始整理你的工作區':'登入你的工作區'}</p>
  ${S.google?`<a class="google-btn" href="api/google.php?a=start"><span class="google-g" aria-hidden="true">G</span>使用 Google 登入</a><div class="sep">或使用 Email</div>`:''}
  <form id="f">${reg?'<input name="name" placeholder="名稱" required>':''}<input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="密碼（至少 8 個字元）" required><button class="btn ${S.google?'':'pri'}">${reg?'建立帳號':'登入'}</button></form>
  <div class="sw">${reg?'已有帳號？<a href="#" id="sw">登入</a>':'還沒有帳號？<a href="#" id="sw">建立帳號</a>'}</div></div>`;
  if(m)toast(decodeURIComponent(m[1]));
  $('#sw').onclick=e=>{e.preventDefault();mode=reg?'login':'register';authView()};
  $('#f').onsubmit=async e=>{e.preventDefault();try{await api('auth',reg?'register':'login',Object.fromEntries(new FormData(e.target)));if(!shareRoute())history.replaceState(0,'','#/');await boot()}catch(x){toast(x.message)}}}
