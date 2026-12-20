// v445: verificacao de atualizacao fora do HTML (CSP sem unsafe-inline em script-src).
// v133: nunca ficar preso numa versão antiga em cache (ex.: v79).
(function(){var CURRENT=445;try{var u=new URL(location.href);var q=parseInt(u.searchParams.get('v')||'0',10);
if(q&&q<CURRENT){u.searchParams.set('v',String(CURRENT));location.replace(u.toString());return;}
fetch('./version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
  if(d&&d.version>CURRENT&&sessionStorage.getItem('sm-update-'+d.version)!=='1'){
    sessionStorage.setItem('sm-update-'+d.version,'1');
    var done=function(){var n=new URL(location.href);n.searchParams.set('v',String(d.version));location.replace(n.toString());};
    var jobs=[];if(window.caches)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}));
    if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.update()}))}));
    Promise.allSettled(jobs).then(done);
  }}).catch(function(){});
// v153: separador aberto ha muito tempo nao fica preso na versao antiga:
// avisa com botao (nunca recarrega sozinho a meio de um desenho).
setInterval(function(){fetch('./version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
  var old=document.getElementById('sm-update-banner');if(old&&(!d||d.version<=CURRENT))old.remove();
  if(d&&d.version>CURRENT&&localStorage.getItem('sm-update-dismissed-'+d.version)!=='1'&&!document.getElementById('sm-update-banner')){
    var b=document.createElement('button');b.id='sm-update-banner';b.type='button';
    b.textContent='Nova versao v'+d.version+' pronta — toca para atualizar';
    b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(64px + env(safe-area-inset-bottom));z-index:9999;min-height:52px;border-radius:16px;border:0;background:#10b981;color:#052e22;font-weight:800;font-size:15px;box-shadow:0 10px 30px rgba(0,0,0,.5)';
    b.onclick=function(){var n=new URL(location.href);n.searchParams.set('v',String(d.version));n.searchParams.set('r',String(Date.now()));var go=function(){location.replace(n.toString())};var jobs=[];if(window.caches)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}));if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}));Promise.allSettled(jobs).then(go);};
    document.body.appendChild(b);
  }}).catch(function(){});},60000);
}catch(e){}})();
// registo v445: novo run Pages 2026-12-20.
