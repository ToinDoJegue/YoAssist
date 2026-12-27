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
      if(b.size>1500000)return;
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
  var g=fotos()[u];if(g)return g;
  var b=await (await fetch(u)).blob();
  return new Promise(function(k){var f=new FileReader();f.onload=function(){k(f.result);};f.readAsDataURL(b);});
}
/* foto do atendente: vem de outro site, que nao libera copia. Capturada da tela uma vez e guardada so neste navegador */
var LF='yoassist-foto';
function fotos(){try{return JSON.parse(localStorage.getItem(LF))||{};}catch(e){return {};}}
function guardaFoto(u,d){var f=fotos(),k=Object.keys(f).filter(function(x){return x!==u;}).slice(-9),n={};k.forEach(function(x){n[x]=f[x];});n[u]=d;try{localStorage.setItem(LF,JSON.stringify(n));}catch(e){}}
function avatar(){var c=q('app-attendance-header .protocol-number');c=c&&c.closest('.status-card');return c&&q('img',c);}
/* imagens do print que o navegador nao deixa copiar: [elemento, chave] */
async function faltam(){
  var p=pilula(),L=[],a=avatar(),o=[];
  if(a)L.push([a,a.currentSrc||a.src,a]);
  if(p)qa('*',p.P).forEach(function(e){
    if(e.tagName==='IMG')L.push([e,e.currentSrc||e.src,e]);
    urlsDe(getComputedStyle(e)).forEach(function(u){L.push([e,'el:'+u[1],null]);});
  });
  for(var i=0;i<L.length;i++){
    var e=L[i][0],k=L[i][1],im=L[i][2],u=k.replace(/^el:/,'');
    if(!u||/^data:/.test(u)||fotos()[k])continue;
    if(im){await until(function(){return im.complete;},5000);if(!im.naturalWidth)continue;}
    try{var b=await (await fetch(u,{cache:'reload'})).blob();if(!/^image\//.test(b.type))throw 0;
      if(im)await new Promise(function(z){var f=new FileReader();f.onload=function(){guardaFoto(k,f.result);z();};f.readAsDataURL(b);});}
    catch(x){o.push([e,k]);}
  }
  return o;
}
async function capturaImagens(L){
  var ms;
  try{
    ms=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser'},audio:false,preferCurrentTab:true});
    host.style.visibility='hidden';
    var v=D.createElement('video');v.muted=true;v.srcObject=ms;await v.play();
    L[0][0].scrollIntoView({block:'center',behavior:'instant'});await wait(1000);
    var kx=v.videoWidth/innerWidth,ky=v.videoHeight/innerHeight;
    if(Math.abs(kx/ky-1)>.03)throw new Error('escolha esta aba do Yoda');
    var pr=L.map(function(x){
      var i=x[0],b=i.getBoundingClientRect(),cs=getComputedStyle(i),bl=parseFloat(cs.borderLeftWidth)||0,bt=parseFloat(cs.borderTopWidth)||0,w=b.width-2*bl,h=b.height-2*bt,t=D.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
      if(!t||!(t===i||i.contains(t)||t.contains(i)))throw new Error('a foto ou o desenho está fora da tela ou coberto por outra janela');
      var c=D.createElement('canvas');c.width=Math.max(1,Math.round(w*kx));c.height=Math.max(1,Math.round(h*ky));
      c.getContext('2d').drawImage(v,(b.left+bl)*kx,(b.top+bt)*ky,w*kx,h*ky,0,0,c.width,c.height);return [x[1],c.toDataURL('image/png')];
    });
    pr.forEach(function(x){guardaFoto(x[0],x[1]);});return '';
  }catch(e){return e.name==='NotAllowedError'?'Captura não permitida.':'Não foi possível capturar: '+e.message+'.';}
  finally{if(ms)ms.getTracks().forEach(function(t){t.stop();});host.style.visibility='';}
}
/* clica no simbolo de recarregar da pilula e espera o aviso abrir */
async function abreAviso(segue){
  var p=pilula(),b=p&&q('[aria-label="testarRota"]',p.P);
  if(!b)return false;
  say('Abrindo o aviso da pílula...');toca(b);
  var fora=0,ab=0;
  await until(function(){
    if(!vivo||cancel)return true;
    var x=pilula(),t=x&&tipoPilula(x);
    /* durante o teste a cor pode mudar: so conta o que ficar parado */
    if(t==='individual'&&x.aviso&&visivel(x.aviso)){fora=0;ab=ab||Date.now();return Date.now()-ab>=800;}
    ab=0;if(x&&t!=='individual'){fora=fora||Date.now();return Date.now()-fora>=4000;}
    fora=0;return false;},45000);
  segue();return !!ab;
}
/* propriedades de estilo que carregam imagem de fora */
function urlsDe(cs){
  var o=[];['background-image','-webkit-mask-image','mask-image','border-image-source'].forEach(function(p){
    var m,re=/url\("([^"]+)"\)/g,v=cs.getPropertyValue(p)||'';while((m=re.exec(v)))if(!/^(data:|#)/.test(m[1])&&m[1].indexOf(location.href.split('#')[0]+'#')!==0)o.push([p,m[1]]);});
  return o;
}
/* mascaras, degrades e <use> apontam para pecas que podem estar em outro ponto da pagina ou em outro arquivo */
async function refs(root){
  var N='http://www.w3.org/2000/svg',X='http://www.w3.org/1999/xlink',df=null;
  function poe(e){if(!df){df=D.createElementNS(N,'svg');df.setAttribute('style','position:absolute;width:0;height:0');root.append(df);}df.append(e);}
  var us=qa('use',root);
  for(var i=0;i<us.length;i++){
    var h=us[i].getAttribute('href')||us[i].getAttributeNS(X,'href')||'',a=h.split('#');
    if(!a[1])continue;
    if(a[0])try{
      var x=new DOMParser().parseFromString(await (await fetch(a[0])).text(),'image/svg+xml').getElementById(a[1]);
      if(x&&!root.querySelector('[id="'+CSS.escape(a[1])+'"]'))poe(D.importNode(x,true));
    }catch(e){}
    us[i].removeAttributeNS(X,'href');us[i].setAttribute('href','#'+a[1]);
  }
  for(var v=0;v<4;v++){
    var ids={},t=root.innerHTML,m,re=/url\((?:&quot;|["'])?#([^"'&)]+)|href="#([^"]+)"/g;while((m=re.exec(t)))ids[m[1]||m[2]]=1;
    var f=Object.keys(ids).filter(function(k){return !root.querySelector('[id="'+CSS.escape(k)+'"]')&&D.getElementById(k);});
    if(!f.length)break;f.forEach(function(k){poe(D.getElementById(k).cloneNode(true));});
  }
}
/* els: elementos a desenhar; medir: elementos que definem o recorte; box/off: lista rolada */
async function desenha(els,medir,fundo,P,box,off,folga){
  var fams=[],imgs=[],css=[];
  function familias(cs){cs.fontFamily.split(',').forEach(function(x){x=x.replace(/["']/g,'').trim();if(fams.indexOf(x)<0)fams.push(x);});}
  function estilo(cs){var t='';for(var i=0;i<cs.length;i++)t+=cs[i]+':'+cs.getPropertyValue(cs[i])+';';return t.split(location.href.split('#')[0]+'#').join('#');}
  /* ::before e ::after viram elementos de verdade: e onde ficam as fontes de icones */
  function pseudo(n,qual,to){
    if(n instanceof SVGElement||/^(IMG|INPUT|TEXTAREA|SELECT|BR|HR)$/.test(n.tagName))return;
    var cs=getComputedStyle(n,qual),ct=cs.content;
    if(!ct||ct==='none'||ct==='normal'||cs.display==='none')return;
    var e=D.createElement('span'),m=ct.match(/^"((?:[^"\\]|\\.)*)"/);
    e.setAttribute('style',estilo(cs)+'transition:none;animation:none;');familias(cs);
    if(m)e.textContent=m[1].replace(/\\(.)/g,'$1');
    if(urlsDe(cs).length)css.push([e,null,cs]);
    to.append(e);
  }
  function clone(n){
    if(n.nodeType===3)return n.cloneNode();
    if(n.nodeType!==1||/^(script|style|template)$/i.test(n.tagName))return null;
    if(n.tagName==='CANVAS'){var dc='';try{dc=n.toDataURL();}catch(e){}var ci=D.createElement('img');ci.setAttribute('style',estilo(getComputedStyle(n)));if(dc)ci.setAttribute('src',dc);return ci;}
    var c=n.cloneNode(false),cs=getComputedStyle(n),t=estilo(cs);
    familias(cs);
    c.removeAttribute('class');if(n.tagName==='IMG'){c.removeAttribute('srcset');imgs.push([c,n.currentSrc||n.src]);}c.setAttribute('style',t+'transition:none;animation:none;');
    if(urlsDe(cs).length)css.push([c,n,cs]);
    /* o aviso pode crescer se o texto quebrar em mais linhas */
    if(n.tagName==='DIV'&&n.closest('.card-popup')){c.style.minHeight=cs.height;c.style.height='auto';c.style.bottom='auto';c.style.setProperty('block-size','auto');}
    /* texto de uma linha na tela continua em uma linha, mesmo com outra fonte */
    if(Array.prototype.some.call(n.childNodes,function(k){return k.nodeType===3&&k.data.trim();})){
      var g=D.createRange();g.selectNodeContents(n);var b=g.getBoundingClientRect();
      if(b.height&&b.height<parseFloat(cs.fontSize)*1.9)c.style.whiteSpace='nowrap';
    }
    var to=c;
    if(n===box){c.style.overflow='hidden';to=D.createElement('div');to.setAttribute('style','position:relative;top:'+(-off)+'px;width:'+box.clientWidth+'px');c.style.display='block';c.append(to);}
    pseudo(n,'::before',to);
    /* icone feito com shadow DOM */
    (n.shadowRoot||n).childNodes.forEach(function(k){var z=clone(k);if(z)to.append(z);});
    pseudo(n,'::after',to);
    return c;
  }
  var rs=medir.map(function(e){return e.getBoundingClientRect();});
  function lim(f,k){return f.apply(null,rs.map(function(x){return x[k];}));}
  var l=lim(Math.min,'left')-P,t=lim(Math.min,'top')-P,W=Math.ceil(lim(Math.max,'right')-l+P),H=Math.ceil(lim(Math.max,'bottom')-t+P+(folga||0));
  var root=D.createElement('div');root.setAttribute('style','position:relative;width:'+W+'px;height:'+H+'px;background:'+fundo+';overflow:hidden');
  els.map(function(e){return [e,e.getBoundingClientRect()];}).forEach(function(x){var w=D.createElement('div'),c=clone(x[0]);w.setAttribute('style','position:absolute;left:'+(x[1].left-l)+'px;top:'+(x[1].top-t)+'px;width:'+x[1].width+'px;height:'+x[1].height+'px');c.style.margin='0';w.append(c);root.append(w);});
  await Promise.all(imgs.map(async function(x){try{x[0].setAttribute('src',await b64(x[1]));}catch(e){x[0].removeAttribute('src');x[0].removeAttribute('alt');}}));
  await Promise.all(css.map(async function(x){
    for(var us=urlsDe(x[2]),i=0;i<us.length;i++){
      var p1=us[i][0],u=us[i][1],g=fotos()['el:'+u];
      if(g){['mask-image','-webkit-mask-image'].forEach(function(z){x[0].style.setProperty(z,'none');});x[0].style.background='url('+g+') 0 0/100% 100% no-repeat';break;}
      try{x[0].style.setProperty(p1,x[2].getPropertyValue(p1).split('"'+u+'"').join('"'+await b64(u)+'"'));}catch(e){}
    }
  }));
  await refs(root);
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
st.textContent=':host{all:initial}*{box-sizing:border-box;font-family:system-ui,sans-serif}[hidden]{display:none!important}.p{width:330px;height:520px;min-width:250px;min-height:150px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);resize:both;overflow:hidden;display:flex;flex-direction:column;background:#fff;color:#1c2536;border:1px solid #c9d2e0;border-radius:10px;box-shadow:0 8px 30px rgba(0,21,80,.3);font-size:13px;line-height:1.4}.h{flex:none;display:flex;align-items:center;gap:8px;background:#001550;color:#fff;padding:9px 12px;font-weight:600;cursor:move;user-select:none;touch-action:none}.h span{flex:1}.f{flex:1;overflow:auto;padding:10px 12px}.b{flex:none;padding:8px 20px 12px 12px;border-top:1px solid #dde3ec}button{font-size:13px;padding:7px 10px;border:1px solid #0858ce;border-radius:6px;background:#fff;color:#0858ce;cursor:pointer}button:hover{background:#edf3fc}button:disabled{opacity:.45;cursor:default}button.m{background:#0858ce;color:#fff}.h button{border-color:#fff8;background:transparent;color:#fff;padding:3px 9px}.i{padding:7px 9px;border-radius:4px;margin-bottom:6px;background:#eef1f6;overflow-wrap:anywhere}.i.vermelho,.i.erro{background:#fde5e3}.i.verde,.i.ok{background:#e6f5ec}.i.atencao{background:#fff3d6}.i b{display:block}.r{display:flex;flex-wrap:wrap;gap:6px}.q{border:1px solid #0858ce;border-radius:6px;padding:9px 10px;margin-bottom:8px}.q b{display:block;margin-bottom:3px}.q ol{margin:5px 0;padding-left:20px}.q .r{margin-top:8px}.bu{position:relative;margin-bottom:9px}.bu svg{position:absolute;left:9px;top:8px;width:16px;height:16px;fill:none;stroke:#46505f;stroke-width:1.6;stroke-linecap:round}.bu input{width:100%;font-size:13px;padding:7px 8px 7px 31px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536}button.c{padding:4px 9px;border-color:#9aa8bd;border-radius:14px;color:#1c2536}button.c[aria-pressed=true]{background:#001550;border-color:#001550;color:#fff}.ci{border-top:1px solid #dde3ec;padding:9px 0}.ci .ct{display:flex;gap:7px;align-items:center}.q .ci input[type=checkbox]{width:auto;margin:0;flex:none}.q .ci input{margin-top:0}.ro{font-size:12px;color:#46505f;margin-top:6px}.q .ci textarea{margin-top:0}.av{color:#8a4b00;margin-top:4px}.q .ci input:not([type=checkbox]){width:100%;font-size:13px;padding:6px 8px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536}.q textarea{resize:vertical;width:100%;font-size:13px;padding:6px 8px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536;margin-top:8px}.q label{display:block;margin-top:8px}summary{cursor:pointer;margin-top:8px}.s{min-height:18px;margin-bottom:6px}.s.e{color:#b3261e}img{max-width:100%;border:1px solid #c9d2e0;border-radius:4px;margin:0 0 8px;display:block}';
var p=el('div','p'),h=el('div','h'),f=el('div','f'),bb=el('div','b'),s=el('div','s'),th=el('div'),inf=el('div','i'),lst=el('div'),tb=el('div'),r=el('div','r');
s.setAttribute('role','status');
function btn(t,fn,c){var b=el('button',c||'',t);b.type='button';b.onclick=fn;return b;}
function say(m,e){s.textContent=m;s.className='s'+(e?' e':'');}
var bI=btn('Iniciar análise',function(){analisa();},'m'),bX=btn('Cancelar envio',function(){cancel=true;}),bR=btn('Refazer e enviar',function(){envia(ultimo,true);}),
  bP=btn('Enviar só a pílula',function(){soPilula=true;}),bF=btn('Incluir imagens',function(){if(!pedeFoto&&semCopia.length){pedeFoto=capturaImagens(semCopia);querFoto=1;}},'m'),bG=btn('Enviar sem imagens',function(){querFoto=2;}),bH=btn('Print hakuna',function(){envia('hk');}),bC=btn('Coletar tela',coletar),bT=btn('Textos',function(){if(rodando){say('Espere a etapa atual terminar.',1);return;}textos([]);tb.scrollIntoView({block:'start'});}),bV=btn('Parar re-verificação',function(){paraRev=true;});
var paraRev=false;bV.hidden=true;
var querFoto=0,pedeFoto=null,semCopia=[];bF.hidden=bG.hidden=true;
bX.hidden=bR.hidden=bP.hidden=inf.hidden=true;
h.append(el('span','','YoAssist'),btn('Fechar',fechar));
r.append(bF,bG,bI,bV,bR,bP,bX,bT,bH,bC);f.append(s,inf,lst,tb,th);bb.append(r);p.append(h,f,bb);sh.append(st,p);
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
  var T=TIPOS[tipo],volta=foto(),duvida=false,abriu=false;
  rodando=true;cancel=soPilula=false;ultimo=tipo;bR.hidden=true;bI.disabled=bH.disabled=true;bX.hidden=false;th.replaceChildren();
  var k=chave();
  function segue(){if(!vivo||cancel)throw new Error('Envio cancelado.');if(chave()!==k)throw new Error('O chamado aberto mudou. Nada foi enviado.');}
  try{
    if(!forca&&enviado(tipo))throw new Error('O print '+T.rotulo+' deste chamado já foi enviado. Para repetir, clique em Refazer e enviar.');
    if(tipo==='rota'&&T.vale()&&!pilula().aviso)abriu=await abreAviso(segue);
    if(!T.pronto()){say(T.espera());bP.hidden=tipo!=='rota';}
    var pronto=await until(function(){return !vivo||cancel||chave()!==k||!T.vale()||T.pronto();},45000);
    bP.hidden=true;segue();
    if(!T.vale())throw new Error('A pílula não mostra mais rompimento individual. Nada foi enviado.');
    if(!pronto)throw new Error(T.falta()+' Nada foi enviado.');
    if(tipo==='rota'){
      mostra(pilula());
      semCopia=await faltam();
      if(semCopia.length){
        querFoto=0;bF.hidden=bG.hidden=false;
        var qf=semCopia.some(function(x){return x[0]===avatar();}),qd=semCopia.some(function(x){return x[0]!==avatar();});
        say('O navegador bloqueia a cópia '+(qf&&qd?'da sua foto e do desenho do aviso':qf?'da sua foto':'do desenho do aviso')+'. Clique em Incluir imagens e permita compartilhar esta aba. Só precisa uma vez.');
        while(true){
          await until(function(){return querFoto||cancel||!vivo||chave()!==k;},120000);segue();
          if(!querFoto)throw new Error('As imagens não foram incluídas. Nada foi enviado.');
          if(querFoto===2)break;
          querFoto=0;var ef=await pedeFoto;pedeFoto=null;segue();
          if(!ef)break;
          say(ef+' Tente de novo ou envie sem imagens.',1);
        }
        bF.hidden=bG.hidden=true;
        if(!T.pronto())throw new Error('O aviso da pílula fechou. Nada foi enviado.');
      }
    }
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
  finally{
    bF.hidden=bG.hidden=true;
    /* aviso aberto pelo painel: fecha como estava */
    if(abriu&&chave()===k){var pa=pilula(),be=pa&&pa.aviso&&botCan(pa.aviso,/^entendido$/i);if(be&&be.length===1)be[0].click();}
    try{await volta(duvida);}catch(e){}rodando=false;bX.hidden=bP.hidden=true;bR.hidden=bI.disabled=bH.disabled=false;}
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
    await fechaSin();await fechaSp();await fechaGer();await fechaCan();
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
async function zip(arq,msg){
  var u=new Uint8Array(await arq.arrayBuffer()),v=new DataView(u.buffer),n=u.length,e=-1,dir={},td=new TextDecoder();
  for(var i=n-22;i>=0&&i>n-65600;i--)if(v.getUint32(i,true)===0x06054b50){e=i;break;}
  if(e<0)throw new Error(msg);
  for(var p=v.getUint32(e+16,true),k=v.getUint16(e+10,true);k>0;k--){
    var a=v.getUint16(p+28,true);
    dir[td.decode(u.subarray(p+46,p+46+a))]={m:v.getUint16(p+10,true),t:v.getUint32(p+20,true),o:v.getUint32(p+42,true)};
    p+=46+a+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  return async function(nome){
    var d=dir[nome];if(!d)return null;
    var o=d.o+30+v.getUint16(d.o+26,true)+v.getUint16(d.o+28,true),b=u.subarray(o,o+d.t);
    if(d.m===8)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return new DOMParser().parseFromString(td.decode(b),'application/xml');
  };
}
async function xlsx(arq,abas){
  var xml=await zip(arq,'Este arquivo não é um .xlsx. No Planilhas, use Arquivo > Fazer download > Microsoft Excel.');
  function els(x,t){return Array.prototype.slice.call(x.getElementsByTagNameNS('*',t));}
  function txt(x){return els(x,'t').filter(function(y){return y.parentNode.localName!=='rPh';}).map(function(y){return y.textContent;}).join('');}
  var wb=await xml('xl/workbook.xml'),rl=await xml('xl/_rels/workbook.xml.rels'),ss=await xml('xl/sharedStrings.xml');
  if(!wb||!rl)throw new Error('Não consegui abrir a planilha.');
  var str=ss?els(ss,'si').map(txt):[],res=[];
  if(!abas)abas=els(wb,'sheet').map(function(x){return x.getAttribute('name');});
  for(var j=0;j<abas.length;j++){
    var f=els(wb,'sheet').filter(function(x){return nor(x.getAttribute('name'))===nor(abas[j]);})[0];
    if(!f){var er=new Error('Não achei a aba '+abas[j]+' no arquivo.');er.aba=true;throw er;}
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
  var v=lido();if(v){var dc=v.cards.filter(function(b){return b.d;});dc.forEach(function(b){
    var c=v.cats.filter(function(y){return y.id===b.cat;})[0],n=c&&cats.filter(function(y){return nor(y.nome)===nor(c.nome);})[0];
    if(c&&!n){n=cats.filter(function(y){return y.id===c.id;})[0]?{id:'d'+c.id,nome:c.nome}:c;cats.push(n);}
    cards.push({cat:n?n.id:b.cat,titulo:b.titulo,texto:b.texto,d:1});});}
  var x={cats:cats,cards:cards};
  try{localStorage.setItem(LT,JSON.stringify(x));}catch(e){throw new Error('O navegador não deixou salvar os textos.');}
  return x;
}
/* ---- documentos, PDF e prints: tudo lido no navegador ---- */
/* bibliotecas em versao fixa; so rodam se o conteudo bater com o hash */
var LIB={pdf:["pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs",["44ec6f011027ee77791386b66c14876a5fc29e20bf0433c07c6726fff7212b72"]],pdfw:["pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs",["bd88805178a26c729db8c0107a5b630cb900ec070f4d8c7529a3e45530afd41d"]],ocr:["tesseract.js@5.1.1/dist/tesseract.min.js",["a8e29918d098b2b06e1012bdaeffb4aec0445c5d5654709023e0bd1f442a80e8"]],ocrw:["tesseract.js@5.1.1/dist/worker.min.js",["aca1229639fc9907d86f96e825955a2b7c5716d17f3bc3acd71f9c7ab66181fc"]],ocrc:["tesseract.js-core@5.1.1/tesseract-core-simd-lstm.wasm.js",["ce20eda9533cbed1e6c2b4276fbae1e0adc61b6754b5513084be601787b457cf"]],por:["@tesseract.js-data/por@1.0.0/4.0.0_best_int/por.traineddata.gz",["dacebc1386ddaaf8389f81094236cca0d690897cde693d48cbdaa881c86e2b4c", "42fab1f017aedab69b92bdecc01bbb11166cd3b177575612ee860f8e2825ece0"]]},libs={};
function baixa(n){
  if(!libs[n]){
    libs[n]=(async function(){
      var r0;try{r0=await fetch('https://cdn.jsdelivr.net/npm/'+LIB[n][0],{credentials:'omit'});}catch(e){r0=null;}
      if(!r0||!r0.ok)throw new Error('Não consegui baixar o leitor deste tipo de arquivo.');
      var b=await r0.arrayBuffer(),g=await crypto.subtle.digest('SHA-256',b);
      var x=Array.from(new Uint8Array(g),function(y){return y.toString(16).padStart(2,'0');}).join('');
      if(LIB[n][1].indexOf(x)<0)throw new Error('O leitor baixado não confere com a versão testada. Nada foi lido.');
      return b;
    })();
    libs[n].catch(function(){delete libs[n];});
  }
  return libs[n];
}
async function url(n){return URL.createObjectURL(new Blob([await baixa(n)],{type:'text/javascript'}));}
var ocr=null;
function limite(p,ms){return Promise.race([p,new Promise(function(k,no){setTimeout(function(){no(new Error('O leitor de imagens demorou demais.'));},ms);})]);}
async function lePrint(img){
  if(!ocr){
    say('Preparando o leitor de imagens (só na primeira vez)...');
    var u=await Promise.all([url('ocr'),url('ocrw'),url('ocrc'),baixa('por')]);
    if(!window.Tesseract)await new Promise(function(k,no){var e=el('script');e.src=u[0];e.onload=k;e.onerror=function(){no(new Error('O navegador bloqueou o leitor de imagens.'));};D.head.append(e);e.remove();});
    /* o idioma vai por blob: a biblioteca monta langPath + '/por.traineddata.gz', que cai depois do # */
    var lg=URL.createObjectURL(new Blob([u[3]])),falha,erro=new Promise(function(k,no){falha=no;});erro.catch(function(){});
    ocr=await limite(Promise.race([erro,Tesseract.createWorker('por',1,{workerPath:u[1],corePath:u[2]+'#core.js',langPath:lg+'#',workerBlobURL:false,cacheMethod:'none',errorHandler:function(){falha(new Error('O leitor de imagens não iniciou neste navegador.'));}})]),60000);
  }
  return (await limite(ocr.recognize(img),120000)).data.text;
}
/* amplia print pequeno e clareia print de tema escuro */
async function preparaImg(f){
  var b;try{b=await createImageBitmap(f);}catch(e){throw new Error('Não consegui abrir a imagem '+f.name+'.');}
  var k=Math.min(b.width<1600?2:1,Math.sqrt(16e6/(b.width*b.height))),c=el('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
  var x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);
  var d=x.getImageData(0,0,c.width,c.height),p=d.data,s=0,n=0,i,g;
  for(i=0;i<p.length;i+=404){s+=p[i]*.3+p[i+1]*.59+p[i+2]*.11;n++;}
  var inv=s/n<110;for(i=0;i<p.length;i+=4){g=p[i]*.3+p[i+1]*.59+p[i+2]*.11;p[i]=p[i+1]=p[i+2]=inv?255-g:g;}
  x.putImageData(d,0,0);return c;
}
/* cada leitor devolve linhas {t:texto, n:nivel de titulo ou 0}; t vazio separa paragrafos */
function linhasTxt(t){return t.replace(/\r\n?/g,'\n').split('\n').map(function(x){var m=/^\s*(#{1,6})\s+(.*)/.exec(x);return m?{t:m[2].trim(),n:m[1].length}:{t:x.replace(/\s+/g,' ').trim(),n:0};});}
/* OCR e PDF quebram a linha no fim da pagina: junta o que e continuacao */
function costura(L){
  var max=L.reduce(function(m,x){return Math.max(m,x.t.length);},0),o=[];
  L.forEach(function(x){
    var a=o[o.length-1];
    if(a&&a.t&&x.t&&!a.n&&!x.n&&a.u>max*.72&&!/[.:;!?]$/.test(a.t)&&!/^([-•*]|\d+[.)])\s/.test(x.t)){a.t=/[a-zà-ÿ]-$/.test(a.t)?a.t.slice(0,-1)+x.t:a.t+' '+x.t;a.u=x.t.length;}
    else o.push({t:x.t,n:x.n,u:x.t.length});
  });
  return o;
}
async function leDocx(f){
  var xml=await zip(f,'O arquivo '+f.name+' não é um .docx válido.'),d=await xml('word/document.xml');
  if(!d)throw new Error('O arquivo '+f.name+' não é um .docx válido.');
  function f1(x,t){return x.getElementsByTagNameNS('*',t);}
  var o=[];
  Array.prototype.forEach.call(f1(d,'p'),function(p){
    var t='',cheio=true,tem1=false;
    Array.prototype.forEach.call(f1(p,'r'),function(r){
      var y='';Array.prototype.forEach.call(r.childNodes,function(z){if(z.localName==='t')y+=z.textContent;else if(z.localName==='tab')y+=' ';else if(z.localName==='br'||z.localName==='cr')y+='\n';});
      if(y.trim()){tem1=true;var b=f1(r,'b')[0];if(!b||/^(0|false)$/.test(b.getAttributeNS(b.namespaceURI,'val')||''))cheio=false;}
      t+=y;
    });
    var e=f1(p,'pStyle')[0],v=e?e.getAttributeNS(e.namespaceURI,'val')||'':'',m=/^(?:heading|t[ií]tulo|ttulo)\s*(\d)/i.exec(v),n=m?+m[1]:/^(title|t[ií]tulo|ttulo)$/i.test(v)?1:tem1&&cheio&&t.trim().length<=70&&t.indexOf('\n')<0?9:0;
    t.split('\n').forEach(function(x){o.push({t:x.replace(/\s+/g,' ').trim(),n:n});});
    /* no Word cada paragrafo e uma unidade; linha vazia e que separa mensagens */
  });
  return o;
}
async function lePdf(f){
  say('Lendo '+f.name+'...');
  var u=await Promise.all([url('pdf'),url('pdfw')]),lib=await import(u[0]);lib.GlobalWorkerOptions.workerSrc=u[1];
  var doc;try{doc=await lib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,disableFontFace:true}).promise;}
  catch(e){throw new Error(e&&e.name==='PasswordException'?'O PDF '+f.name+' tem senha.':'Não consegui abrir o PDF '+f.name+'.');}
  var L=[],foto1=false,cortou=doc.numPages>60;
  try{
    for(var i=1;i<=Math.min(doc.numPages,60);i++){
      if(!vivo)throw null;
      var pg=await doc.getPage(i),tc=await pg.getTextContent(),a=[],l=null;
      tc.items.forEach(function(x){
        if(!x.str)return;var y=x.transform[5],h=x.height||Math.abs(x.transform[3]);
        if(!x.str.trim()){if(l)l.t+=' ';return;}
        if(l&&Math.abs(l.y-y)<h*.5){var fim=x.transform[4]-l.f;l.t+=(fim>h*.2&&!/\s$/.test(l.t)?' ':'')+x.str;l.f=x.transform[4]+x.width;l.h=Math.max(l.h,h);}
        else{l={t:x.str,y:y,h:h,f:x.transform[4]+x.width};a.push(l);}
      });
      if(a.reduce(function(m,x){return m+x.t.trim().length;},0)<15){
        say('Lendo a imagem da página '+i+' de '+f.name+'...');
        var vp=pg.getViewport({scale:2}),c=el('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
        L=L.concat([{t:'',n:0}],costura(linhasTxt(await lePrint(c))).map(function(x){return {t:x.t,n:0};}));foto1=true;continue;
      }
      a.forEach(function(x,j){var p=a[j-1];if(j&&(p.y-x.y>Math.max(x.h,p.h)*1.75||p.y<x.y))L.push({t:'',n:0});L.push({t:x.t.replace(/\s+/g,' ').trim(),h:x.h,n:0});});
      if(!a.length||/[.!?:]$/.test(a[a.length-1].t.trim()))L.push({t:'',n:0});
    }
  }finally{doc.destroy();}
  /* corpo = tamanho de letra com mais texto; maiores viram titulo */
  var q1={};L.forEach(function(x){if(x.h){var k=Math.round(x.h*2)/2;q1[k]=(q1[k]||0)+x.t.length;}});
  var corpo=+Object.keys(q1).sort(function(m,n){return q1[n]-q1[m];})[0]||0,gr=Object.keys(q1).map(Number).filter(function(k){return k>corpo*1.12;}).sort(function(m,n){return n-m;});
  L.forEach(function(x){if(x.h&&x.t.length<=90){var k=gr.indexOf(Math.round(x.h*2)/2);if(k>=0)x.n=k+1;}});
  L=costura(L);L.foto=foto1;L.corte=cortou;return L;
}
/* tipos de atendimento: nome da categoria e palavras que a identificam */
var TIPO=[['energia','Falha de energia',['falha de energia','falta de energia','sem energia','falha de ligacao','queda de energia','onu desligada','equipamento desligado']],
 ['olt','OLT em manutenção',['olt em manutencao','olt','manutencao na olt']],['fibra','Fibra rompida',['fibra rompida','fibra partida','rompimento individual','cabo rompido','drop rompido']],
 ['rota','Rota inoperante',['rota inoperante','rota','rompimento na fibra','rompimento de cabo','varios clientes','massiva']],['torre','Torre inoperante',['torre inoperante','torre']],
 ['los','LOS',['los','led vermelha','led vermelho','luz vermelha','sem sinal']],['irregular','Sinal irregular',['sinal irregular','sinal alto','sinal atenuado','fora do padrao','atenuacao']],
 ['gerencia','Sem gerência',['sem gerencia','gerencia','roteador nao comunica','led laranja']],['lentidao','Lentidão',['lentidao','lenta','lento','quedas','oscilacao','oscilando','travando','velocidade']],
 ['normal','Sem acesso (sinal normal)',['sem acesso','sem conexao','sinal normal','sem internet']],['senha','Alteração de senha',['senha','nome da rede','ssid']],
 ['servico','Serviços',['comodo','configuracao estruturada','mudanca de endereco','ponto adicional','alteracao de parede','taxa','cabeamento']],
 ['fim','Apresentação/Finalização',['me chamo','avalie','avaliacao','finalizado','sem dialogo','inatividade','posso ajudar']]];
function conta(t,w){return (' '+t+' ').split(' '+w+' ').length-1;}
function classifica(ti,tx0){
  var a=nor(ti),b=nor(tx0),m=null;
  TIPO.forEach(function(y,i){var n=0;y[2].forEach(function(w){var p=w.indexOf(' ')>0?2:1;n+=(conta(a,w)?4*p:0)+Math.min(conta(b,w),2)*p;/* LOS e gerencia dizem a causa; sem acesso e so o sintoma */if(conta(b,w)&&/^(los|sem gerencia)$/.test(w))n+=2;});if(n&&(!m||n>m[0]))m=[n,y];});
  return m&&m[1];
}
/* nome da categoria ja usada na planilha para esse tipo, se houver */
function catDe(y,x){
  if(!y)return 'Outros';
  var c=x.cats.filter(function(z){var k=classifica(z.nome,'');return k===y;})[0];if(c)return c.nome;
  var n={};x.cards.forEach(function(b){if(classifica(b.titulo,'')===y)n[b.cat]=(n[b.cat]||0)+1;});
  var id=Object.keys(n).sort(function(p,q1){return n[q1]-n[p];})[0];c=x.cats.filter(function(z){return z.id===id;})[0];
  return c?c.nome:y[1];
}
/* linhas -> [{cat,titulo,texto}] */
function divide(L){
  var its=[],cat='',cur=null,ant='',i;
  var ns={};L.forEach(function(x){if(x.t&&x.n)ns[x.n]=(ns[x.n]||0)+1;});
  var nv=Object.keys(ns).map(Number).sort(function(a,b){return a-b;}),ignora=0;
  /* um unico titulo grande acima de varios menores e o nome do documento */
  if(nv.length>1&&ns[nv[0]]===1&&nv[0]!==9){var pr=L.findIndex(function(x){return x.t;});if(L[pr].n===nv[0]){ignora=nv[0];nv.shift();}}
  var topo=nv.length>1?nv[0]:0;
  function limpa(t){return t.replace(/^\s*(\d+(\.\d+)*[.)\-–]|[-•*▪])\s+/,'').replace(/^\*+|\*+$/g,'').replace(/\s*[:\-–]\s*$/,'').trim();}
  function abre(t){if(cur&&!cur.texto&&cur.titulo)cat=cur.titulo;cur={cat:cat,titulo:limpa(t),texto:''};its.push(cur);}
  function prox(j){for(j++;j<L.length;j++)if(L[j].t)return L[j];return null;}
  function titulo(t,j){
    var p=prox(j),w=t.split(' ').length,novo=!ant||j===0;
    if(!p||t.length>70||w>10||/[.,;!?]$/.test(t)||/^[-•*]\s/.test(t))return false;
    var le=t.replace(/[^A-Za-zÀ-ÿ]/g,''),caixa=le.length>=3&&le===le.toUpperCase();
    if(caixa&&(novo||/[.!?]$/.test(ant)))return true;
    if(!novo)return false;
    if(/^\d+(\.\d+)*[.)\-–]\s+\S/.test(t))return w<=8;
    if(/:$/.test(t))return !/^([-•*]|\d+[.)])\s/.test(p.t);
    return w<=6&&/^[A-ZÀ-Ý0-9]/.test(t)&&p.t.length>40&&!/^(ol[aá]|oi|bom dia|boa (tarde|noite)|informa|informou|cliente|prezad|att)\b/i.test(t);
  }
  for(i=0;i<L.length;i++){
    var x=L[i],t=x.t,m;
    if(!t){if(cur){if(!cur.titulo)cur=null;else if(cur.texto&&!/\n\n$/.test(cur.texto))cur.texto+='\n\n';}ant='';continue;}
    if(x.n&&x.n===ignora){ant='';continue;}
    if((m=/^(?:categoria|assunto|situa[cç][aã]o)\s*[:\-–]\s*(.{2,60})$/i.exec(t))){cat=limpa(m[1]);cur=null;}
    else if((m=/^(?:t[ií]tulo|card|bot[aã]o)\s*[:\-–]\s*(.{2,80})$/i.exec(t))){cur={cat:cat,titulo:limpa(m[1]),texto:''};its.push(cur);}
    else if((m=/^(?:mensagem|texto|conte[uú]do|coment[aá]rio|registro)\s*:\s*(.*)$/i.exec(t))){if(!cur){cur={cat:cat,titulo:'',texto:''};its.push(cur);}cur.texto+=m[1]?m[1]+'\n':'';}
    else if(x.n){if(x.n===topo){cat=limpa(t);cur=null;}else abre(t);}
    else if(titulo(t,i))abre(t);
    else{
      /* texto corrido sem titulo: cada paragrafo e um card */
      if(!cur){cur={cat:cat,titulo:'',texto:''};its.push(cur);}
      cur.texto+=t+'\n';
    }
    ant=t;
  }
  return its.map(function(y){return {cat:y.cat,titulo:y.titulo,texto:y.texto.replace(/\n{3,}/g,'\n\n').trim()};}).filter(function(y){return y.texto.length>=8;});
}
/* tabela com cabecalho titulo + mensagem (csv, tsv ou planilha qualquer) */
function deTabela(L){
  for(var i=0;i<Math.min(L.length,5);i++){
    var h=L[i].map(nor),t=h.findIndex(function(x){return /^(titulo|card|nome|assunto)$/.test(x);}),m=h.findIndex(function(x){return /^(conteudo|texto|mensagem|comentario|descricao|registro)$/.test(x);}),c=h.findIndex(function(x){return /^(categoria|situacao|problema|tipo)$/.test(x);});
    if(m>=0&&(t>=0||c>=0))return L.slice(i+1).map(function(l){return {cat:c<0?'':(l[c]||'').trim(),titulo:t<0?'':(l[t]||'').trim(),texto:(l[m]||'').trim()};}).filter(function(x){return x.texto;});
  }
  return null;
}
function csv(t){
  var p=t.split('\n')[0],s=['\t',';',','].sort(function(a,b){return p.split(b).length-p.split(a).length;})[0],L=[],l=[],c='',q1=false;
  t=t.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n');
  for(var i=0;i<t.length;i++){var z=t[i];
    if(q1){if(z==='"'){if(t[i+1]==='"'){c+='"';i++;}else q1=false;}else c+=z;}
    else if(z==='"'&&!c)q1=true;else if(z===s){l.push(c);c='';}else if(z==='\n'){l.push(c);L.push(l);l=[];c='';}else c+=z;}
  if(c||l.length){l.push(c);L.push(l);}
  return L;
}
async function leArquivo(f){
  var e=(f.name.match(/\.([^.]+)$/)||['',''])[1].toLowerCase(),its,nota='';
  if(f.size>20e6)throw new Error(f.name+' passa de 20 MB.');
  if(e==='xlsx'){its=[];(await xlsx(f,null)).forEach(function(L){its=its.concat(deTabela(L)||[]);});if(!its.length)throw new Error('Em '+f.name+' não achei colunas de título e mensagem.');}
  else if(e==='docx')its=divide(await leDocx(f));
  else if(e==='pdf'){var L=await lePdf(f);its=divide(L);nota=L.foto?'Lido de imagem. ':'';if(L.corte)its.aviso=f.name+': li só as 60 primeiras páginas.';}
  else if(/^image\//.test(f.type)){say('Lendo '+f.name+'...');var pr=await preparaImg(f),tt=await lePrint(pr);its=divide(costura(linhasTxt(tt)));nota='Lido de imagem. ';}
  else if(/^(txt|md|csv|tsv)$/.test(e)||/^text\/plain/.test(f.type)){
    var b=await f.arrayBuffer(),t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(b);}catch(x){t=new TextDecoder('windows-1252').decode(b);}
    its=/^[ct]sv$/.test(e)&&deTabela(csv(t))||divide(linhasTxt(t));
  }else throw new Error(e==='doc'?f.name+': salve como .docx ou PDF.':f.name+': tipo de arquivo não aceito.');
  its.forEach(function(x){x.nota=nota;});
  return its;
}
async function importaArquivos(fs,sits){
  if(rodando){say('Espere a etapa atual terminar.',1);return;}
  rodando=true;bI.disabled=bH.disabled=true;var its=[],er=[],pl=null;
  try{
    for(var i=0;i<Math.min(fs.length,20);i++){
      say('Lendo '+fs[i].name+' ('+(i+1)+'/'+fs.length+')...');
      try{
        if(/\.xlsx$/i.test(fs[i].name)){
          try{var L=await xlsx(fs[i],['Protocolos_Categorias','Protocolos_Cards']);pl=importa(L[0],L[1]);continue;}catch(e){if(!e.aba)throw e;}
        }
        var a=await leArquivo(fs[i]);if(!a.length)er.push(fs[i].name+': não achei mensagens.');if(a.aviso)er.push(a.aviso);its=its.concat(a);
      }catch(e){if(!e||!vivo)return;er.push(e.message);}
      if(!vivo)return;
    }
    if(fs.length>20)er.push('Li só os 20 primeiros arquivos.');
  }finally{rodando=false;bI.disabled=bH.disabled=false;if(ocr){ocr.terminate();ocr=null;}}
  if(its.length)confere(its,sits);else if(pl)textos(sits);
  say((pl?pl.cats.length+' categorias e '+pl.cards.length+' textos salvos. ':'')+(its.length?its.length+(its.length===1?' texto encontrado':' textos encontrados')+'. Confira antes de salvar. ':'')+er.join(' '),!!er.length);
}
var PES=/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|\(?\b\d{2}\)?\s?9?\d{4}-\d{4}\b|\S+@\S+\.\S+/;
/* tela de conferencia: nada e salvo antes do clique */
function confere(its,sits){
  var x=lido()||{cats:[],cards:[]},c=el('div','q'),cx=el('div'),dl=el('datalist');dl.id='yd-cats';tb.replaceChildren(c);
  its.forEach(function(a){
    var y=classifica(a.titulo,a.texto);
    if(a.cat){var k=x.cats.filter(function(z){return nor(z.nome)===nor(a.cat);})[0];if(k)a.cat=k.nome;}else a.cat=catDe(y,x);
    if(!a.titulo){var w=a.texto.replace(/\s+/g,' ').split(' ');a.titulo=w.slice(0,6).join(' ').replace(/[.,;:!?]+$/,'')+(w.length>6?'...':'');a.auto=true;}
    a.rep=x.cards.some(function(b){return nor(b.texto)===nor(a.texto);})||its.some(function(b){return b!==a&&b.visto&&nor(b.texto)===nor(a.texto);});a.visto=true;
    a.pes=PES.test(a.titulo+' '+a.texto);a.on=!a.rep&&!a.pes;
  });
  var bs=btn('',function(){salva();},'m');
  function conta1(){var n=its.filter(function(a){return a.on;}).length;bs.textContent='Salvar '+n+(n===1?' texto':' textos');bs.disabled=!n;}
  function cats(){var n=[];x.cats.map(function(a){return a.nome;}).concat(its.map(function(a){return a.cat;})).forEach(function(a){if(a&&!n.some(function(b){return nor(b)===nor(a);}))n.push(a);});dl.replaceChildren.apply(dl,n.map(function(a){return new Option(a,a);}));}
  function pinta(){
    cx.replaceChildren();cats();
    its.forEach(function(a,i){
      var d=el('div','ci'),t=el('div','ct'),k=el('input'),ti=el('input'),ca=el('input'),te=el('textarea'),z=el('div','r');
      k.type='checkbox';k.checked=a.on;k.setAttribute('aria-label','Salvar '+a.titulo);k.onchange=function(){a.on=k.checked;conta1();};
      ti.value=a.titulo;ti.setAttribute('aria-label','Título');ti.oninput=function(){a.titulo=ti.value;};
      ca.value=a.cat;ca.setAttribute('aria-label','Categoria');ca.setAttribute('list','yd-cats');ca.oninput=function(){a.cat=ca.value;};ca.onchange=cats;
      te.value=a.texto;te.rows=4;te.setAttribute('aria-label','Mensagem');te.oninput=function(){a.texto=te.value;};
      t.append(k,ti);d.append(t,el('div','ro','Categoria'),ca,el('div','ro','Mensagem'),te);
      var av=[a.rep?'Já existe.':'',a.pes?'Parece ter dado de cliente: remova antes de salvar.':'',(a.nota||'').trim()?'Lido de imagem: confira as palavras.':''].filter(Boolean).join(' ');
      if(av)d.append(el('div','av',av));
      if(i)z.append(btn('Juntar com o de cima',function(){var p=its[i-1];p.texto+='\n\n'+(a.auto?'':a.titulo+'\n')+a.texto;p.pes=p.pes||a.pes;p.rep=false;p.on=!p.pes;p.nota=p.nota||a.nota;its.splice(i,1);pinta();},'c'));
      if(i)d.append(z);cx.append(d);
    });
    conta1();
  }
  function salva(){
    var v=lido()||{cats:[],cards:[]},n=0,id=Date.now();
    var ruim=its.filter(function(a){return a.on&&(!a.titulo.trim()||!a.texto.trim()||!a.cat.trim());})[0];
    if(ruim){say('Preencha categoria, título e mensagem dos textos marcados.',1);return;}
    if(its.some(function(a){return a.on&&PES.test(a.titulo+' '+a.texto);})){say('Há dado de cliente (CPF, telefone ou e-mail) em um texto marcado. Remova ou desmarque.',1);return;}
    its.forEach(function(a){
      if(!a.on)return;var k=v.cats.filter(function(z){return nor(z.nome)===nor(a.cat);})[0];
      if(!k){k={id:'doc_'+(id++),nome:a.cat.trim()};v.cats.push(k);}
      v.cards.push({cat:k.id,titulo:a.titulo.trim(),texto:a.texto.trim(),d:1});n++;
    });
    try{localStorage.setItem(LT,JSON.stringify(v));}catch(e){say('O navegador não deixou salvar os textos.',1);return;}
    textos(sits);say(n+(n===1?' texto salvo.':' textos salvos.'));
  }
  var z=el('div','r');z.append(bs,btn('Descartar',function(){lido()?textos(sits):formTextos(sits);say('Nada foi salvo.');}));
  c.append(el('b','','Confira os textos'),el('div','','Ajuste categoria, título e mensagem. Só os marcados são salvos.'),dl,cx,z);pinta();
}
function apagaDocs(sits){
  var v=lido(),n=v.cards.filter(function(b){return b.d;}).length,c=el('div','q');tb.replaceChildren(c);
  c.append(el('b','','Apagar textos de documentos?'),el('div','','Remove '+n+(n===1?' texto':' textos')+' deste navegador. Os da planilha ficam. Não dá para desfazer.'));
  var z=el('div','r');z.append(btn('Apagar',function(){
    v.cards=v.cards.filter(function(b){return !b.d;});v.cats=v.cats.filter(function(k){return !/^d?doc_/.test(k.id)||v.cards.some(function(b){return b.cat===k.id;});});
    try{if(v.cards.length)localStorage.setItem(LT,JSON.stringify(v));else localStorage.removeItem(LT);}catch(e){}
    textos(sits);say('Textos de documentos apagados.');},'m'),btn('Cancelar',function(){formTextos(sits);}));c.append(z);
}
function formTextos(sits){
  var c=el('div','q');tb.replaceChildren(c);
  function pronto(x){textos(sits);say(x.cats.length+' categorias e '+x.cards.length+' textos salvos.');}
  var fi=el('input');fi.type='file';fi.multiple=true;fi.accept='.xlsx,.docx,.pdf,.txt,.md,.csv,.tsv,image/*';fi.hidden=true;fi.setAttribute('aria-label','Arquivos de textos');
  fi.onchange=function(){var a=Array.from(fi.files);fi.value='';if(a.length)importaArquivos(a,sits);};
  c.append(el('b','','Importar textos de registro'),el('div','','Planilha, Word, PDF, texto ou prints. O painel separa em categorias e mensagens, e você confere antes de salvar. Os arquivos são lidos neste navegador e não são enviados.'),fi);
  var z=el('div','r'),o=el('details');
  z.append(btn('Escolher arquivos',function(){fi.click();},'m'));
  if(lido())z.append(btn('Cancelar',function(){textos(sits);}));
  if((lido()||{cards:[]}).cards.some(function(b){return b.d;}))z.append(btn('Apagar textos de documentos',function(){apagaDocs(sits);}));
  c.append(z,o);o.append(el('summary','','Ou colar as abas da planilha'));
  function campo(n){var l=el('label','',n),i=el('textarea');i.rows=3;l.append(i);o.append(l);return i;}
  var a=campo('Protocolos_Categorias'),b=campo('Protocolos_Cards'),w=el('div','r');
  w.append(btn('Salvar textos',function(){try{pronto(importa(tabela(a.value),tabela(b.value)));}catch(e){say(e.message,1);}}));o.append(w);
}
/* sem card com o titulo certo: procura por palavras em titulo, categoria e texto */
var PAL={individual:['fibra rompida','rompimento'],fibra:['rota inoperante','rompimento'],rota:['rota inoperante'],olt:['olt','manutencao'],energia:['energia','tomada','desligad','falha de liga'],los:['los','sem sinal'],
  irregular:['sinal irregular','sinal alto','atenuad'],gerencia:['gerencia'],cabo:['cabo'],normal:['sem acesso','lentidao'],semsinal:['sem sinal','los','sem acesso'],roteador:['gerencia','roteador']};
function tem(t,w){return (' '+t).indexOf(' '+w)>=0;}
function sugestoes(x,sits){
  var a=x.cards.filter(function(b){
    /* card de documento tambem vale pelo nome da categoria */
    var c=b.d&&x.cats.filter(function(y){return y.id===b.cat;})[0];
    return sits.some(function(s){return TIT[s]&&(TIT[s].test(nor(b.titulo))||c&&TIT[s].test(nor(c.nome)));});});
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
  z.append(btn('Adicionar textos',function(){formTextos(sits);}));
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
      nova('Procedimento: otimizar canal','Para lentidão ou quedas. O Wi-Fi do cliente pode cair por alguns instantes.',
        ['Otimizar canal pelo Yoda','Se der erro, trocar manualmente: 2.4 GHz para 1, 6 ou 11 (modo BGN) e 5.8 GHz (modo AC), sempre no canal mais distante do atual, e salvar'],
        [btn('Iniciar procedimento',function(){canal(k);},'m'),btn('Só trocar manualmente',function(){canal(k,true);})]);
    }
  }
  menu();
}
function visivel(e){var b=e.getBoundingClientRect(),c=getComputedStyle(e);return b.width>0&&b.height>0&&c.visibility!=='hidden';}
/* acha o botao na aba certa do card: ONU e roteador tem, os dois, um "Reiniciar" */
var ABAS={onu:/^Informa..es ONU$/i,roteador:/^Informa..es Roteador$/i,rede:/^Configura..es da rede$/i};
async function botao(n,k,aba){
  if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');
  function guia(){return qa('.fiber-card ion-tab button').filter(function(b){return ABAS[aba].test(tx(b))&&visivel(b);});}
  function naAba(){var g=guia();return g.length===1&&/tab-selected/.test(g[0].className);}
  function acha(){return naAba()?qa('.fiber-card button').filter(function(b){return !b.closest('ion-tab')&&(b.getAttribute('data-testid')==='btn-'+n||tx(b)===n)&&visivel(b);}):[];}
  if(guia().length!==1)throw new Error('Não achei a aba '+({onu:'Informações ONU',roteador:'Informações Roteador',rede:'Configurações da rede'})[aba]+' (ou há mais de uma na tela).');
  if(!naAba()){
    var c=q('.fiber-card__body'),antes=c?c.innerHTML:'';
    guia()[0].click();
    await until(function(){var d=q('.fiber-card__body');return naAba()&&d&&d.innerHTML!==antes;},5000);
    if(!naAba())throw new Error('A aba do Yoda não abriu.');
  }
  await until(function(){return acha().length;},8000);
  /* o conteudo da aba tem de ser o da aba: ONU tem Consultar sinal, roteador tem Verificar gerencia */
  var marca={onu:'Consultar sinal',roteador:'Verificar gerência',rede:'Dispositivos conectados'}[aba];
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
  var ruim=avisoRuim(nv);
  return {t:tx(nv),ok:!ruim};
}
function avisoRuim(nv){
  return !!q('.ant-message-error,.ant-message-warning,.anticon-close-circle,.anticon-exclamation-circle,.ant-notification-notice-icon-error,.ant-notification-notice-icon-warning',nv)||/erro|falh|n[aã]o foi poss/i.test(tx(nv));
}
/* Configuracoes da rede > Otimizar canal: le a janela de resultado ou o erro no canto */
var colCan='';
function janelaCan(){return qa('.ant-modal,.cdk-overlay-pane').filter(function(e){return visivel(e)&&/Otimizar canal/i.test(tx(e))&&/Novo canal/i.test(tx(e));}).pop()||null;}
/* pergunta "Deseja continuar?" com Cancelar e Otimizar */
function perguntaCan(){return qa('.ant-modal,.cdk-overlay-pane,.ant-popover').filter(function(e){return visivel(e)&&/Otimizar canal/i.test(tx(e))&&/Deseja continuar/i.test(tx(e))&&!/Novo canal/i.test(tx(e));}).pop()||null;}
function botCan(e,re){return e?qa('button',e).filter(function(x){return re.test(tx(x))&&visivel(x);}):[];}
function otimizando(){return qa('.cdk-overlay-container,.ant-message,.ant-message-notice').some(function(e){return /Otimizando canal/i.test(tx(e));});}
async function fechaCan(){
  var pg=botCan(perguntaCan(),/^cancelar$/i);if(pg.length===1){pg[0].click();await until(function(){return !perguntaCan();},3000);}
  var e=janelaCan();if(!e)return;
  var b=qa('button',e).filter(function(x){return /^fechar$/i.test(tx(x));})[0]||q('.ant-modal-close',e);
  if(b){b.click();await until(function(){return !janelaCan();},3000);}
}
function leCan(e){
  var t=(e.innerText||'').replace(/\s+/g,' ');
  function f(re){var m=t.match(re);return m?{c:m[1],p:m[2]}:null;}
  return {a:f(/2[.,]4\s*GHz\s*Novo canal ap[oó]s otimiza[cç][aã]o\s*(\d+)\s*Pontua[cç][aã]o\s*(\d+)/i),b:f(/5(?:[.,]\d)?\s*GHz\s*Novo canal ap[oó]s otimiza[cç][aã]o\s*(\d+)\s*Pontua[cç][aã]o\s*(\d+)/i)};
}
/* ---- troca manual: Configuracoes da rede > Editar > Salvar ---- */
var BANDA={a:/^2[.,]4\s*GHz$/i,b:/^5(?:[.,]\d)?\s*GHz$/i},ROT=/^(Modo do Wi-Fi|Largura de banda|Canal)$/i;
function folhas(e){return qa('*',e).filter(function(x){return !x.children.length&&tx(x)&&visivel(x);});}
function toca(e){e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));}
/* onde esta o formulario: no card ou em uma janela */
function formRede(){return qa('.ant-modal,.ant-drawer-content').concat(qa('.fiber-card')).filter(function(e){if(!visivel(e))return false;var f=folhas(e);return f.some(function(x){return BANDA.a.test(tx(x));})&&f.some(function(x){return /^Canal$/i.test(tx(x));});})[0]||null;}
/* campo pelo rotulo, dentro da faixa: sobe do rotulo ate o maior bloco que ainda tem so esse rotulo */
function campoRede(fx,rot){
  var F=formRede();if(!F)return null;
  var on=false,l=null;
  folhas(F).some(function(x){var t=tx(x);if(BANDA.a.test(t)||BANDA.b.test(t)){if(on)return true;on=BANDA[fx].test(t);}else if(on&&rot.test(t)){l=x;return true;}return false;});
  if(!l)return null;
  var c=l;
  while(c.parentElement&&c.parentElement!==F){
    var f=folhas(c.parentElement);
    if(f.filter(function(x){return ROT.test(tx(x));}).length>1||f.some(function(x){return BANDA.a.test(tx(x))||BANDA.b.test(tx(x));}))break;
    c=c.parentElement;
  }
  return {c:c,l:l,v:folhas(c).filter(function(x){return x!==l;}).map(tx).join(' ')};
}
function igual(a,b){return nor(a).replace(/ /g,'')===nor(b).replace(/ /g,'');}
/* abre a lista e devolve as opcoes que apareceram */
async function abreLista(fx,rot){
  var p=campoRede(fx,rot);if(!p)return null;
  var alvos=[],ic=qa('svg,i,ion-icon',p.c).filter(visivel).pop(),fv=folhas(p.c).filter(function(x){return x!==p.l;})[0];
  if(ic)alvos.push(ic);if(fv&&fv.parentElement)alvos.push(fv.parentElement);
  qa('input,button,[role=combobox],[class*=select]',p.c).forEach(function(x){alvos.push(x);});
  for(var i=0;i<alvos.length;i++){
    if(!alvos[i].isConnected)continue;
    var antes=folhas(D.body);toca(alvos[i]);
    var ops=await until(function(){
      var n=folhas(D.body).filter(function(x){return antes.indexOf(x)<0&&!host.contains(x)&&x!==fv;});
      return n.length?n:null;},1200);
    if(ops){await wait(200);return folhas(D.body).filter(function(x){return antes.indexOf(x)<0&&x!==fv;});}
  }
  return null;
}
async function fechaLista(fx,rot,ops){
  if(!ops.some(function(x){return x.isConnected&&visivel(x);}))return;
  var p=campoRede(fx,rot);if(p)toca(p.l);
  if(await until(function(){return !ops.some(function(x){return x.isConnected&&visivel(x);});},500))return;
  D.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',keyCode:27,bubbles:true}));toca(D.body);
  if(await until(function(){return !ops.some(function(x){return x.isConnected&&visivel(x);});},500))return;
  var ic=p&&qa('svg,i,ion-icon',p.c).filter(visivel).pop();if(ic)toca(ic);
  await until(function(){return !ops.some(function(x){return x.isConnected&&visivel(x);});},800);
}
/* escolhe(textos) devolve o valor desejado entre as opcoes da lista */
async function trocaCampo(fx,rot,nome,escolhe,v2){
  var velho=(campoRede(fx,rot)||{}).v,ops=await abreLista(fx,rot);v2();
  if(!ops)throw new Error('A lista '+nome+' não abriu.');
  var qr=escolhe(ops.map(tx));
  if(qr===null){await fechaLista(fx,rot,ops);throw new Error('A lista '+nome+' não tem a opção esperada.');}
  var o=ops.filter(function(x){return igual(tx(x),qr);})[0];
  toca(o);await until(function(){var p=campoRede(fx,rot);return p&&igual(p.v,qr);},2000);
  await fechaLista(fx,rot,ops);v2();
  var p=campoRede(fx,rot);
  if(!p||!igual(p.v,qr))throw new Error('O campo '+nome+' não aceitou '+qr+' (ficou "'+(p?p.v:'')+'", era "'+velho+'").');
  return qr;
}
function longe(L,at){
  /* mais distante do atual; empate fica com o menor */
  return L.slice().sort(function(m,n){return Math.abs(n-at)-Math.abs(m-at)||m-n;})[0];
}
async function manual(k,v2){
  var salvou=false,editou=false,feito=[];
  function cardBot(re){var F=formRede(),R=F&&F.closest('.fiber-card')||F;return botCan(R,re);}
  try{
    say('Troca manual: lendo os canais atuais...');
    var ed=await botao('Editar',k,'rede');v2();
    if(!await until(function(){var p=campoRede('a',/^Canal$/i);return p&&p.v;},15000))throw new Error('Não achei o canal atual do 2.4 GHz.');
    await wait(500);v2();
    var de={},quer={};['a','b'].forEach(function(x){var c=campoRede(x,/^Canal$/i),m=campoRede(x,/^Modo do Wi-Fi$/i),w=campoRede(x,/^Largura de banda$/i);if(c)de[x]={c:c.v,m:m?m.v:'',w:w?w.v:''};});
    ed=await botao('Editar',k,'rede');ed.click();editou=true;
    if(!await until(function(){return cardBot(/^salvar$/i).length===1;},10000))throw new Error('O botão Salvar não apareceu depois do Editar.');
    await wait(500);v2();
    var CF=[['a','2.4 GHz','BGN',function(t){return t.filter(function(y){return /^(1|6|11)$/.test(y);}).map(Number);}],
      /* 5.8: sem os canais 52 a 144, que o roteador pode largar por causa de radar */
      ['b','5.8 GHz','AC',function(t){return t.filter(function(y){return /^\d{2,3}$/.test(y)&&[36,40,44,48,149,153,157,161].indexOf(+y)>=0;}).map(Number);}]];
    for(var i=0;i<CF.length;i++){
      var x=CF[i][0],n=CF[i][1],md=CF[i][2],fl=CF[i][3];
      if(!de[x])continue;
      say('Troca manual: configurando o '+n+'...');
      quer[x]={m:md};
      if(!igual(campoRede(x,/^Modo do Wi-Fi$/i).v,md))await trocaCampo(x,/^Modo do Wi-Fi$/i,'Modo do Wi-Fi ('+n+')',function(t){return t.filter(function(y){return igual(y,md);})[0]||null;},v2);
      var at=parseInt(de[x].c,10);
      quer[x].c=await trocaCampo(x,/^Canal$/i,'Canal ('+n+')',function(t){var L=fl(t).filter(function(y){return y!==at;});return L.length?String(isNaN(at)?L[0]:longe(L,at)):null;},v2);
    }
    /* trava: confere tudo de novo antes de salvar */
    Object.keys(quer).forEach(function(x){
      var c=campoRede(x,/^Canal$/i),m=campoRede(x,/^Modo do Wi-Fi$/i),w=campoRede(x,/^Largura de banda$/i),n=x==='a'?'2.4 GHz':'5.8 GHz';
      if(!c||!m||!igual(c.v,quer[x].c)||!igual(m.v,quer[x].m))throw new Error('Os valores do '+n+' na tela não são os escolhidos.');
      if(de[x].w&&(!w||!igual(w.v,de[x].w)))throw new Error('A largura de banda do '+n+' mudou sozinha de '+de[x].w+' para '+(w&&w.v||'vazio')+'.');
      feito.push(n+': canal '+de[x].c+' para '+quer[x].c+(igual(de[x].m,quer[x].m)?', modo '+quer[x].m:', modo '+(de[x].m||'vazio')+' para '+quer[x].m));
    });
    var sv=cardBot(/^salvar$/i);if(sv.length!==1||sv[0].disabled)throw new Error('O botão Salvar está desativado.');
    v2();
    var av=avisos(),jn=janelas(),e0=tx(q('app-new-events-card')).split(/Configura[cç][aã]o atualizada/i).length,res=null,conf=false,estr=false,t0=Date.now();
    salvou=true;sv[0].click();
    await until(function(){
      if(!vivo||chave()!==k)return true;
      if(!conf){
        var w=janelas().filter(function(y){return jn.indexOf(y)<0&&qa('button',y).some(visivel)&&/deseja|confirm|continuar|salvar/i.test(tx(y));}).pop();
        if(w){var sim=botCan(w,/^(sim|ok|salvar|confirmar|continuar|aplicar)$/i);if(sim.length===1){conf=true;sim[0].click();}else{estr=true;return true;}}
      }
      var n=avisos().filter(function(y){return av.indexOf(y)<0&&tx(y)&&!q('.anticon-loading',y);})[0];
      if(n){res={ok:!avisoRuim(n),t:tx(n)};return true;}
      if(tx(q('app-new-events-card')).split(/Configura[cç][aã]o atualizada/i).length>e0){res={ok:true,t:'Configuração atualizada'};return true;}
      say('Troca manual: salvando... '+Math.round((Date.now()-t0)/1000)+' s');return false;},120000);
    v2();
    if(estr)return {st:'atencao',t:'Confirme a troca de canal no Yoda',d:'O Yoda abriu uma pergunta que não reconheci. '+feito.join(' | '),aberto:true};
    if(!res)return {st:'atencao',t:'Troca de canal salva, sem resposta do Yoda',d:feito.join(' | ')+'. Confira em Configurações da rede.'};
    if(!res.ok)return {st:'erro',t:'O Yoda não salvou a troca de canal',d:res.t,desfaz:true};
    return {st:'ok',t:'Canais trocados manualmente',d:feito.join(' | ')+'. Peça para o cliente testar.'};
  }catch(e){
    if(e)e.salvou=salvou;
    if(editou&&!salvou&&chave()===k)await descarta(k);
    throw e;
  }
}
/* sai da edicao sem salvar */
async function descarta(k){
  try{
    var F=formRede(),R=F&&F.closest('.fiber-card')||F,c=botCan(R,/^(cancelar|descartar)$/i);
    if(c.length===1)c[0].click();
    if(!await until(function(){var G=formRede();return !G||!botCan(G.closest('.fiber-card')||G,/^salvar$/i).length;},c.length===1?3000:200))await atualiza(k);
  }catch(e){}
}
async function canal(k,direto){
  if(rodando)return;
  rodando=true;bI.disabled=bH.disabled=true;bR.hidden=true;lst.replaceChildren();th.replaceChildren();
  var volta=foto(),comecou=false;
  function v2(){if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');}
  function falha(d){item({st:'erro',t:'Otimizar canal não funcionou',d:d});}
  var aberto=false;
  async function troca(){
    var x;
    try{x=await manual(k,v2);}
    catch(e){if(!e)throw e;x={st:'erro',t:'Troca manual não concluída',d:e.message+(e.salvou?' O Salvar já tinha sido clicado: confira no Yoda.':' Nada foi salvo.')};}
    item(x);aberto=!!x.aberto;
    if(x.desfaz&&chave()===k)await descarta(k);
    if(x.st!=='ok'&&chave()===k){colCan=coleta().t;caixa('O que fazer','Confira em Configurações da rede e, se precisar, troque o canal no Yoda.',null,[btn('Tentar de novo',function(){canal(k,true);})]);}
    say(x.st==='ok'?'Procedimento concluído.':x.t+'.',x.st!=='ok');
    if(chave()===k)textos(['normal']);
  }
  try{
    if(direto){await troca();return;}
    say('Otimizando o canal do Wi-Fi...');
    await fechaCan();
    var b=await botao('Otimizar canal',k,'rede');v2();
    var av=avisos();
    b.click();
    await until(function(){return !vivo||chave()!==k||botCan(perguntaCan(),/^otimizar$/i).length===1;},10000);
    v2();
    var sim=botCan(perguntaCan(),/^otimizar$/i);
    if(sim.length!==1){colCan=coleta().t;await fechaCan();falha('A confirmação do Yoda não apareceu como esperado. Nada foi otimizado.');say('A otimização não começou.',1);return;}
    comecou=true;sim[0].click();
    /* o aviso "Otimizando canal..." fica no topo; se sumir e os canais nao aparecerem, deu erro */
    var visto=false,sumiu=0,erro='',ant='',desde=0,t0=Date.now();
    var ok=await until(function(){
      if(!vivo||chave()!==k)return true;
      var e=janelaCan();
      if(e){var t=tx(e);if(t!==ant){ant=t;desde=Date.now();}var z=leCan(e);if(z.a||z.b)return !q('.ant-spin-spinning,.anticon-loading',e)&&Date.now()-desde>=1000;}
      var n=avisos().filter(function(x){return av.indexOf(x)<0&&tx(x)&&!/Otimizando canal/i.test(tx(x))&&avisoRuim(x);})[0];if(n)erro=tx(n);
      if(otimizando()){visto=true;sumiu=0;say('Otimizando o canal do Wi-Fi... '+Math.round((Date.now()-t0)/1000)+' s');return false;}
      if(!sumiu)sumiu=Date.now();
      /* folga para a janela de resultado abrir depois que o aviso some */
      return Date.now()-sumiu>=(visto?6000:30000);},300000);
    v2();
    var fz=janelaCan()&&leCan(janelaCan());
    if(!fz||!(fz.a||fz.b)){
      colCan=coleta().t;
      falha(erro?'O Yoda retornou: '+erro:ok?(visto?'O aviso "Otimizando canal" sumiu sem mostrar os novos canais.':'O Yoda não mostrou o andamento nem o resultado.'):'A otimização passou de 5 minutos sem resultado.');
      await troca();return;
    }
    var z=leCan(janelaCan());await fechaCan();
    item({st:'ok',t:'Canal otimizado',d:[z.a&&'2.4 GHz: canal '+z.a.c+' (pontuação '+z.a.p+')',z.b&&'5.8 GHz: canal '+z.b.c+' (pontuação '+z.b.p+')'].filter(Boolean).join(' | ')+'. Peça para o cliente testar.'});
    say('Procedimento concluído.');textos(['normal']);
  }catch(e){if(e){falha(e.message+(comecou?' A otimização já tinha começado e pode terminar no Yoda.':''));say('A otimização não foi concluída.',1);}}
  finally{try{if(!aberto)await volta();}catch(e){}rodando=false;bI.disabled=bH.disabled=false;}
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
  try{c=coleta();if(colSin)c.t+='\n## CONSULTAR SINAL NAO RECONHECIDO\n'+colSin;if(colCan)c.t+='\n## OTIMIZAR CANAL COM ERRO\n'+colCan;if(jGer)c.t+='\n## ULTIMA FALHA DE GERENCIA\n'+jGer;}catch(e){say('Erro ao coletar: '+e.message,1);return;}
  try{await navigator.clipboard.writeText(c.t);say('Tela copiada ('+c.t.length+' caracteres)'+(c.jan?'.':', mas não achei nenhuma janela aberta.')+' Confira se não sobrou dado de cliente antes de enviar.');}
  catch(e){say('O navegador bloqueou a cópia. Clique de novo em Coletar tela.',1);}
}
say('Clique em Iniciar análise.');
})();
