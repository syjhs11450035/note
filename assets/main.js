// Start the app after all feature and plugin modules are loaded.
// Icons use local Unicode fallbacks; no Google Fonts dependency is required.
document.documentElement.classList.add('icons-fallback');
addEventListener('hashchange',()=>{if(S.user)appView().catch(showPageError)});
boot().catch(showBootError);
