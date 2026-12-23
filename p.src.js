/* Yoda - print hakuna matata (teste). Gera o print do sinal + autenticacao PPPoE, anexa e envia. */
(function(){
var ID='yd-print',D=document,old=D.getElementById(ID);
if(old){old.dispatchEvent(new Event('yd-close'));return;}
function q(s,r){return (r||D).querySelector(s);}
function qa(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s));}
function tx(e){return e?(e.textContent||'').replace(/\s+/g,' ').trim():'';}
function el(t,c,s){var e=D.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e;}
function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
async function until(f,ms){var t=Date.now(),v;while(!(v=f())&&Date.now()-t<ms)await wait(100);return v;}
function pppoe(){return qa('brisanet-auth-card small').map(tx).filter(function(x){return /\S+@\S+/.test(x);}).join(', ');}
function alvo(){
  return {A:q('brisanet-config-report .card'),B:q('brisanet-auth-card .card'),
    S:qa('brisanet-config-report .result').filter(function(x){return /^Checagem de Sinal/i.test(tx(q('span.description',x)))&&/Estado:/i.test(tx(x));})[0]};
}
function rola(S,A){
  var box=S.parentElement;
  while(box&&box!==A&&!(box.scrollHeight>box.clientHeight+2&&/auto|scroll/.test(getComputedStyle(box).overflowY)))box=box.parentElement;
  return box&&box!==A?box:null;
}
async function fontes(fams){
  var out='',rules=[];
  Array.prototype.forEach.call(D.styleSheets,function(ss){try{Array.prototype.forEach.call(ss.cssRules,function(x){if(x instanceof CSSFontFaceRule)rules.push([x,ss.href||location.href]);});}catch(e){}});
  rules=rules.filter(function(x){return fams.indexOf(x[0].style.getPropertyValue('font-family').replace(/["']/g,'').trim())>=0;}).slice(0,12);
  await Promise.all(rules.map(async function(x){
    try{
      var m=x[0].style.getPropertyValue('src').match(/url\(["']?([^"')]+)["']?\)/);if(!m)return;
      var c=new AbortController(),t=setTimeout(function(){c.abort();},3000);
      var b=await (await fetch(new URL(m[1],x[1]),{signal:c.signal})).blob();clearTimeout(t);
      if(b.size>400000)return;
      var u=await new Promise(function(k){var f=new FileReader();f.onload=function(){k(f.result);};f.readAsDataURL(b);});
      out+='@font-face{font-family:'+x[0].style.getPropertyValue('font-family')+';font-weight:'+(x[0].style.getPropertyValue('font-weight')||'normal')+';font-style:'+(x[0].style.getPropertyValue('font-style')||'normal')+';src:url('+u+')}';
    }catch(e){}
  }));
  return out;
}
async function desenha(){
  var g=alvo(),A=g.A,B=g.B,S=g.S,box=rola(S,A),fams=[];
  var line=qa('span',S).filter(function(x){return /^Estado:/i.test(tx(x));})[0];
  var off=box?Math.min(box.scrollHeight-box.clientHeight,box.scrollTop+line.getBoundingClientRect().top-box.getBoundingClientRect().top):0;
  function clone(n){
    if(n.nodeType===3)return n.cloneNode();
    if(n.nodeType!==1||/^(script|style|template)$/i.test(n.tagName))return null;
    var c=n.cloneNode(false),cs=getComputedStyle(n),t='';
    for(var i=0;i<cs.length;i++)t+=cs[i]+':'+cs.getPropertyValue(cs[i])+';';
    cs.fontFamily.split(',').forEach(function(x){x=x.replace(/["']/g,'').trim();if(fams.indexOf(x)<0)fams.push(x);});
    c.removeAttribute('class');c.setAttribute('style',t+'transition:none;animation:none;');
    var to=c;
    if(n===box){c.style.overflow='hidden';to=D.createElement('div');to.setAttribute('style','position:relative;top:'+(-off)+'px;width:'+box.clientWidth+'px');c.style.display='block';c.append(to);}
    n.childNodes.forEach(function(k){var z=clone(k);if(z)to.append(z);});
    return c;
  }
  var a=A.getBoundingClientRect(),b=B.getBoundingClientRect(),P=6;
  var l=Math.min(a.left,b.left)-P,t=Math.min(a.top,b.top)-P,W=Math.ceil(Math.max(a.right,b.right)-l+P),H=Math.ceil(Math.max(a.bottom,b.bottom)-t+P);
  var root=D.createElement('div');root.setAttribute('style','position:relative;width:'+W+'px;height:'+H+'px;background:#edf2f8;overflow:hidden');
  [[A,a],[B,b]].forEach(function(x){var w=D.createElement('div'),c=clone(x[0]);w.setAttribute('style','position:absolute;left:'+(x[1].left-l)+'px;top:'+(x[1].top-t)+'px;width:'+x[1].width+'px;height:'+x[1].height+'px');c.style.margin='0';w.append(c);root.append(w);});
  var stl=D.createElement('style');stl.textContent=await fontes(fams);root.prepend(stl);
  var K=2,xml=new XMLSerializer().serializeToString(root).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W*K+'" height="'+H*K+'" viewBox="0 0 '+W+' '+H+'"><foreignObject width="'+W+'" height="'+H+'">'+xml+'</foreignObject></svg>';
  var im=new Image();
  await new Promise(function(k,no){im.onload=k;im.onerror=function(){no(new Error('o navegador não montou a imagem'));};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
  await wait(200);
  var c=D.createElement('canvas');c.width=W*K;c.height=H*K;c.getContext('2d').drawImage(im,0,0);
  var o=await new Promise(function(k){c.toBlob(k,'image/png');});if(!o)throw new Error('imagem vazia');
  return o;
}

/* ---- painel ---- */
var host=el('div');host.id=ID;host.style.cssText='position:fixed;top:12px;right:12px;z-index:2147483647';
var sh=host.attachShadow({mode:'open'}),st=el('style');
st.textContent=':host{all:initial}*{box-sizing:border-box;font-family:system-ui,sans-serif}[hidden]{display:none!important}.p{width:330px;max-width:calc(100vw - 24px);background:#fff;color:#1c2536;border:1px solid #c9d2e0;border-radius:10px;box-shadow:0 8px 30px rgba(0,21,80,.3);font-size:13px;line-height:1.4}.h{display:flex;align-items:center;gap:8px;background:#001550;color:#fff;padding:9px 12px;border-radius:9px 9px 0 0;font-weight:600}.h span{flex:1}.f{padding:10px 12px}button{font-size:13px;padding:7px 10px;border:1px solid #0858ce;border-radius:6px;background:#fff;color:#0858ce;cursor:pointer}button:hover{background:#edf3fc}button:disabled{opacity:.45;cursor:default}button.m{background:#0858ce;color:#fff}.h button{border-color:#fff8;background:transparent;color:#fff;padding:3px 9px}.r{display:flex;gap:6px;margin-top:8px}.s{min-height:18px}.s.e{color:#b3261e}img{max-width:100%;border:1px solid #c9d2e0;border-radius:4px;margin-top:8px;display:block}';
var p=el('div','p'),h=el('div','h'),f=el('div','f'),s=el('div','s'),th=el('div'),r=el('div','r');
s.setAttribute('role','status');
function btn(t,fn,c){var b=el('button',c||'',t);b.type='button';b.onclick=fn;return b;}
function say(m,e){s.textContent=m;s.className='s'+(e?' e':'');}
var bX=btn('Cancelar envio',function(){cancel=true;}),bR=btn('Refazer e enviar',function(){auto(true);},'m');bX.hidden=true;
h.append(el('span','','Print hakuna matata (teste)'),btn('Fechar',fechar));
r.append(bR,bX);f.append(s,th,r);p.append(h,f);sh.append(st,p);D.body.appendChild(host);
var vivo=true,cancel=false,rodando=false;
function fechar(){vivo=false;host.remove();}
host.addEventListener('yd-close',fechar);

function chave(){return 'yd-hk:'+location.pathname+'|'+D.title;}
function enviado(v){try{if(v)sessionStorage.setItem(chave(),'1');return sessionStorage.getItem(chave())==='1';}catch(e){return false;}}
function nome(){var n=new Date(),z=function(x){return String(x).padStart(2,'0');};
  return 'hakuna_matata_'+n.getFullYear()+'-'+z(n.getMonth()+1)+'-'+z(n.getDate())+'_'+z(n.getHours())+'-'+z(n.getMinutes())+'-'+z(n.getSeconds())+'.png';}
async function modo(sel){var e=q(sel);if(e)return e;var b=q('#toggle_upload');if(b)b.click();return until(function(){return q(sel);},3000);}

async function auto(forca){
  if(rodando)return;
  rodando=true;cancel=false;bR.disabled=true;
  var k=chave();
  function segue(){if(!vivo||cancel)throw new Error('Envio cancelado.');if(chave()!==k)throw new Error('O chamado aberto mudou. Nada foi enviado.');}
  try{
    say('Esperando o sinal e o PPPoE carregarem...');
    var pronto=await until(function(){var g=alvo();return !vivo||cancel||chave()!==k||(g.A&&g.B&&g.S&&pppoe());},45000);
    segue();if(!pronto)throw new Error('O sinal ou o PPPoE não carregou. Nada foi enviado.');
    if(!forca&&enviado())throw new Error('O print deste chamado já foi enviado. Para repetir, clique em Refazer e enviar.');
    say('Gerando o print...');
    var blob=await desenha(),file=new File([blob],nome(),{type:'image/png'});segue();
    th.replaceChildren();var im=el('img');im.alt='Print gerado';im.src=URL.createObjectURL(file);th.append(im);
    var inp=await modo('input#upload[type=file]');
    if(!inp)throw new Error('Campo de anexo não encontrado neste chamado. Nada foi enviado.');
    var dt=new DataTransfer();dt.items.add(file);inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));
    var up=await until(function(){var b=q('#upload_button');return b&&!b.disabled?b:null;},3000);
    if(!up)throw new Error('O Yoda não liberou o botão de envio. Nada foi enviado.');
    bX.hidden=false;
    for(var n=5;n>0;n--){say('Enviando o print em '+n+'... (clique em Cancelar envio para parar)');await wait(1000);segue();}
    if(!up.isConnected||up.disabled)throw new Error('O botão de envio do Yoda não está mais disponível.');
    var ev=function(){return qa('app-new-events-card nz-comment').length;},antes=ev();
    bX.hidden=true;up.click();enviado(true);
    say('Envio acionado. Aguardando o Yoda...');
    if(await until(function(){return ev()>antes;},15000))say('Apareceu um novo evento no chamado. Confira o print nele.');
    else say('Envio acionado, mas nenhum evento novo apareceu. Confira no chamado antes de repetir.',1);
  }catch(e){say(e.message,1);}
  finally{rodando=false;bX.hidden=true;bR.disabled=false;}
}
auto(false);
})();
