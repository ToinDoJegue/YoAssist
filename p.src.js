/* YoAssist
   Regra 1: pilula da rota VERMELHA -> print da pilula + aviso, anexa e envia. VERDE -> nao tira print da pilula.
   Hakuna matata (sinal + PPPoE): manual, pelo botao, ate a regra dele ser definida. */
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
/* cor da pilula: verde | vermelho | outro */
function protocolo(){var m=tx(q('app-attendance-header .protocol-number')).match(/\d{6,}/);return m?m[0]:'';}
function pilula(){
  var P=q('app-route-tag .route-status');if(!P)return null;
  var n=q('[aria-label="nomeStatusRota"]',P),c=q('.route-circle',P);
  var t=tx(n),m=getComputedStyle(c||n||P)[c?'backgroundColor':'color'].match(/[\d.]+/g);
  if(!t||!m)return null;
  var R=+m[0],G=+m[1],B=+m[2];
  return {P:P,t:t,aviso:q('.card-popup',P),cor:R>G*1.6&&R>B*1.6?'vermelho':G>R*1.3&&G>B?'verde':'outro'};
}
async function b64(u){
  var b=await (await fetch(u)).blob();
  return new Promise(function(k){var f=new FileReader();f.onload=function(){k(f.result);};f.readAsDataURL(b);});
}
/* els: elementos a desenhar; medir: elementos que definem o recorte; box/off: lista rolada */
async function desenha(els,medir,fundo,P,box,off,folga){
  var fams=[],imgs=[];
  function clone(n){
    if(n.nodeType===3)return n.cloneNode();
    if(n.nodeType!==1||/^(script|style|template)$/i.test(n.tagName))return null;
    var c=n.cloneNode(false),cs=getComputedStyle(n),t='';
    for(var i=0;i<cs.length;i++)t+=cs[i]+':'+cs.getPropertyValue(cs[i])+';';
    cs.fontFamily.split(',').forEach(function(x){x=x.replace(/["']/g,'').trim();if(fams.indexOf(x)<0)fams.push(x);});
    c.removeAttribute('class');if(n.tagName==='IMG'){c.removeAttribute('srcset');imgs.push([c,n.currentSrc||n.src]);}c.setAttribute('style',t+'transition:none;animation:none;');
    /* o aviso pode crescer se o texto quebrar em mais linhas */
    if(n.tagName==='DIV'&&n.closest('.card-popup')){c.style.minHeight=cs.height;c.style.height='auto';c.style.bottom='auto';c.style.setProperty('block-size','auto');}
    /* texto de uma linha na tela continua em uma linha, mesmo com outra fonte */
    if(Array.prototype.some.call(n.childNodes,function(k){return k.nodeType===3&&k.data.trim();})){
      var g=D.createRange();g.selectNodeContents(n);var b=g.getBoundingClientRect();
      if(b.height&&b.height<parseFloat(cs.fontSize)*1.9)c.style.whiteSpace='nowrap';
    }
    var to=c;
    if(n===box){c.style.overflow='hidden';to=D.createElement('div');to.setAttribute('style','position:relative;top:'+(-off)+'px;width:'+box.clientWidth+'px');c.style.display='block';c.append(to);}
    n.childNodes.forEach(function(k){var z=clone(k);if(z)to.append(z);});
    return c;
  }
  var rs=medir.map(function(e){return e.getBoundingClientRect();});
  function lim(f,k){return f.apply(null,rs.map(function(x){return x[k];}));}
  var l=lim(Math.min,'left')-P,t=lim(Math.min,'top')-P,W=Math.ceil(lim(Math.max,'right')-l+P),H=Math.ceil(lim(Math.max,'bottom')-t+P+(folga||0));
  var root=D.createElement('div');root.setAttribute('style','position:relative;width:'+W+'px;height:'+H+'px;background:'+fundo+';overflow:hidden');
  els.map(function(e){return [e,e.getBoundingClientRect()];}).forEach(function(x){var w=D.createElement('div'),c=clone(x[0]);w.setAttribute('style','position:absolute;left:'+(x[1].left-l)+'px;top:'+(x[1].top-t)+'px;width:'+x[1].width+'px;height:'+x[1].height+'px');c.style.margin='0';w.append(c);root.append(w);});
  await Promise.all(imgs.map(async function(x){try{x[0].setAttribute('src',await b64(x[1]));}catch(e){x[0].removeAttribute('src');x[0].removeAttribute('alt');}}));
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

var TIPOS={
  rota:{nome:'pilula_rota',rotulo:'da pílula',
    pronto:function(){var p=pilula();return p&&p.cor==='vermelho'&&protocolo()&&(p.aviso||soPilula);},
    espera:function(){return protocolo()?'Pílula vermelha, mas o aviso está fechado. Clique no ícone ao lado do texto da pílula para abrir o aviso.':'Esperando o protocolo carregar...';},
    falta:function(){return protocolo()?'O aviso da pílula não abriu.':'O protocolo não carregou.';},
    faz:function(){
      /* pilula com aviso + card do protocolo, cada um preso na posicao da tela */
      var p=pilula(),c=q('app-attendance-header .protocol-number').closest('.status-card');
      return desenha([c,p.P],[p.P,c].concat(p.aviso?[p.aviso].concat(qa('*',p.aviso)):[]),'#001550',12,null,0,p.aviso?24:0);},
    vale:function(){var p=pilula();return p&&p.cor==='vermelho';}},
  hk:{nome:'hakuna_matata',rotulo:'hakuna matata',
    pronto:function(){var g=alvo();return g.A&&g.B&&g.S&&pppoe();},
    espera:function(){return 'Esperando o sinal e o PPPoE carregarem...';},falta:function(){return 'O sinal ou o PPPoE não carregou.';},
    faz:function(){
      var g=alvo(),box=rola(g.S,g.A),line=qa('span',g.S).filter(function(x){return /^Estado:/i.test(tx(x));})[0];
      var off=box?Math.min(box.scrollHeight-box.clientHeight,box.scrollTop+line.getBoundingClientRect().top-box.getBoundingClientRect().top):0;
      return desenha([g.A,g.B],[g.A,g.B],'#edf2f8',6,box,off);},
    vale:function(){return true;}}
};

/* ---- painel ---- */
var host=el('div');host.id=ID;host.style.cssText='position:fixed;top:12px;right:12px;z-index:2147483647';
var sh=host.attachShadow({mode:'open'}),st=el('style');
st.textContent=':host{all:initial}*{box-sizing:border-box;font-family:system-ui,sans-serif}[hidden]{display:none!important}.p{width:330px;max-width:calc(100vw - 24px);background:#fff;color:#1c2536;border:1px solid #c9d2e0;border-radius:10px;box-shadow:0 8px 30px rgba(0,21,80,.3);font-size:13px;line-height:1.4}.h{display:flex;align-items:center;gap:8px;background:#001550;color:#fff;padding:9px 12px;border-radius:9px 9px 0 0;font-weight:600}.h span{flex:1}.f{padding:10px 12px}button{font-size:13px;padding:7px 10px;border:1px solid #0858ce;border-radius:6px;background:#fff;color:#0858ce;cursor:pointer}button:hover{background:#edf3fc}button:disabled{opacity:.45;cursor:default}button.m{background:#0858ce;color:#fff}.h button{border-color:#fff8;background:transparent;color:#fff;padding:3px 9px}.i{padding:7px 9px;border-radius:4px;margin-bottom:8px;background:#eef1f6;overflow-wrap:anywhere}.i.vermelho{background:#fde5e3}.i.verde{background:#e6f5ec}.i b{display:block}.r{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.s{min-height:18px}.s.e{color:#b3261e}img{max-width:100%;border:1px solid #c9d2e0;border-radius:4px;margin-top:8px;display:block}';
var p=el('div','p'),h=el('div','h'),f=el('div','f'),s=el('div','s'),th=el('div'),inf=el('div','i'),r=el('div','r');
s.setAttribute('role','status');
function btn(t,fn,c){var b=el('button',c||'',t);b.type='button';b.onclick=fn;return b;}
function say(m,e){s.textContent=m;s.className='s'+(e?' e':'');}
var bX=btn('Cancelar envio',function(){cancel=true;}),bR=btn('Refazer e enviar',function(){envia(ultimo,true);},'m'),
  bP=btn('Enviar só a pílula',function(){soPilula=true;}),bH=btn('Print hakuna matata',function(){envia('hk');});
bX.hidden=bR.hidden=bP.hidden=inf.hidden=true;
h.append(el('span','','YoAssist'),btn('Fechar',fechar));
r.append(bR,bP,bX,bH);f.append(inf,s,th,r);p.append(h,f);sh.append(st,p);D.body.appendChild(host);
var vivo=true,cancel=false,rodando=false,soPilula=false,ultimo='rota';
function fechar(){vivo=false;host.remove();}
host.addEventListener('yd-close',fechar);

function chave(){return location.pathname+'|'+D.title;}
function enviado(t,v){var k='yd-'+t+':'+chave();try{if(v)sessionStorage.setItem(k,'1');return sessionStorage.getItem(k)==='1';}catch(e){return false;}}
function nome(t){var n=new Date(),z=function(x){return String(x).padStart(2,'0');};
  return TIPOS[t].nome+'_'+(protocolo()?protocolo()+'_':'')+n.getFullYear()+'-'+z(n.getMonth()+1)+'-'+z(n.getDate())+'_'+z(n.getHours())+'-'+z(n.getMinutes())+'-'+z(n.getSeconds())+'.png';}
async function modo(sel){var e=q(sel);if(e)return e;var b=q('#toggle_upload');if(b)b.click();return until(function(){return q(sel);},3000);}

async function envia(tipo,forca){
  if(rodando)return;
  var T=TIPOS[tipo];
  rodando=true;cancel=soPilula=false;ultimo=tipo;bR.hidden=true;bH.disabled=true;bX.hidden=false;th.replaceChildren();
  var k=chave();
  function segue(){if(!vivo||cancel)throw new Error('Envio cancelado.');if(chave()!==k)throw new Error('O chamado aberto mudou. Nada foi enviado.');}
  try{
    if(!forca&&enviado(tipo))throw new Error('O print '+T.rotulo+' deste chamado já foi enviado. Para repetir, clique em Refazer e enviar.');
    if(!T.pronto()){say(T.espera());bP.hidden=tipo!=='rota';}
    var pronto=await until(function(){return !vivo||cancel||chave()!==k||!T.vale()||T.pronto();},45000);
    bP.hidden=true;segue();
    if(!T.vale())throw new Error('A pílula não está mais vermelha. Nada foi enviado.');
    if(!pronto)throw new Error(T.falta()+' Nada foi enviado.');
    if(tipo==='rota')mostra(pilula());
    await wait(300);segue();
    say('Gerando o print...');
    var blob=await T.faz(),file=new File([blob],nome(tipo),{type:'image/png'});segue();
    th.replaceChildren();var im=el('img');im.alt='Print gerado';im.src=URL.createObjectURL(file);th.append(im);
    var inp=await modo('input#upload[type=file]');
    if(!inp)throw new Error('Campo de anexo não encontrado neste chamado. Nada foi enviado.');
    var dt=new DataTransfer();dt.items.add(file);inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));
    var up=await until(function(){var b=q('#upload_button');return b&&!b.disabled?b:null;},3000);
    if(!up)throw new Error('O Yoda não liberou o botão de envio. Nada foi enviado.');
    for(var n=5;n>0;n--){say('Enviando o print '+T.rotulo+' em '+n+'...');await wait(1000);segue();}
    if(!T.vale())throw new Error('A pílula não está mais vermelha. Nada foi enviado.');
    if(!up.isConnected||up.disabled)throw new Error('O botão de envio do Yoda não está mais disponível.');
    var ev=function(){return qa('app-new-events-card nz-comment').length;},antes=ev();
    bX.hidden=true;up.click();enviado(tipo,true);
    say('Envio acionado. Aguardando o Yoda...');
    if(await until(function(){return ev()>antes;},15000))say('Apareceu um novo evento no chamado. Confira o print nele.');
    else say('Envio acionado, mas nenhum evento novo apareceu. Confira no chamado antes de repetir.',1);
  }catch(e){say(e.message,1);}
  finally{rodando=false;bX.hidden=bP.hidden=true;bR.hidden=bH.disabled=false;}
}
function mostra(p){
  inf.hidden=false;inf.className='i '+p.cor;inf.replaceChildren(el('b','',p.t));
  if(protocolo())inf.append(el('div','','Protocolo #'+protocolo()));
  if(p.aviso)qa('.card-popup__text__date',p.aviso).forEach(function(x){inf.append(el('div','',tx(x)));});
}
async function inicio(){
  say('Lendo a pílula da rota...');bH.disabled=true;
  var ant='',desde=0,p;
  /* so decide depois de a pilula ficar 1 s sem mudar */
  var ok=await until(function(){
    if(!vivo)return true;p=pilula();var a=p?p.t+p.cor:'';
    if(a!==ant){ant=a;desde=Date.now();}
    return a&&Date.now()-desde>1000;},20000);
  if(!vivo)return;bH.disabled=false;
  if(!ok){say('A pílula da rota não carregou. Nada foi enviado.',1);return;}
  mostra(p);
  if(p.cor==='verde')say('Rota sem problema: não precisa de print da pílula.');
  else if(p.cor==='vermelho')envia('rota');
  else say('A pílula não está verde nem vermelha. Nada foi enviado; confira a rota no Yoda.',1);
}
inicio();
})();
