// Start the app after all feature and plugin modules are loaded.
const iconFont=document.createElement('link');
iconFont.rel='stylesheet';
iconFont.href='https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400,0,0&display=block';
const iconFallbackTimer=setTimeout(()=>document.documentElement.classList.add('icons-fallback'),1800);
iconFont.onload=()=>{
  document.fonts?.load('16px "Material Symbols Rounded"').then(()=>{
    clearTimeout(iconFallbackTimer);
    document.documentElement.classList.toggle('icons-fallback',!document.fonts.check('16px "Material Symbols Rounded"'));
  }).catch(()=>document.documentElement.classList.add('icons-fallback'));
};
iconFont.onerror=()=>{
  clearTimeout(iconFallbackTimer);
  document.documentElement.classList.add('icons-fallback');
};
document.head.append(iconFont);
addEventListener('hashchange',()=>{if(S.user)appView().catch(showPageError)});
boot().catch(showBootError);
