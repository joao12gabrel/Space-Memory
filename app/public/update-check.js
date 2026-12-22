// v450: verificacao de atualizacao fora do HTML (CSP sem unsafe-inline em script-src).
// v133: nunca ficar preso numa versão antiga em cache (ex.: v79).
(function(){var CURRENT=474;try{var u=new URL(location.href);var q=parseInt(u.searchParams.get('v')||'0',10);
if(q&&q<CURRENT){u.searchParams.set('v',String(CURRENT));location.replace(u.toString());return;}
fetch('./version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
  if(d&&d.version>CURRENT&&sessionStorage.getItem('sm-update-'+d.version)!=='1'){
    sessionStorage.setItem('sm-update-'+d.version,'1');
    var done=function(){var n=new URL(location.href);n.searchParams.set('v',String(d.version));location.replace(n.toString());};
    var jobs=[];if(window.caches)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}));
    if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.update()}))}));
    Promise.allSettled(jobs).then(done);
  }}).catch(function(){});
// v473 banner-atualizacao-v473: aviso discreto no topo, com fechar (✕),
// acentos corretos, z-index abaixo de folhas/modais (nunca tapa botões)
// e desaparece assim que a versão servida já é a atual.
var checkUpdate=function(){fetch('./version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
  var old=document.getElementById('sm-update-banner');
  if(!d||d.version<=CURRENT){if(old)old.remove();return;}
  if(localStorage.getItem('sm-update-dismissed-'+d.version)==='1'||old)return;
  var b=document.createElement('div');b.id='sm-update-banner';b.setAttribute('role','status');
  b.style.cssText='position:fixed;left:12px;right:12px;top:calc(8px + env(safe-area-inset-top));z-index:30;max-width:520px;margin:0 auto;display:flex;align-items:center;gap:6px;padding:6px;border-radius:16px;background:#10b981;color:#052e22;box-shadow:0 10px 30px rgba(0,0,0,.5)';
  var go=document.createElement('button');go.type='button';
  go.textContent='Nova versão v'+d.version+' pronta — toca para atualizar';
  go.style.cssText='flex:1;min-height:44px;border:0;border-radius:12px;background:transparent;color:#052e22;font-weight:800;font-size:14px;text-align:left;padding:0 10px';
  go.onclick=function(){b.remove();var n=new URL(location.href);n.searchParams.set('v',String(d.version));n.searchParams.set('r',String(Date.now()));var go2=function(){location.replace(n.toString())};var jobs=[];if(window.caches)jobs.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}));if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}));Promise.allSettled(jobs).then(go2);};
  var x=document.createElement('button');x.type='button';x.textContent='✕';x.setAttribute('aria-label','Fechar aviso de nova versão');
  x.style.cssText='min-width:44px;min-height:44px;border:0;border-radius:12px;background:rgba(5,46,34,.15);color:#052e22;font-weight:900;font-size:16px';
  x.onclick=function(){try{localStorage.setItem('sm-update-dismissed-'+d.version,'1')}catch(e){} b.remove();};
  b.appendChild(go);b.appendChild(x);document.body.appendChild(b);
}).catch(function(){});};
setTimeout(checkUpdate,15000);setInterval(checkUpdate,60000);
}catch(e){}})();
