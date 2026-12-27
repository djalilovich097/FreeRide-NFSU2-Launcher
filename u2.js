(async()=>{
 const ticket=new URLSearchParams(location.hash.slice(1)).get('ticket');
 history.replaceState(null,'',location.pathname);
 const retry=document.querySelector('#retry');
 try{
  if(!/^[A-Za-z0-9_-]{30,280}\.[A-Za-z0-9_-]{43}$/.test(ticket||''))throw Error();
  const r=await fetch('./bridge.json?fresh='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error();
  const cfg=await r.json();
  if(cfg.state!=='testing'||!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/?$/.test(cfg.tunnel))throw Error();
  const u=new URL(cfg.tunnel);
  u.searchParams.set('fr_ticket',ticket);
  location.replace(u.href);
 }catch{
  document.querySelector('#note').textContent='Не удалось открыть игру. Получи новую ссылку у бота.';
  retry.hidden=false;
 }
})();