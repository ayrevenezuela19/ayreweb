/* Botón de ojito para mostrar u ocultar la contraseña */
(function(){
  var ojo='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var tachado='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>';
  function poner(inp){
    if(inp.dataset.ojo) return; inp.dataset.ojo='1';
    var w=document.createElement('span'); w.style.cssText='position:relative;display:block;width:100%';
    inp.parentNode.insertBefore(w,inp); w.appendChild(inp);
    inp.style.paddingRight='2.8rem'; inp.style.width='100%'; inp.style.boxSizing='border-box';
    var b=document.createElement('button'); b.type='button'; b.innerHTML=ojo;
    b.setAttribute('aria-label','Mostrar contraseña');
    b.style.cssText='position:absolute;right:.55rem;top:50%;transform:translateY(-50%);background:none;border:0;padding:.3rem;margin:0;cursor:pointer;color:#2F5C1A;line-height:0;width:auto;box-shadow:none';
    b.onclick=function(){ var v=inp.type==='password'; inp.type=v?'text':'password'; b.innerHTML=v?tachado:ojo; b.setAttribute('aria-label',v?'Ocultar contraseña':'Mostrar contraseña'); inp.focus(); };
    w.appendChild(b);
  }
  function todo(){ document.querySelectorAll('input[type=password]').forEach(poner); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',todo); else todo();
})();
