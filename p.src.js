/* YoAssist
   Abre um painel movel (posicao e tamanho salvos). "Iniciar analise":
   1. Pilula vermelha, rompimento individual -> print (pilula + protocolo), anexa e envia.
      Pilula vermelha, rompimento na fibra -> so avisa. Outra vermelha -> so avisa.
   2. Pilula verde -> le o hakuna (Resultados dos Testes): OLT, energia e sinal.
      Sem sinal + LOS (e so nesse caso) -> Consultar spliter: compara o cliente (numero de serie da ONU) com os outros da caixa.
      Com sinal -> Informacoes Roteador > Verificar gerencia. A gerencia do hakuna nao e confiavel e nao decide nada.
   3. Mostra o problema, as opcoes e o botao "Iniciar procedimento".
   Reiniciar e Ativar ONU so rodam depois desse clique. */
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
function tipoPilula(p){
  if(p.cor==='verde')return 'verde';
  if(p.cor!=='vermelho')return 'outro';
  var t=p.t+' '+tx(p.aviso&&q('.card-popup__text__title',p.aviso));
  return /individual/i.test(t)?'individual':/fibra/i.test(t)?'fibra':'vermelha';
}
/* hakuna: resultados dos testes */
function testes(){
  return qa('brisanet-config-report .result').map(function(r){
    var ic=q('.main > i',r),c=ic?ic.getAttribute('class')||'':'',o={nome:tx(q('span.description',r)),msg:tx(q('small.description',r)),obt:[],tudo:tx(r),
      st:/error/.test(c)?'erro':/success/.test(c)?'ok':/loading|spin/.test(c)?'carregando':'atencao'};
    qa('strong',r).forEach(function(x){if(/^Obtido/.test(tx(x)))o.obt=qa('span',x.parentElement).map(tx).filter(Boolean);});
    o.mac=(o.nome.match(/([0-9a-f]{2}:){5}[0-9a-f]{2}/i)||[''])[0].toLowerCase();
    return o;
  });
}
function valor(t,k){for(var i=0;i<t.obt.length;i++)if(t.obt[i].toLowerCase().indexOf(k)===0){var m=t.obt[i].match(/-?\d+(?:[.,]\d+)?/);return m?parseFloat(m[0].replace(',','.')):null;}return null;}
/* devolve {passo, itens:[{st,t,d}]} */
function diagnostico(ts){
  var its=[],passo='';
  function add(st,t,d){its.push({st:st,t:t,d:d||''});}
  function ruim(t){return t.st==='erro'||t.st==='atencao';}
  function det(t){return [t.msg].concat(t.obt).filter(Boolean).join(' | ');}
  ts.filter(function(t){return /manuten/i.test(t.tudo)&&(ruim(t)||/em manuten/i.test(t.tudo));}).forEach(function(t){add('erro','OLT em manutenção',det(t)||t.nome);});
  var en=ts.filter(function(t){return /falha de liga[cç][aã]o|energia|dying.?gasp|power.?(off|fail)/i.test(t.tudo)&&t.st!=='ok';});
  var sg=ts.filter(function(t){return /^Checagem de Sinal/i.test(t.nome);})[0];
  var on=ts.filter(function(t){return /^Estado da ONU/i.test(t.nome);})[0];
  var a=sg?valor(sg,'rx local'):null,b=sg?valor(sg,'rx remoto'):null,txt=sg?sg.obt.join(' '):'';
  var sem=sg&&(/sem sinal/i.test(txt)||(a===0&&b===0)),lido=sg&&!sem&&(a||b);
  var segs=[],est=on&&on.obt.length?on.obt.join(' ').replace(/^Resultado:\s*/i,''):'',de=est?'Estado da ONU: '+est+'.':'';
  var los=ts.some(function(t){return t.st!=='ok'&&/\bLOS\b/i.test(t.tudo);});
  if(!lido){
    if(en.length){passo='energia';add('erro','Falha de energia na ONU',de+' Peça para o cliente conferir a tomada e a fonte da ONU. Não precisa de print.');}
    /* unico caso que consulta o splitter; a conclusao sai junto com ele */
    else if(sem&&los)passo='splitter';
    else if(sem){passo='conferir';segs.push({st:'erro',t:'ONU sem sinal',d:'O hakuna não mostra LOS nem falha de energia. '+de});}
    else passo='consultar';
  }else{
    if(en.length)en.forEach(function(t){add('atencao','Falha de energia registrada, mas a ONU tem sinal',det(t));});
    add(ruim(sg)?'atencao':'ok','ONU com sinal'+(ruim(sg)?', mas fora do esperado':''),'RX Local '+a+' | RX Remoto '+b);
    passo='testar';
  }
  return {passo:passo,itens:its,estado:est,los:los,semSinalItens:segs,irregular:!!lido&&ruim(sg),olt:its.some(function(x){return x.t==='OLT em manutenção';})};
}
/* coletor: estrutura das telas abertas, com dados pessoais mascarados */
var VOC='onu olt cpe mac ip ipv4 ipv6 lan wan wifi ssid rx tx dbm pon gpon ghz mhz los tl1 vlan vlans rota ativa inativa inoperante sinal sem com bom ruim online offline ativo inativo ativar reiniciar reconfigurar trocar alterna modo consultar checar spliter splitter porta portas cliente clientes contrato status estado resultado obtido esperado erro falha energia manutenção manutencao desligada desligado canal canais otimizar otimização largura banda potência potencia automático automatico roteador dispositivo dispositivos conectado conectados desconectado interface nome número numero de do da dos das série serie serial hostname fabricante modelo versão uptime temperatura distância distancia última ultima visita data hora atualizar atualizado sucesso sim não nao nenhum nenhuma todos todas local remoto caixa cto informações configurações rede senha usuário bridge router deseja realmente cancelar confirmar salvar fechar aplicar ok'.split(' ');
function coleta(){
  var al={},n={mac:0,sn:0};
  function ap(t,k){k=k.toUpperCase();if(!al[k])al[k]=t+(++n[t]);return '['+al[k]+']';}
  function mk(t,livre){
    t=t.replace(/\s+/g,' ').trim();if(!t)return '';
    t=t.replace(/\S+@\S+/g,'[email]').replace(/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi,function(m){return ap('mac',m.replace(/-/g,':'));})
      .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g,'[ip]').replace(/\b(?:[0-9a-f]{0,4}:){3,7}[0-9a-f]{0,4}\b/gi,'[ipv6]')
      .replace(/\d{3}\.\d{3}\.\d{3}-\d{2}/g,'[cpf]').replace(/\(?\d{2}\)?\s?9?\d{4}-?\d{4}\b/g,'[num]');
    return t.replace(/\[[^\]]*\]|[A-Za-zÀ-ÿ0-9_]+/g,function(w){
      if(w[0]==='['&&/^\[(mac|sn|email|ip|cpf|num)/.test(w))return w;
      if(w[0]==='[')return '['+mk(w.slice(1,-1),livre)+']';
      if(/^\d+$/.test(w))return w.length>=5?'[num]':w;
      if(VOC.indexOf(w.toLowerCase())>=0)return w;
      if(/\d/.test(w)&&/[A-Za-z]/.test(w)&&w.length>=8)return ap('sn',w);
      if(livre)return w;
      return /^[A-ZÀ-Ý]/.test(w)?'Xxx':w;
    });
  }
  function serve(e){var b=e.getBoundingClientRect(),c=getComputedStyle(e);return b.width>1&&b.height>1&&b.right>0&&b.bottom>0&&b.left<innerWidth&&b.top<innerHeight&&c.visibility!=='hidden'&&c.display!=='none';}
  /* livre: rotulo de botao, coluna ou campo, e os testes, que nao tem nome de cliente */
  function anda(e,livre){
    if(e===host||/^(svg|style|script|template|noscript)$/i.test(e.tagName))return '';
    livre=livre||/^(button|th|label)$/i.test(e.tagName)||e.classList.contains('info-grid__label');
    var o='<'+e.tagName.toLowerCase();
    Array.prototype.forEach.call(e.attributes,function(x){
      if(/^(class|id|role|type|data-testid|disabled|icontype|colspan)$/.test(x.name))o+=' '+x.name+'="'+(x.name==='class'?x.value.replace(/\s*ng-(star-inserted|tns\S*|trigger\S*)/g,'').trim():x.value.replace(/\d{5,}/g,'0'))+'"';
      else if(/^(label|title|placeholder|nzpopconfirmtitle|iontooltiptitle|nztooltiptitle|aria-label)$/.test(x.name))o+=' '+x.name+'="'+mk(x.value)+'"';
    });
    if(/^(input|textarea|select)$/i.test(e.tagName))o+=' valor="'+(e.value?'preenchido':'vazio')+'"';
    o+='>';
    e.childNodes.forEach(function(k){
      if(k.nodeType===1)o+=anda(k,livre);
      else if(k.nodeType===3)o+=mk(k.data,livre);
    });
    return o+'</'+e.tagName.toLowerCase()+'>';
  }
  var L=['YOASSIST-COLETA v1'];
  qa('.cdk-overlay-container .cdk-overlay-pane,.cdk-overlay-container .ant-modal,.cdk-overlay-container .ant-drawer,nz-modal-container,nz-message-container,nz-notification-container')
    .filter(function(e,i,a){return serve(e)&&tx(e)&&!a.some(function(o){return o!==e&&o.contains(e);});}).forEach(function(e){L.push('## JANELA',anda(e));});
  var jan=L.length>1;
  ['.fiber-card','brisanet-config-report'].forEach(function(x){var e=q(x);if(e)L.push('## '+x,anda(e,x==='brisanet-config-report'));});
  return {t:L.join('\n'),jan:jan};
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
    vale:function(){var p=pilula();return p&&tipoPilula(p)==='individual';}},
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
st.textContent=':host{all:initial}*{box-sizing:border-box;font-family:system-ui,sans-serif}[hidden]{display:none!important}.p{width:330px;height:520px;min-width:250px;min-height:150px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);resize:both;overflow:hidden;display:flex;flex-direction:column;background:#fff;color:#1c2536;border:1px solid #c9d2e0;border-radius:10px;box-shadow:0 8px 30px rgba(0,21,80,.3);font-size:13px;line-height:1.4}.h{flex:none;display:flex;align-items:center;gap:8px;background:#001550;color:#fff;padding:9px 12px;font-weight:600;cursor:move;user-select:none;touch-action:none}.h span{flex:1}.f{flex:1;overflow:auto;padding:10px 12px}.b{flex:none;padding:8px 20px 12px 12px;border-top:1px solid #dde3ec}button{font-size:13px;padding:7px 10px;border:1px solid #0858ce;border-radius:6px;background:#fff;color:#0858ce;cursor:pointer}button:hover{background:#edf3fc}button:disabled{opacity:.45;cursor:default}button.m{background:#0858ce;color:#fff}.h button{border-color:#fff8;background:transparent;color:#fff;padding:3px 9px}.i{padding:7px 9px;border-radius:4px;margin-bottom:6px;background:#eef1f6;overflow-wrap:anywhere}.i.vermelho,.i.erro{background:#fde5e3}.i.verde,.i.ok{background:#e6f5ec}.i.atencao{background:#fff3d6}.i b{display:block}.r{display:flex;flex-wrap:wrap;gap:6px}.q{border:1px solid #0858ce;border-radius:6px;padding:9px 10px;margin-bottom:8px}.q b{display:block;margin-bottom:3px}.q ol{margin:5px 0;padding-left:20px}.q .r{margin-top:8px}.bu{position:relative;margin-bottom:9px}.bu svg{position:absolute;left:9px;top:8px;width:16px;height:16px;fill:none;stroke:#46505f;stroke-width:1.6;stroke-linecap:round}.bu input{width:100%;font-size:13px;padding:7px 8px 7px 31px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536}button.c{padding:4px 9px;border-color:#9aa8bd;border-radius:14px;color:#1c2536}button.c[aria-pressed=true]{background:#001550;border-color:#001550;color:#fff}.q textarea{resize:vertical;width:100%;font-size:13px;padding:6px 8px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536;margin-top:8px}.q label{display:block;margin-top:8px}summary{cursor:pointer;margin-top:8px}.s{min-height:18px;margin-bottom:6px}.s.e{color:#b3261e}img{max-width:100%;border:1px solid #c9d2e0;border-radius:4px;margin:0 0 8px;display:block}';
var p=el('div','p'),h=el('div','h'),f=el('div','f'),bb=el('div','b'),s=el('div','s'),th=el('div'),inf=el('div','i'),lst=el('div'),tb=el('div'),r=el('div','r');
s.setAttribute('role','status');
function btn(t,fn,c){var b=el('button',c||'',t);b.type='button';b.onclick=fn;return b;}
function say(m,e){s.textContent=m;s.className='s'+(e?' e':'');}
var bI=btn('Iniciar análise',function(){analisa();},'m'),bX=btn('Cancelar envio',function(){cancel=true;}),bR=btn('Refazer e enviar',function(){envia(ultimo,true);}),
  bP=btn('Enviar só a pílula',function(){soPilula=true;}),bH=btn('Print hakuna',function(){envia('hk');}),bC=btn('Coletar tela',coletar),bV=btn('Parar re-verificação',function(){paraRev=true;});
var paraRev=false;bV.hidden=true;
bX.hidden=bR.hidden=bP.hidden=inf.hidden=true;
h.append(el('span','','YoAssist'),btn('Fechar',fechar));
r.append(bI,bV,bR,bP,bX,bH,bC);f.append(s,inf,lst,tb,th);bb.append(r);p.append(h,f,bb);sh.append(st,p);
/* digitar no painel nao aciona atalhos do Yoda */
['keydown','keypress','keyup'].forEach(function(e){p.addEventListener(e,function(x){x.stopPropagation();});});
D.body.appendChild(host);
var vivo=true,cancel=false,rodando=false,soPilula=false,ultimo='rota';
/* posicao e tamanho */
var RECENTE=15; /* minutos: ultima resposta do roteador ainda conta como agora */
var REV=10,PAUSA=3000; /* re-verificacoes do sinal e intervalo */
var TENTA=3; /* consultas ao splitter quando ninguem aparece com sinal */
var ESPERA=120000; /* entre reiniciar e ativar */
var LS='yoassist-painel',arr=null;
function salvo(){try{return JSON.parse(localStorage.getItem(LS))||{};}catch(e){return {};}}
function guarda(){if(!vivo)return;var b=p.getBoundingClientRect();try{localStorage.setItem(LS,JSON.stringify({x:Math.round(b.left),y:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height)}));}catch(e){}}
function poe(x,y){
  var b=p.getBoundingClientRect();
  host.style.right='auto';
  host.style.left=Math.max(0,Math.min(x,innerWidth-b.width))+'px';host.style.top=Math.max(0,Math.min(y,innerHeight-b.height))+'px';
}
var m0=salvo();
if(m0.w>0&&m0.h>0){p.style.width=m0.w+'px';p.style.height=m0.h+'px';}
if(isFinite(m0.x)&&isFinite(m0.y))poe(m0.x,m0.y);
h.addEventListener('pointerdown',function(e){if(e.button||e.target.closest('button'))return;var b=p.getBoundingClientRect();arr={x:e.clientX-b.left,y:e.clientY-b.top};h.setPointerCapture(e.pointerId);});
h.addEventListener('pointermove',function(e){if(arr)poe(e.clientX-arr.x,e.clientY-arr.y);});
['pointerup','pointercancel'].forEach(function(v){h.addEventListener(v,function(){if(arr){arr=null;guarda();}});});
/* so o arraste do canto grava tamanho; a janela do navegador menor nao altera o que foi salvo */
var tam=null;
p.addEventListener('pointerdown',function(){var b=p.getBoundingClientRect();tam=b.width+'x'+b.height;});
function solta(){if(tam===null)return;var b=p.getBoundingClientRect();if(tam!==b.width+'x'+b.height)guarda();tam=null;}
addEventListener('pointerup',solta,true);addEventListener('mouseup',solta,true);
function janela(){if(host.style.left){var b=p.getBoundingClientRect();poe(b.left,b.top);}}
addEventListener('resize',janela);
function fechar(){vivo=false;removeEventListener('pointerup',solta,true);removeEventListener('mouseup',solta,true);removeEventListener('resize',janela);host.remove();}
host.addEventListener('yd-close',fechar);

function chave(){return location.pathname+'|'+D.title;}
function enviado(t,v){var k='yd-'+t+':'+chave();try{if(v)sessionStorage.setItem(k,'1');return sessionStorage.getItem(k)==='1';}catch(e){return false;}}
function nome(t){var n=new Date(),z=function(x){return String(x).padStart(2,'0');};
  return TIPOS[t].nome+'_'+(protocolo()?protocolo()+'_':'')+n.getFullYear()+'-'+z(n.getMonth()+1)+'-'+z(n.getDate())+'_'+z(n.getHours())+'-'+z(n.getMinutes())+'-'+z(n.getSeconds())+'.png';}
async function modo(sel){var e=q(sel);if(e)return e;var b=q('#toggle_upload');if(b)b.click();return until(function(){return q(sel);},3000);}

async function envia(tipo,forca){
  if(rodando)return;
  var T=TIPOS[tipo],volta=foto(),duvida=false;
  rodando=true;cancel=soPilula=false;ultimo=tipo;bR.hidden=true;bI.disabled=bH.disabled=true;bX.hidden=false;th.replaceChildren();
  var k=chave();
  function segue(){if(!vivo||cancel)throw new Error('Envio cancelado.');if(chave()!==k)throw new Error('O chamado aberto mudou. Nada foi enviado.');}
  try{
    if(!forca&&enviado(tipo))throw new Error('O print '+T.rotulo+' deste chamado já foi enviado. Para repetir, clique em Refazer e enviar.');
    if(!T.pronto()){say(T.espera());bP.hidden=tipo!=='rota';}
    var pronto=await until(function(){return !vivo||cancel||chave()!==k||!T.vale()||T.pronto();},45000);
    bP.hidden=true;segue();
    if(!T.vale())throw new Error('A pílula não mostra mais rompimento individual. Nada foi enviado.');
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
    if(!T.vale())throw new Error('A pílula não mostra mais rompimento individual. Nada foi enviado.');
    if(!up.isConnected||up.disabled)throw new Error('O botão de envio do Yoda não está mais disponível.');
    var ev=function(){return qa('app-new-events-card nz-comment').length;},antes=ev();
    bX.hidden=true;up.click();enviado(tipo,true);
    say('Envio acionado. Aguardando o Yoda...');
    if(await until(function(){return ev()>antes;},15000))say('Apareceu um novo evento no chamado. Confira o print nele.');
    else duvida=true,say('Envio acionado, mas nenhum evento novo apareceu. Confira no chamado antes de repetir.',1);
  }catch(e){say(e.message,1);}
  /* envio sem confirmacao: nao mexe no anexo, pode ainda estar subindo */
  finally{try{await volta(duvida);}catch(e){}rodando=false;bX.hidden=bP.hidden=true;bR.hidden=bI.disabled=bH.disabled=false;}
}
function mostra(p){
  inf.hidden=false;inf.className='i '+p.cor;inf.replaceChildren(el('b','',p.t));
  if(protocolo())inf.append(el('div','','Protocolo #'+protocolo()));
  if(p.aviso)qa('.card-popup__text__date',p.aviso).forEach(function(x){inf.append(el('div','',tx(x)));});
}
function item(x){var d=el('div','i '+x.st);d.append(el('b','',x.t));if(x.d)d.append(el('div','',x.d));lst.append(d);}
/* espera a leitura ficar parada; para se o painel fechar ou o chamado mudar */
async function firme(le,parado,max,k){
  var ant='',desde=Date.now(),v;
  var ok=await until(function(){
    if(!vivo||chave()!==k)return true;
    v=le();var a=v?JSON.stringify(v[0]):'';
    if(a!==ant){ant=a;desde=Date.now();}
    return a&&!v[2]&&Date.now()-desde>=parado;},max);
  if(!vivo)throw null;
  if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');
  return ok?v[1]:null;
}
/* guarda aba, rolagem e modo da mensagem; volta() deixa a pagina como estava */
function foto(){
  function abas(){return qa('.fiber-card ion-tab button');}
  function sel(){return abas().filter(function(b){return /tab-selected/.test(b.className);})[0];}
  var k=chave(),n=tx(sel()),anexo=!!q('input#upload'),rol=[D.scrollingElement].concat(qa('.outlet,.fiber-card__body,brisanet-config-report .card *')).filter(function(e){return e&&(e.scrollTop||e===D.scrollingElement);}).map(function(e){return [e,e.scrollTop];});
  return async function(mantemAnexo){
    if(chave()!==k)return;
    await fechaSin();await fechaSp();await fechaGer();
    if(chave()!==k)return;
    var a=sel(),b=n&&abas().filter(function(x){return tx(x)===n;})[0];
    if(b&&a!==b){var c=q('.fiber-card__body'),h=c?c.innerHTML:'';b.click();await until(function(){var d=q('.fiber-card__body');return d&&d.innerHTML!==h;},3000);}
    if(!anexo&&!mantemAnexo&&chave()===k&&q('input#upload')){var u=q('#toggle_upload');if(u)u.click();}
    rol.forEach(function(x){if(x[0].isConnected)x[0].scrollTop=x[1];});
  };
}
async function analisa(){
  if(rodando)return;
  var volta=foto();
  rodando=true;bI.disabled=bH.disabled=true;bR.hidden=inf.hidden=true;lst.replaceChildren();tb.replaceChildren();th.replaceChildren();
  var k=chave(),print=false,dg=null;
  try{
    say('1/3 Checando a pílula da rota...');
    var pl=await firme(function(){var x=pilula();return x&&[[x.t,x.cor],x];},1000,20000,k);
    if(!pl)throw new Error('A pílula da rota não carregou. Atualize o chamado e tente de novo.');
    mostra(pl);var t=tipoPilula(pl);
    if(t==='individual'){print=true;textos(['individual']);}
    else if(t==='fibra'){item({st:'erro',t:'Rompimento na fibra',d:'Rota inoperante. Não precisa de print e o chamado não deve ir para o suporte externo.'});say('Análise concluída.');textos(['fibra']);}
    else if(t==='vermelha'){item({st:'erro',t:'Pílula vermelha não reconhecida: '+pl.t,d:'Não é rompimento individual nem na fibra. Nenhum print foi enviado; confira no Yoda.'});say('Análise concluída.');textos([]);}
    else if(t==='outro'){item({st:'atencao',t:'Situação da rota não confirmada: '+pl.t,d:'A pílula não está verde nem vermelha. Teste a rota de novo no Yoda.'});say('Análise interrompida na pílula.',1);}
    else{
      say('2/3 Lendo o hakuna...');
      var ts=await firme(function(){var x=testes();return x.length?[x.map(function(y){return y.tudo+y.st;}),x,x.some(function(y){return y.st==='carregando';})||!!q('brisanet-config-report .ant-spin-spinning,brisanet-config-report .anticon-loading')]:null;},2000,45000,k);
      var pend=!ts;if(pend)ts=testes();
      if(pend&&ts.length)throw new Error('Os testes do hakuna não terminaram de carregar. Inicie a análise de novo.');
      dg=diagnostico(ts);dg.itens.forEach(item);
      var passo=dg.passo,mac='';
      var seg=dg.semSinalItens?dg.semSinalItens.slice():[],comSp=false;
      if(passo==='consultar'){
        say('3/3 O hakuna não mostrou o sinal. Consultando o sinal da ONU...');
        var cs=await consultaSinal(k),de=dg.estado?' Estado da ONU: '+dg.estado+'.':'';
        if(cs.tem){item({st:'ok',t:'ONU com sinal',d:rx(cs)+', pelo Consultar sinal. O hakuna não mostrou o sinal.'});passo='testar';}
        else if(cs.sem&&dg.los)passo='splitter';
        else if(cs.sem){seg.push({st:'erro',t:'ONU sem sinal',d:'Pelo Consultar sinal. O hakuna não mostra LOS nem falha de energia.'+de});passo='conferir';}
        else{seg.push({st:'atencao',t:'Sinal da ONU não verificado',d:'O hakuna não mostrou o sinal. '+cs.erro+de});passo='conferir';}
      }
      if(passo==='splitter'){
        say('3/3 Consultando o splitter...');
        comSp=true;
        var sp=conclui(dg,await splitter(k));passo=sp.passo;if(passo==='testar')sp.itens.forEach(item);else seg=sp.itens;
      }
      /* nenhuma consulta mostrou sinal: a gerencia diz se e real ou bug visual */
      if(passo!=='testar'&&passo!=='energia'){
        say('3/3 Sem sinal nas consultas. Conferindo a última resposta do roteador...');
        var gs=await gerencia(k),c=gs.cru;
        if(c.ok&&c.min!==null&&c.min<=RECENTE){
          var rv=await reverifica(k,comSp),ur='Roteador com gerência, última resposta: '+c.data+' ('+ha(c.min)+').';
          if(rv.tem){
            item({st:'ok',t:'ONU com sinal',d:rx(rv)+', pelo '+rv.de+', na re-verificação '+rv.n+'. A falta de sinal era bug visual.'});
            gs.itens.forEach(item);passo=gs.passo==='conferir'?'roteador':gs.passo;mac=gs.mac;
          }else{
            item({st:'atencao',t:'Provável bug visual do sinal',d:ur+(rv.parou?' Re-verificação parada por você.':' O sinal não apareceu em '+rv.n+' re-verificações.')+(rv.atu?'':' O botão de atualizar do Yoda não respondeu.')});
            passo='bug';
          }
        }else{
          seg.forEach(item);
          item({st:'atencao',t:c.lida?(c.ok?'Roteador sem resposta recente':'Roteador sem gerência'):'Gerência não verificada',
            d:c.lida?(c.data?'Última resposta: '+c.data+(c.min===null?'':' ('+ha(c.min)+')')+'.':'Sem data de última resposta.'):(gs.itens[0]||{}).d});
        }
      }else if(passo==='testar'){
        say('3/3 Verificando a gerência do roteador...');
        var g=await gerencia(k);passo=g.passo==='conferir'?'roteador':g.passo;mac=g.mac;g.itens.forEach(item);
      }
      say('Análise concluída.');
      opcoes(passo,mac,k,dg.olt?['olt']:[],dg.irregular);
    }
  }catch(e){if(e)say(e.message,1);}
  finally{try{await volta();}catch(e){}rodando=false;bI.disabled=bH.disabled=false;}
  if(print&&vivo)envia('rota');
}
/* ---- textos de registro ---- */
/* lidos do .xlsx escolhido (ou colados) e salvos so neste navegador; nada vai para a internet */
var LT='yoassist-registros';
try{localStorage.removeItem('yoassist-textos');}catch(e){}
/* situacao -> titulos dos cards (sem acento, minusculo) */
var TIT={individual:/^fibra rompida/,fibra:/^rota inoperante/,rota:/^rota inoperante/,olt:/^olt\b/,energia:/energia|falha de liga|desligad/,los:/^los\b/,irregular:/sinal irregular/,
  gerencia:/^sem gerencia/,cabo:/^cabo cone\w* errado/,normal:/^(sem acesso|lentidao)/};
function nor(t){return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function lido(){try{var x=JSON.parse(localStorage.getItem(LT));return x&&Array.isArray(x.cats)&&Array.isArray(x.cards)?x:null;}catch(e){return null;}}
/* celulas copiadas do Planilhas: tab entre colunas, aspas quando a celula tem quebra de linha */
function tabela(t){
  var L=[],l=[],i=0,m;t=t.replace(/\r\n?/g,'\n');
  while(i<t.length){
    var c;
    if(t[i]==='"'&&(m=/^"((?:[^"]|"")*)"(?=\t|\n|$)/.exec(t.slice(i)))){c=m[1].replace(/""/g,'"');i+=m[0].length;}
    else{m=/^[^\t\n]*/.exec(t.slice(i));c=m[0];i+=c.length;}
    l.push(c);
    if(t[i]==='\t'){i++;if(i===t.length)l.push('');}
    else{L.push(l);l=[];i++;}
  }
  if(l.length)L.push(l);
  return L;
}
function colunas(L,aba,cs){
  L=L.slice();var h=(L.shift()||[]).map(nor),p=cs.map(function(c){var i=h.findIndex(function(x){return c.test(x);});if(i<0)throw new Error('Não achei os títulos das colunas em '+aba+'. A primeira linha precisa ter os títulos.');return i;});
  return L.map(function(l){return p.map(function(i){return (l[i]||'').trim();});});
}
/* leitor minimo de .xlsx: devolve as linhas das abas pedidas */
async function xlsx(arq,abas){
  if(arq.size>15e6)throw new Error('Arquivo grande demais.');
  var u=new Uint8Array(await arq.arrayBuffer()),v=new DataView(u.buffer),n=u.length,e=-1,dir={},td=new TextDecoder();
  for(var i=n-22;i>=0&&i>n-65600;i--)if(v.getUint32(i,true)===0x06054b50){e=i;break;}
  if(e<0)throw new Error('Este arquivo não é um .xlsx. No Planilhas, use Arquivo > Fazer download > Microsoft Excel.');
  for(var p=v.getUint32(e+16,true),k=v.getUint16(e+10,true);k>0;k--){
    var a=v.getUint16(p+28,true);
    dir[td.decode(u.subarray(p+46,p+46+a))]={m:v.getUint16(p+10,true),t:v.getUint32(p+20,true),o:v.getUint32(p+42,true)};
    p+=46+a+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  async function xml(nome){
    var d=dir[nome];if(!d)return null;
    var o=d.o+30+v.getUint16(d.o+26,true)+v.getUint16(d.o+28,true),b=u.subarray(o,o+d.t);
    if(d.m===8)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return new DOMParser().parseFromString(td.decode(b),'application/xml');
  }
  function els(x,t){return Array.prototype.slice.call(x.getElementsByTagNameNS('*',t));}
  function txt(x){return els(x,'t').filter(function(y){return y.parentNode.localName!=='rPh';}).map(function(y){return y.textContent;}).join('');}
  var wb=await xml('xl/workbook.xml'),rl=await xml('xl/_rels/workbook.xml.rels'),ss=await xml('xl/sharedStrings.xml');
  if(!wb||!rl)throw new Error('Não consegui abrir a planilha.');
  var str=ss?els(ss,'si').map(txt):[],res=[];
  for(var j=0;j<abas.length;j++){
    var f=els(wb,'sheet').filter(function(x){return nor(x.getAttribute('name'))===nor(abas[j]);})[0];
    if(!f)throw new Error('Não achei a aba '+abas[j]+' no arquivo.');
    var id=f.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    var al=els(rl,'Relationship').filter(function(x){return x.getAttribute('Id')===id;})[0].getAttribute('Target');
    var x=await xml(al[0]==='/'?al.slice(1):'xl/'+al);
    res.push(els(x,'row').map(function(w){
      var l=[];
      els(w,'c').forEach(function(c){
        var r=(c.getAttribute('r')||'').replace(/\d/g,''),q=0,t=c.getAttribute('t'),y=els(c,'v')[0];
        if(r)for(var z=0;z<r.length;z++)q=q*26+r.charCodeAt(z)-64;else q=l.length+1;
        l[q-1]=t==='s'?str[+y.textContent]||'':t==='inlineStr'?txt(c):y?y.textContent:'';
      });
      return Array.from(l,function(y){return y||'';});
    }).filter(function(l){return l.some(Boolean);}));
  }
  return res;
}
function importa(a,b){
  var cats=colunas(a,'Protocolos_Categorias',[/^id$/,/^(nome|titulo|categoria)$/]).filter(function(x){return x[0]&&x[1];}).map(function(x){return {id:x[0],nome:x[1]};});
  var cards=colunas(b,'Protocolos_Cards',[/^id categoria$/,/^titulo$/,/^conteudo$/]).filter(function(x){return x[1]&&x[2];}).map(function(x){return {cat:x[0],titulo:x[1],texto:x[2]};});
  if(!cats.length||!cards.length)throw new Error('As abas coladas estão sem linhas.');
  var x={cats:cats,cards:cards};
  try{localStorage.setItem(LT,JSON.stringify(x));}catch(e){throw new Error('O navegador não deixou salvar os textos.');}
  return x;
}
function formTextos(sits){
  var c=el('div','q');tb.replaceChildren(c);
  function pronto(x){textos(sits);say(x.cats.length+' categorias e '+x.cards.length+' textos salvos.');}
  var fi=el('input');fi.type='file';fi.accept='.xlsx';fi.hidden=true;fi.setAttribute('aria-label','Arquivo da planilha');
  fi.onchange=async function(){
    var q=fi.files[0];fi.value='';if(!q)return;
    say('Lendo a planilha...');
    try{var L=await xlsx(q,['Protocolos_Categorias','Protocolos_Cards']);if(vivo)pronto(importa(L[0],L[1]));}catch(e){say(e.message,1);}
  };
  c.append(el('b','','Importar textos de registro'),el('div','','Escolha a planilha baixada em .xlsx, com as abas Protocolos_Categorias e Protocolos_Cards. Fica salvo só neste navegador.'),fi);
  var z=el('div','r'),o=el('details');
  z.append(btn('Escolher planilha',function(){fi.click();},'m'));
  if(lido())z.append(btn('Cancelar',function(){textos(sits);}));
  c.append(z,o);o.append(el('summary','','Ou colar as abas'));
  function campo(n){var l=el('label','',n),i=el('textarea');i.rows=3;l.append(i);o.append(l);return i;}
  var a=campo('Protocolos_Categorias'),b=campo('Protocolos_Cards'),w=el('div','r');
  w.append(btn('Salvar textos',function(){try{pronto(importa(tabela(a.value),tabela(b.value)));}catch(e){say(e.message,1);}}));o.append(w);
}
/* sem card com o titulo certo: procura por palavras em titulo, categoria e texto */
var PAL={individual:['fibra rompida','rompimento'],fibra:['rota inoperante','rompimento'],rota:['rota inoperante'],olt:['olt','manutencao'],energia:['energia','tomada','desligad','falha de liga'],los:['los','sem sinal'],
  irregular:['sinal irregular','sinal alto','atenuad'],gerencia:['gerencia'],cabo:['cabo'],normal:['sem acesso','lentidao'],semsinal:['sem sinal','los','sem acesso'],roteador:['gerencia','roteador']};
function tem(t,w){return (' '+t).indexOf(' '+w)>=0;}
function sugestoes(x,sits){
  var a=x.cards.filter(function(b){return sits.some(function(s){return TIT[s]&&TIT[s].test(nor(b.titulo));});});
  var f=sits.filter(function(s){return !x.cards.some(function(b){return TIT[s]&&TIT[s].test(nor(b.titulo));});}),p=[];
  x.cards.forEach(function(b){
    if(a.indexOf(b)>=0)return;
    var c=x.cats.filter(function(y){return y.id===b.cat;})[0],n=0;
    f.forEach(function(s){(PAL[s]||[]).forEach(function(w){n+=(tem(nor(b.titulo),w)?3:0)+(c&&tem(nor(c.nome),w)?2:0)+(tem(nor(b.texto),w)?1:0);});});
    if(n)p.push([n,b]);
  });
  p.sort(function(m,n){return n[0]-m[0];});
  return a.concat(p.slice(0,4).map(function(y){return y[1];}));
}
function textos(sits){
  var x=lido();if(!x){formTextos(sits);return;}
  var c=el('div','q'),g=el('div'),cz=el('div','r'),bu=el('div','bu'),i=el('input'),sel=null;tb.replaceChildren(c);
  var sug=sugestoes(x,sits||[]);
  function cartoes(t,k,vazio){
    var z=el('div','r'),max=30;k.slice(0,max).forEach(function(b){var y=btn(b.titulo,function(){insere(b.texto);});y.title=b.texto;z.append(y);});
    g.append(el('b','',t),k.length?z:el('div','',vazio));
    if(k.length>max)g.append(el('div','','Mais '+(k.length-max)+'. Digite outra palavra para filtrar.'));
  }
  function mostraT(){
    var w=nor(i.value).split(' ').filter(Boolean),cs=x.cats;
    g.replaceChildren();
    function bate(t){t=nor(t);return w.every(function(y){return t.indexOf(y)>=0;});}
    if(w.length){
      cs=x.cats.filter(function(a){return bate(a.nome);});
      var k=x.cards.filter(function(b){var a=x.cats.filter(function(y){return y.id===b.cat;})[0];return bate(b.titulo+' '+b.texto+' '+(a?a.nome:''));});
      /* titulo primeiro, depois texto */
      k=k.filter(function(b){return bate(b.titulo);}).concat(k.filter(function(b){return !bate(b.titulo);}));
      cartoes('Resultados ('+k.length+')',k,'Nada encontrado.');
    }else if(sel)cartoes(sel.nome,x.cards.filter(function(b){return b.cat===sel.id;}),'Nenhum texto nesta categoria.');
    else cartoes('Registro sugerido',sug,'Nenhum texto combina com esta situação. Pesquise ou escolha uma categoria.');
    cz.replaceChildren();
    cs.forEach(function(a){var y=btn(a.nome,function(){sel=sel===a&&!w.length?null:a;i.value='';mostraT();},'c');y.setAttribute('aria-pressed',String(sel===a&&!w.length));cz.append(y);});
    ct.hidden=!cs.length;
  }
  var N='http://www.w3.org/2000/svg',v=D.createElementNS(N,'svg'),d=D.createElementNS(N,'path');
  v.setAttribute('viewBox','0 0 16 16');v.setAttribute('aria-hidden','true');d.setAttribute('d','M7 2a5 5 0 1 0 0 10A5 5 0 0 0 7 2m3.6 8.6L14 14');v.append(d);
  i.type='search';i.placeholder='Pesquisar categoria ou texto';i.setAttribute('aria-label','Pesquisar categoria ou texto');i.oninput=function(){sel=null;mostraT();};
  bu.append(v,i);var ct=el('b','','Categorias'),z=el('div','r');ct.style.marginTop='10px';
  z.append(btn('Atualizar textos',function(){formTextos(sits);}));
  c.append(bu,g,ct,cz,z);mostraT();
}
/* coloca o texto na caixa de mensagem; nao envia */
async function insere(t){
  if(rodando){say('Espere a etapa atual terminar para inserir o texto.',1);return;}
  rodando=true;bI.disabled=bH.disabled=true;
  try{
    var k=chave(),m=await modo('app-new-events-card .card-footer textarea');
    if(!vivo)return;
    if(!m||chave()!==k)throw new Error('Caixa de mensagem não encontrada neste chamado.');
    var v=m.value.trim()?m.value.replace(/\s+$/,'')+'\n\n'+t:t;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(m,v);
    m.dispatchEvent(new Event('input',{bubbles:true}));m.focus();
    if(m.value!==v)throw new Error('O Yoda não aceitou o texto inteiro. Confira a mensagem.');
    say(/X{3,}/.test(t)?'Texto inserido. Troque o XXXX antes de enviar.':'Texto inserido na mensagem. Revise e envie.');
  }catch(e){say(e.message,1);}
  finally{rodando=false;bI.disabled=bH.disabled=false;}
}

/* ---- opcoes e procedimentos ---- */
function caixa(t,d,passos,bts){
  var c=el('div','q');c.append(el('b','',t));if(d)c.append(el('div','',d));
  if(passos){var o=el('ol');passos.forEach(function(x){o.append(el('li','',x));});c.append(o);}
  if(bts){var z=el('div','r');z.append.apply(z,bts);c.append(z);}
  lst.append(c);c.scrollIntoView({block:'nearest'});return c;
}
/* Consultar sinal: usado quando o hakuna nao mostra o sinal ou o splitter vem todo sem sinal */
var jSin=null,colSin='';
function janelas(){return qa('.ant-modal,.ant-drawer-content,.cdk-overlay-pane').filter(function(e){return visivel(e)&&tx(e)&&!q('.ant-tooltip',e);});}
async function fechaSin(){
  var e=jSin;if(!e)return;
  if(e.isConnected&&visivel(e)){
    var b=q('.ant-modal-close,.ant-drawer-close',e)||qa('button',e).filter(function(x){return /^fechar$/i.test(tx(x));})[0];
    if(b){b.click();await until(function(){return !e.isConnected||!visivel(e);},3000);}
  }
  jSin=null;
}
/* RX/sinal seguido de valor negativo; TX nunca conta como sinal */
function leSin(t){
  var o={l:null,r:null,sem:/sem sinal/i.test(t)};
  function pega(re){var m=t.match(re);if(!m)return null;var n=parseFloat(m[1].replace(',','.'));return n<=-5&&n>=-60?n:null;}
  o.l=pega(/(?:rx|sinal)\s*(?:local|\(?onu\)?)\D{0,20}?(-\d+(?:[.,]\d+)?)/i);
  o.r=pega(/(?:rx|sinal)\s*(?:remot[oa]|\(?olt\)?)\D{0,20}?(-\d+(?:[.,]\d+)?)/i);
  if(o.l===null&&o.r===null)o.l=pega(/\brx\b(?!\s*(?:local|remot))[^\d-]{0,20}(-\d+(?:[.,]\d+)?)/i);
  o.tem=o.l!==null||o.r!==null;if(o.tem)o.sem=false;
  if(!o.tem&&/(?:rx|sinal)\s*local\D{0,20}?(?:--|0(?:[.,]0+)?(?![\d.,]))/i.test(t))o.sem=true;
  return o;
}
async function consultaSinal(k,max){
  function v2(){if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');}
  var o={tem:false,sem:false,erro:''},b,hk=function(){var t=testes().filter(function(x){return /^Checagem de Sinal/i.test(x.nome);})[0];return t?t.tudo:'';};
  try{b=await botao('Consultar sinal',k,'onu');}catch(e){v2();o.erro=e.message;return o;}
  v2();
  var antes=janelas(),av=avisos(),h0=hk(),ant=null,desde=Date.now(),t='',onde='';
  b.click();
  await until(function(){
    if(!vivo||chave()!==k)return true;
    var e=janelas().filter(function(x){return antes.indexOf(x)<0;}).filter(function(x,i,a){return !a.some(function(y){return y!==x&&y.contains(x);});})[0];
    if(e){jSin=e;t=(e.innerText||'').replace(/\s+/g,' ').trim();onde='janela';if(qa('.ant-spin-spinning,.anticon-loading,[class*=skeleton]',e).some(visivel))return false;}
    else if(hk()!==h0){t=hk();onde='hakuna';}
    else{var n=avisos().filter(function(x){return av.indexOf(x)<0&&tx(x);})[0];if(n){t=tx(n);onde='aviso';}}
    if(!t)return false;
    if(t!==ant){ant=t;desde=Date.now();}
    var z=leSin(t),p=Date.now()-desde;
    return z.tem||z.sem?p>=1500:p>=10000;},max||45000);
  v2();
  var z=leSin(t);o.l=z.l;o.r=z.r;o.tem=z.tem;o.sem=z.sem;
  if(!t)o.erro='O Yoda não respondeu ao Consultar sinal.';
  else if(!o.tem&&!o.sem){o.erro=onde==='aviso'?'Consultar sinal: '+t:'Não reconheci o resultado do Consultar sinal.';if(jSin)colSin=coleta().t;}
  await fechaSin();
  return o;
}
function rx(o){return 'RX Local '+(o.l==null?'--':o.l)+' | RX Remoto '+(o.r==null?'--':o.r);}
/* consulta o splitter e le a tabela ONUs do Splitter */
function janelaSp(){return qa('.ant-modal,.cdk-overlay-pane').filter(function(e){return visivel(e)&&/ONUs do Splitter/i.test(tx(e));}).pop()||null;}
async function fechaSp(){
  var e=janelaSp();if(!e)return;
  var b=q('.ant-modal-close',e)||qa('button',e).filter(function(x){return /^(fechar|x|)$/i.test(tx(x));})[0];
  if(b){b.click();await until(function(){return !janelaSp();},3000);}
}
function leSp(e){
  var h=qa('th',e).map(function(x){return nor(tx(x));}),i=h.indexOf('sinal local'),j=h.indexOf('sinal remoto'),z=h.indexOf('serial');
  if(i<0||j<0||z<0)return null;
  function num(t){t=t.replace(',','.');return /^-?\d+(\.\d+)?$/.test(t)&&+t!==0?+t:null;}
  return qa('tbody tr',e).map(function(l){return qa('td',l).map(tx);}).filter(function(l){return l.length===h.length&&/[A-Z0-9]{6,}/i.test(l[z]);})
    .map(function(l){return {s:l[z].toUpperCase(),l:num(l[i]),r:num(l[j])};});
}
async function splitter(k,uma){
  function v2(){if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');}
  function com(x){return x.l!==null||x.r!==null;}
  var o={ser:'',L:[],eu:null,n:0,erro:''};
  for(var t=1;t<=(uma?1:TENTA);t++){
    if(t>1){
      /* a consulta pode vir sem atualizar: repete quando ninguem tem sinal ou o cliente nao aparece */
      for(var w=10;w>0;w--){say('3/3 '+(o.eu?'Ninguém com sinal no splitter':'Cliente não apareceu no splitter')+'. Repetindo em '+w+' s ('+t+'/'+TENTA+')...');await wait(1000);v2();}
      say('3/3 Consultando o splitter ('+t+'/'+TENTA+')...');
    }
    await fechaSp();
    if(t>1){await atualiza(k);await wait(PAUSA);v2();}
    var b;
    try{b=await botao('Consultar spliter',k,'onu');}catch(e){v2();o.erro=e.message;return o;}
    v2();
    qa('.fiber-card .info-grid__cell').forEach(function(c){var m=tx(c).match(/^N[uú]mero de s[eé]rie\s*([A-Z0-9]{6,})/i);if(m)o.ser=m[1].toUpperCase();});
    b.click();
    var ant=null,desde=Date.now(),L=null;
    var ok=await until(function(){
      if(!vivo||chave()!==k)return true;
      var e=janelaSp();if(!e||q('.ant-spin-spinning,.anticon-loading',e))return false;
      var x=leSp(e),a=x?JSON.stringify(x):'';if(a!==ant){ant=a;desde=Date.now();}
      L=x;return x&&Date.now()-desde>=(x.length?1500:6000);},45000);
    v2();
    if(!ok){o.erro=janelaSp()?'A consulta do splitter não terminou.':'A janela do splitter não abriu.';await fechaSp();return o;}
    /* tabela com mais de uma pagina */
    for(var g=0;g<20;g++){
      var pr=q('.ant-pagination-next:not(.ant-pagination-disabled)',janelaSp()||D.createElement('i'));if(!pr)break;
      var antes=JSON.stringify(leSp(janelaSp()));(q('a,button',pr)||pr).click();
      if(!await until(function(){var e=janelaSp();return e&&JSON.stringify(leSp(e))!==antes;},3000)){o.erro='Não consegui ler todas as páginas do splitter.';await fechaSp();return o;}
      v2();(leSp(janelaSp())||[]).forEach(function(x){if(!L.some(function(y){return y.s===x.s;}))L.push(x);});
    }
    await fechaSp();
    o.L=L;o.n=t;o.eu=L.filter(function(x){return x.s===o.ser;})[0]||null;
    if(o.eu&&L.some(com))break;
    /* caixa toda sem sinal pode ser bug do splitter: confirma pelo Consultar sinal antes de repetir */
    if(!o.sin&&!uma){say('3/3 Splitter sem resposta útil. Consultando o sinal da ONU...');o.sin=await consultaSinal(k);if(o.sin.tem)break;}
  }
  if(!o.ser)o.erro='Não achei o número de série da ONU no Yoda.';
  else if(!o.L.length)o.erro='O splitter não retornou nenhuma ONU.';
  else if(!o.eu)o.erro='A ONU '+o.ser+' não aparece no splitter ('+o.L.length+' ONUs, '+o.L.filter(com).length+' com sinal).';
  o.out=o.L.filter(function(x){return x!==o.eu;});o.oc=o.out.filter(com).length;o.tem=!!o.eu&&com(o.eu);
  return o;
}
/* junta hakuna e splitter em um resultado */
function conclui(dg,o){
  var its=[];
  function add(st,t,d){its.push({st:st,t:t,d:d||''});}
  function fim(p){return {passo:p,itens:its};}
  var est=dg.estado?'Estado da ONU: '+dg.estado+'.':'';
  if(o.sin&&o.sin.tem){
    add('ok','ONU com sinal',rx(o.sin)+', pelo Consultar sinal. '+(o.erro?o.erro:'O splitter mostra a caixa toda sem sinal e parece desatualizado.'));
    return fim('testar');
  }
  var cs=o.sin?(o.sin.sem?' O Consultar sinal também mostra sem sinal.':' '+o.sin.erro):'';
  if(o.erro){add('erro','ONU sem sinal, com LOS',est+cs);add('atencao','Splitter não analisado',o.erro);return fim('conferir');}
  var N=o.out.length,sem=N-o.oc,res=N?o.oc+' de '+N+(N===1?' outro cliente':' outros clientes')+' da caixa com sinal.':'Este é o único cliente na caixa.';
  if(o.tem){
    add('ok','ONU com sinal no splitter','Sinal Local '+(o.eu.l===null?'--':o.eu.l)+' | Sinal Remoto '+(o.eu.r===null?'--':o.eu.r)+'. O hakuna mostra sem sinal e pode estar desatualizado.');
    return fim('testar');
  }
  if(N&&!o.oc){
    add('erro','Todos os clientes da caixa sem sinal','Nenhuma das '+(N+1)+' ONUs tem sinal, em '+o.n+' consultas. Possível rota inoperante, ou splitter desatualizado. '+est+cs);
    return fim('todos');
  }
  add('erro','Possível LOS',est+' Sem falha de energia no hakuna.'+cs);
  add(sem?'atencao':'erro',!N?'Único cliente na caixa':sem?'Mais '+sem+(sem===1?' cliente sem sinal':' clientes sem sinal')+' na caixa':'Só este cliente está sem sinal',res+(sem?' Pode ser um problema na caixa.':''));
  return fim('los');
}
/* minutos entre a ultima resposta (dd/mm/aaaa hh:mm) e o relogio do computador */
function minutos(t){
  var m=(t||'').match(/(\d{2})\/(\d{2})\/(\d{4}),? (\d{2}):(\d{2})/);if(!m)return null;
  return Math.max(0,Math.floor((Date.now()-new Date(+m[3],m[2]-1,+m[1],+m[4],+m[5]).getTime())/60000));
}
function ha(n){return n<1?'agora':n<60?'há '+n+' min':n<2880?'há '+Math.floor(n/60)+' h':'há '+Math.floor(n/1440)+' dias';}
/* botao de atualizar do proprio card da ONU */
async function atualiza(k){
  function b(){return qa('.fiber-card__header-actions ion-button[icontype="refresh"] button').filter(visivel);}
  await until(function(){var x=b();return x.length===1&&!x[0].disabled;},10000);
  if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');
  var x=b();if(x.length!==1||x[0].disabled)return false;
  x[0].click();return true;
}
/* gerencia respondeu agora, mas o sinal nao aparece: atualiza e consulta tudo de novo */
async function reverifica(k,comSp){
  var o={tem:false,n:0,parou:false,atu:true};paraRev=false;bV.hidden=false;
  try{
    for(var t=1;t<=REV;t++){
      o.n=t;
      await fechaSin();await fechaSp();await fechaGer();
      say('Roteador respondendo. Re-verificando o sinal ('+t+'/'+REV+')...');
      if(!await atualiza(k))o.atu=false;
      await until(function(){return paraRev||!vivo;},PAUSA);
      if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');
      if(paraRev){o.parou=true;o.n=t-1;break;}
      var z=await consultaSinal(k,15000);
      if(z.tem){o.tem=true;o.l=z.l;o.r=z.r;o.de='Consultar sinal';break;}
      if(paraRev){o.parou=true;break;}
      if(comSp){var y=await splitter(k,true);if(y.tem){o.tem=true;o.l=y.eu.l;o.r=y.eu.r;o.de='splitter';break;}}
      if(paraRev){o.parou=true;break;}
    }
  }finally{bV.hidden=true;}
  return o;
}
/* abre Verificar gerencia e le a janela Testes de roteadores */
var LINHAS=['Status do Roteador','Configuração','Versão de firmware','IP'],jGer='';
function janelaGer(){return qa('.ant-modal,.cdk-overlay-pane').filter(function(e){return visivel(e)&&/Testes de roteadores/i.test(tx(e));}).pop()||null;}
function leGer(e){
  var L=(e.innerText||'').split('\n').map(function(x){return x.replace(/\s+/g,' ').trim();}).filter(Boolean),o={it:[],data:'',txt:L.join('|')};
  LINHAS.forEach(function(n){
    for(var i=0;i<L.length;i++)if(L[i].toLowerCase().indexOf(n.toLowerCase()+':')===0){
      var v=L[i].slice(n.length+1).trim();if(!v)v=L[++i]||'';
      o.it.push({n:n,v:v,d:L[i+1]&&!LINHAS.some(function(z){return L[i+1].indexOf(z+':')===0;})&&!/^fechar$/i.test(L[i+1])?L[i+1]:''});return;
    }
  });
  o.data=(o.txt.match(/\d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}/)||[''])[0];
  o.ok=o.it.length===LINHAS.length&&o.it.every(function(x){return /^OK$/i.test(x.v);});
  o.pend=o.it.length<LINHAS.length||o.it.some(function(x){return !x.v||/aguard|verifican|carreg|testando|process|andamento|pendente|^-+$|^\.+$/i.test(x.v);})||!!q('.ant-spin-spinning,.anticon-loading,.ant-progress-status-active',e);
  return o;
}
async function fechaGer(){
  var e=janelaGer();if(!e)return;
  var b=qa('button',e).filter(function(x){return /^fechar$/i.test(tx(x));})[0]||q('.ant-modal-close',e);
  if(b){b.click();await until(function(){return !janelaGer();},3000);}
}
async function gerencia(k){
  var its=[],mac='',b;
  function add(st,t,d){its.push({st:st,t:t,d:d||''});}
  var cru={ok:false,lida:false,data:'',min:null};
  function sai(p){return {passo:p,mac:mac,itens:its,cru:cru};}
  function vivo2(){if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');}
  await fechaGer();
  try{b=await botao('Verificar gerência',k,'roteador');}
  catch(e){vivo2();add('atencao','Gerência do roteador não verificada',e.message);return sai('conferir');}
  qa('.fiber-card .info-grid__cell').forEach(function(c){var m=tx(c).match(/^MAC\s*((?:[0-9a-f]{2}:){5}[0-9a-f]{2})/i);if(m)mac=m[1].toUpperCase();});
  vivo2();b.click();
  /* tudo OK decide logo; qualquer outra coisa precisa ficar 8 s sem mudar */
  var o=null,ant='',desde=Date.now();
  var fim=await until(function(){
    if(!vivo||chave()!==k)return true;
    var e=janelaGer();if(!e)return false;
    o=leGer(e);if(o.txt!==ant){ant=o.txt;desde=Date.now();}
    var t=Date.now()-desde;return o.ok&&!o.pend?t>=1000:!o.pend&&t>=8000;},90000);
  vivo2();
  if(!o){add('atencao','Gerência do roteador não verificada','A janela Testes de roteadores não abriu.');return sai('conferir');}
  if(!fim){await fechaGer();add('atencao','O teste de gerência não terminou','Inicie a análise de novo ou verifique no Yoda.');return sai('conferir');}
  if(!o.ok)jGer=coleta().t;
  await fechaGer();
  cru={ok:/^OK$/i.test(o.it[0].v),lida:true,data:o.data,min:minutos(o.data)};
  var resp=o.data?'Última resposta: '+o.data+(cru.min===null?'':' ('+ha(cru.min)+')'):'',st=o.it[0],outros=o.it.slice(1).filter(function(x){return !/^OK$/i.test(x.v);});
  if(/^OK$/i.test(st.v))add(cru.min!==null&&cru.min>RECENTE?'atencao':'ok','Roteador com gerência'+(cru.min!==null&&cru.min>RECENTE?', mas sem resposta recente':''),resp);
  else add('erro','Falha de gerência do roteador '+mac,[st.n+': '+st.v,st.d,resp].filter(Boolean).join(' | '));
  outros.forEach(function(x){add('erro','Roteador: falha em '+x.n,[x.v,x.d].filter(Boolean).join(' | '));});
  if(!/^OK$/i.test(st.v))return sai('gerencia');
  if(outros.length)return sai('conferir');
  add('atencao','Sinal e gerência normais','Provável lentidão, quedas ou falta de acesso com tudo normal.');
  return sai('normal');
}
function opcoes(passo,mac,k,extra,irregular){
  function tx1(a){textos(extra.concat(a||[]));}
  /* troca a caixa atual pela seguinte */
  var at=null;function nova(){if(at)at.remove();at=caixa.apply(null,arguments);}
  function volta(){return btn('Voltar',function(){if(!rodando)menu();});}
  function menu(){
    tx1(passo==='gerencia'?['gerencia']:irregular?['irregular']:passo==='todos'?['rota']:passo==='conferir'?['semsinal']:passo==='bug'?['normal']:/^(energia|los|normal|roteador)$/.test(passo)?[passo]:[]);
    if(passo==='gerencia'){
      nova('O que aparece nos dispositivos conectados?','Procure o MAC '+(mac||'do roteador')+' nos dispositivos conectados na ONU.',null,[
        btn('MAC certo na LAN 1',function(){
          nova('Procedimento: reiniciar e ativar','O cliente fica sem internet por alguns minutos.',
            ['Reiniciar a ONU','Esperar 2 minutos','Ativar a ONU','Ativar o roteador'],
            [btn('Iniciar procedimento',function(){procede(k);},'m'),volta()]);}),
        btn('MAC não aparece',function(){nova('Roteador não encontrado','Verifique com o cliente se o roteador está ligado e com o cabo da ONU conectado. Depois, inicie a análise de novo.',null,[volta()]);}),
        btn('Vários com o mesmo MAC',function(){tx1(['cabo']);nova('Possível cabo na porta errada','O cabo da ONU deve estar na LAN do roteador. Peça ao cliente para passar o cabo para a porta WAN.',null,[volta()]);})]);
    }else if(passo==='normal'){
      nova('Opção: otimizar o canal do Wi-Fi','Ainda manual: use Otimizar canal no Yoda. Se der erro, troque o canal entre 1, 6 e 11.');
    }
  }
  menu();
}
function visivel(e){var b=e.getBoundingClientRect(),c=getComputedStyle(e);return b.width>0&&b.height>0&&c.visibility!=='hidden';}
/* acha o botao na aba certa do card: ONU e roteador tem, os dois, um "Reiniciar" */
var ABAS={onu:/^Informa..es ONU$/i,roteador:/^Informa..es Roteador$/i};
async function botao(n,k,aba){
  if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');
  function guia(){return qa('.fiber-card ion-tab button').filter(function(b){return ABAS[aba].test(tx(b))&&visivel(b);});}
  function naAba(){var g=guia();return g.length===1&&/tab-selected/.test(g[0].className);}
  function acha(){return naAba()?qa('.fiber-card button').filter(function(b){return !b.closest('ion-tab')&&(b.getAttribute('data-testid')==='btn-'+n||tx(b)===n)&&visivel(b);}):[];}
  if(guia().length!==1)throw new Error('Não achei a aba '+(aba==='onu'?'Informações ONU':'Informações Roteador')+' (ou há mais de uma na tela).');
  if(!naAba()){
    var c=q('.fiber-card__body'),antes=c?c.innerHTML:'';
    guia()[0].click();
    await until(function(){var d=q('.fiber-card__body');return naAba()&&d&&d.innerHTML!==antes;},5000);
    if(!naAba())throw new Error('A aba do Yoda não abriu.');
  }
  await until(function(){return acha().length;},8000);
  /* o conteudo da aba tem de ser o da aba: ONU tem Consultar sinal, roteador tem Verificar gerencia */
  var marca=aba==='onu'?'Consultar sinal':'Verificar gerência';
  if(!qa('.fiber-card button').some(function(b){return tx(b)===marca||b.getAttribute('data-testid')==='btn-'+marca;}))throw new Error('O conteúdo da aba não carregou.');
  var x=acha();
  if(!x.length)throw new Error('Botão '+n+' não encontrado no Yoda.');
  if(x.length>1)throw new Error('Há mais de um botão '+n+' na tela. Faça essa etapa manualmente.');
  if(!await until(function(){return !x[0].isConnected||!x[0].disabled;},10000))throw new Error('O botão '+n+' está desativado no Yoda. Veja se o chamado está em Trabalhando.');
  x=acha();if(x.length!==1||x[0].disabled)throw new Error('O botão '+n+' mudou na tela. Tente de novo.');
  return x[0];
}
function avisos(){return qa('.ant-message-notice,.ant-notification-notice');}
/* clica no botao, confere a pergunta do Yoda, confirma e le o aviso de retorno */
async function comando(n,pergunta,k,segue,aba){
  var b=await botao(n,k,aba||'onu');segue();
  var antes=avisos();
  b.click();
  function pop(){return qa('.ant-popover').filter(function(x){return visivel(x)&&pergunta.test(tx(x));});}
  await until(function(){return pop().length;},4000);
  var ps=pop(),ok=ps.length===1?qa('button.ant-btn-primary',ps[0]).filter(visivel):[];
  if(ok.length!==1)throw new Error('Não reconheci a confirmação de '+n+'. Nada foi confirmado; termine essa etapa no Yoda.');
  segue();ok[0].click();
  var nv=null;
  await until(function(){nv=avisos().filter(function(x){return antes.indexOf(x)<0&&tx(x);})[0];return nv;},20000);
  if(!nv)return {t:'comando enviado, sem resposta visível do Yoda',ok:null};
  var ruim=!!q('.ant-message-error,.ant-message-warning,.anticon-close-circle,.anticon-exclamation-circle,.ant-notification-notice-icon-error,.ant-notification-notice-icon-warning',nv)||/erro|falh|n[aã]o foi poss/i.test(tx(nv));
  return {t:tx(nv),ok:!ruim};
}
async function procede(k){
  if(rodando)return;
  var parar=false,pula=false,fase='',volta=foto();
  rodando=true;bI.disabled=bH.disabled=true;bR.hidden=true;lst.replaceChildren();th.replaceChildren();
  var bS=btn('Parar procedimento',function(){parar=true;}),bN=btn('Ativar agora',function(){pula=true;});bN.hidden=true;
  var z=el('div','r');z.append(bN,bS);lst.append(z);
  function segue(){
    if(!vivo)throw null;
    if(parar)throw new Error('Procedimento parado'+(fase?' depois de: '+fase:'')+'.');
    if(chave()!==k)throw new Error('O chamado aberto mudou. Procedimento parado'+(fase?' depois de: '+fase:'')+'.');
  }
  function fim(n,x){
    item({st:x.ok===null?'atencao':x.ok?'ok':'erro',t:n,d:x.t});
    if(x.ok===false)throw new Error('O Yoda retornou erro em '+n+'. As próximas etapas não foram feitas.');
  }
  try{
    var pl=pilula();if(!pl||pl.cor!=='verde')throw new Error('A pílula não está mais verde. Inicie a análise de novo.');
    say('1/4 Reiniciando a ONU...');
    var x=await comando('Reiniciar',/Deseja realmente reiniciar a ONU\?/,k,segue);fase='Reiniciar ONU';fim('Reiniciar ONU',x);
    bN.hidden=false;
    var ate=Date.now()+ESPERA;
    while(Date.now()<ate&&!pula){segue();say('2/4 Esperando a ONU voltar: '+Math.ceil((ate-Date.now())/1000)+' s');await wait(500);}
    bN.hidden=true;segue();
    say('3/4 Ativando a ONU...');
    x=await comando('Ativar ONU',/Deseja realmente ativar a ONU\?/,k,segue);fase='Ativar ONU';fim('Ativar ONU',x);
    segue();say('4/4 Ativando o roteador...');
    try{x=await comando('Ativar',/ativar (o |este |esse )?(roteador|dispositivo|cpe)/i,k,segue,'roteador');}
    catch(e){if(!e||parar||!vivo||chave()!==k)throw e;item({st:'atencao',t:'Falta ativar o roteador',d:e.message});say('Etapas da ONU concluídas. Ative o roteador no Yoda.',1);return;}
    fase='Ativar roteador';fim('Ativar roteador',x);
    say('Procedimento concluído. Inicie a análise de novo para conferir a gerência.');
  }catch(e){if(e)say(e.message,1);}
  finally{z.remove();try{await volta();}catch(e){}rodando=false;bI.disabled=bH.disabled=false;}
}
async function coletar(){
  var c;
  try{c=coleta();if(colSin)c.t+='\n## CONSULTAR SINAL NAO RECONHECIDO\n'+colSin;if(jGer)c.t+='\n## ULTIMA FALHA DE GERENCIA\n'+jGer;}catch(e){say('Erro ao coletar: '+e.message,1);return;}
  try{await navigator.clipboard.writeText(c.t);say('Tela copiada ('+c.t.length+' caracteres)'+(c.jan?'.':', mas não achei nenhuma janela aberta.')+' Confira se não sobrou dado de cliente antes de enviar.');}
  catch(e){say('O navegador bloqueou a cópia. Clique de novo em Coletar tela.',1);}
}
say('Clique em Iniciar análise.');
})();
