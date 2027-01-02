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
var CS=document.currentScript,ID='yd-print',D=document,old=D.getElementById(ID);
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
var VOC='onu olt cpe mac ip ipv4 ipv6 lan wan wifi ssid rx tx dbm pon gpon ghz mhz los tl1 vlan vlans rota ativa inativa inoperante sinal sem com bom ruim online offline ativo inativo ativar reiniciar reconfigurar trocar alterna modo consultar checar spliter splitter porta portas cliente clientes contrato status estado resultado obtido esperado erro falha energia manutenção manutencao desligada desligado canal canais otimizar otimização largura banda potência potencia automático automatico roteador dispositivo dispositivos conectado conectados desconectado interface nome número numero de do da dos das série serie serial hostname fabricante modelo versão uptime temperatura distância distancia última ultima visita data hora atualizar atualizado sucesso sim não nao nenhum nenhuma todos todas local remoto caixa cto informações configurações rede senha usuário bridge router deseja realmente cancelar confirmar salvar fechar aplicar ok novo agendamento encaminhar chamado aguardar para suporte externo quais são os tipos problemas qual tipo selecione um serviço revisão continuar enviar'.split(' ');
function coleta(so){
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
    livre=livre||(/dropdown-menu-item/.test(e.className)&&/\((reparo|servi[cç]o)[^)]*\)$/i.test(tx(e)))||/^(button|th|label)$/i.test(e.tagName)||e.classList.contains('info-grid__label');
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
  if(so)return {t:'## TELA\n'+anda(so)};
  qa('.cdk-overlay-container .cdk-overlay-pane,.cdk-overlay-container .ant-modal,.cdk-overlay-container .ant-drawer,nz-modal-container,.ant-modal,.ant-drawer-content,nz-message-container,nz-notification-container')
    .filter(function(e,i,a){return serve(e)&&tx(e)&&!a.some(function(o){return o!==e&&o.contains(e);});}).forEach(function(e){L.push('## JANELA',anda(e));});
  [janEnc(),janAg()].forEach(function(e){if(e&&!qa('.ant-modal,.ant-drawer-content').some(function(o){return o===e||o.contains(e)||e.contains(o);}))L.push('## JANELA DO CHAMADO',anda(e));});
  var jan=L.length>1;
  if(passosV.length)L.push('## PASSOS DO PAINEL',passosV.map(function(x){return mk(x,true);}).join('\n'));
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
async function abreAviso(segue,vale){
  var p=pilula(),b=p&&q('[aria-label="testarRota"]',p.P);
  if(!b)return false;
  say('Abrindo o aviso da pílula...');toca(b);
  var fora=0,ab=0;
  await until(function(){
    if(!vivo||cancel)return true;
    var x=pilula(),t=x&&tipoPilula(x);
    /* durante o teste a cor pode mudar: so conta o que ficar parado */
    if(t&&vale()&&x.aviso&&visivel(x.aviso)){fora=0;ab=ab||Date.now();return Date.now()-ab>=800;}
    ab=0;if(x&&!vale()){fora=fora||Date.now();return Date.now()-fora>=4000;}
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
st.textContent=':host{all:initial}*{box-sizing:border-box;font-family:system-ui,sans-serif}[hidden]{display:none!important}.p{width:330px;height:520px;min-width:250px;min-height:150px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);resize:both;overflow:hidden;display:flex;flex-direction:column;background:#fff;color:#1c2536;border:1px solid #c9d2e0;border-radius:10px;box-shadow:0 8px 30px rgba(0,21,80,.3);font-size:13px;line-height:1.4}.h{flex:none;display:flex;align-items:center;gap:8px;background:#001550;color:#fff;padding:9px 12px;font-weight:600;cursor:move;user-select:none;touch-action:none}.h span{flex:1}.f{flex:1;overflow:auto;padding:10px 12px}.b{flex:none;padding:8px 20px 12px 12px;border-top:1px solid #dde3ec}button{font-size:13px;padding:7px 10px;border:1px solid #0858ce;border-radius:6px;background:#fff;color:#0858ce;cursor:pointer}button:hover{background:#edf3fc}button:disabled{opacity:.45;cursor:default}button.m{background:#0858ce;color:#fff}.h button{border-color:#fff8;background:transparent;color:#fff;padding:3px 9px}.i{padding:7px 9px;border-radius:4px;margin-bottom:6px;background:#eef1f6;overflow-wrap:anywhere}.i.vermelho,.i.erro{background:#fde5e3}.i.verde,.i.ok{background:#e6f5ec}.i.atencao{background:#fff3d6}.i b{display:block}.r{display:flex;flex-wrap:wrap;gap:6px}.q{border:1px solid #0858ce;border-radius:6px;padding:9px 10px;margin-bottom:8px}.q b{display:block;margin-bottom:3px}.q ol{margin:5px 0;padding-left:20px}.q .r{margin-top:8px}.bu{position:relative;margin-bottom:9px}.bu svg{position:absolute;left:9px;top:8px;width:16px;height:16px;fill:none;stroke:#46505f;stroke-width:1.6;stroke-linecap:round}.bu input{width:100%;font-size:13px;padding:7px 8px 7px 31px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536}button.c{padding:4px 9px;border-color:#9aa8bd;border-radius:14px;color:#1c2536}button.c[aria-pressed=true]{background:#001550;border-color:#001550;color:#fff}.cp{display:inline-flex;max-width:100%}.cp button:first-child{border-radius:6px 0 0 6px;text-align:left}.cp .z{border-left:0;border-radius:0 6px 6px 0;padding:7px 9px;color:#46505f}.cp .z:hover{color:#b3261e}.cp .z.mais:hover{color:#0858ce}.mm{min-width:34px;font-weight:600}.q .bu{margin:7px 0 0}.res>div{color:#46505f;margin-top:7px}.aj{border:1px solid #dde3ec;border-radius:6px;padding:9px 10px;margin-bottom:8px}.aj>summary{margin:0;font-weight:600}.aj .q{border:0;padding:6px 0 0;margin:0}.aj>b{display:block;margin-bottom:3px}.aj>.r{margin-top:8px}.ed{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,21,80,.4);color:#1c2536;font-size:14px;line-height:1.45}.ec{width:min(940px,calc(100vw - 24px));height:min(700px,calc(100vh - 24px));display:flex;flex-direction:column;overflow:hidden;background:#fff;border-radius:10px;box-shadow:0 12px 40px rgba(0,21,80,.4)}.eh{flex:none;display:flex;align-items:center;background:#001550;color:#fff;padding:10px 14px;font-weight:600}.eh span{flex:1;font-size:15px}.eh button{width:32px;height:28px;padding:0;border-color:#fff8;background:transparent;color:#fff;font-weight:600}.eg{flex:1;min-height:0;display:grid;grid-template-columns:280px 1fr}.ee{display:flex;flex-direction:column;min-height:0;border-right:1px solid #dde3ec;padding:12px;background:#f5f7fb}.ee>button{margin-bottom:10px}.eL{flex:1;overflow:auto}.eL button{display:block;width:100%;text-align:left;border:0;background:transparent;color:#1c2536;padding:7px 8px;border-radius:5px;overflow-wrap:anywhere}.eL button:hover{background:#e4eaf4}.eL button[aria-current=true]{background:#001550;color:#fff}.eL small{display:block;font-size:12px;color:#46505f}.eL [aria-current=true] small{color:#d5ddec}.eF{min-height:0;display:flex;flex-direction:column}.eS{flex:1;overflow:auto;padding:14px 18px}.eS>label,.eS fieldset,.eS .par{margin:0 0 14px}.eS label{display:block;font-weight:600}.eS label.ck{display:inline-flex;align-items:center;gap:6px;margin-right:18px;font-weight:400}.eS label.ck input{width:16px;height:16px;margin:0}.eS input:not([type=checkbox]):not([type=radio]),.eS textarea{display:block;width:100%;margin-top:4px;padding:8px 9px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536;font-size:14px;font-weight:400}.eS textarea{min-height:170px;resize:vertical}.eS fieldset{border:0;padding:0}.eS legend{font-weight:600;padding:0;margin-bottom:5px}.eS small{display:block;font-size:12.5px;font-weight:400;color:#46505f;margin-top:4px}.par{display:grid;grid-template-columns:1fr 1fr;gap:14px}.eB{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 18px;border-top:1px solid #dde3ec}.eB div{flex:1 0 100%;min-height:19px}.eB div.e{color:#b3261e}@media(max-width:720px){.eg{grid-template-columns:1fr;grid-template-rows:220px 1fr}.ee{border-right:0;border-bottom:1px solid #dde3ec}.par{grid-template-columns:1fr}}.ini{display:flex;justify-content:center;padding:6px 0 14px}.sa:not(:has(.i:not([hidden]),.q,img)) .ini{padding:125px 0}button.vd{background:#1b7f43;border-color:#1b7f43;color:#fff;font-size:15px;font-weight:600;padding:12px 26px;border-radius:8px}button.vd:hover{background:#166a38}.h .jn{width:32px;height:28px;padding:0;font-weight:600;line-height:1}.h .eng{width:32px;height:28px;justify-content:center;align-items:center;padding:3px 6px;display:inline-flex}.eng svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5}.h .eng[aria-pressed=true]{background:#fff;color:#001550}.tc{font-size:14px;font-weight:600;margin-bottom:8px}.ex{margin-left:6px;font-size:11px;padding:1px 6px;border-radius:8px;background:#fff3d6;color:#6b4300}.ci{border-top:1px solid #dde3ec;padding:9px 0}.pv{margin-top:4px;color:#46505f;max-height:54px;overflow:hidden}.av{color:#8a4b00;margin-bottom:8px}.q label>input:not([type=radio]){display:block;width:100%;font-size:13px;padding:7px 8px;margin-top:4px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536}.q label>textarea{margin-top:4px}.q select{display:block;width:100%;font-size:13px;padding:6px 8px;margin-top:4px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536}fieldset{border:0;margin:8px 0 0;padding:0}legend{padding:0}.q .ra{display:inline-flex;align-items:center;gap:5px;margin:4px 14px 0 0}.q .ra input{width:auto;margin:0}details>.r{margin-top:6px}.q textarea{resize:vertical;width:100%;font-size:13px;padding:6px 8px;border:1px solid #9aa8bd;border-radius:6px;background:#fff;color:#1c2536;margin-top:8px}.q label{display:block;margin-top:8px}summary{cursor:pointer;margin-top:8px}.s{min-height:18px;margin-bottom:6px}.s.e{color:#b3261e}[role=tablist]{display:flex}.n{flex:none;border-bottom:1px solid #dde3ec;background:#f5f7fb}.n button{flex:1;border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;color:#46505f;padding:9px 4px 6px;font-weight:600}.n button[aria-selected=true]{border-bottom-color:#0858ce;color:#0858ce;background:#fff}.sn{gap:5px;flex-wrap:wrap;margin-bottom:10px}.sn button{padding:4px 10px;border-color:#9aa8bd;border-radius:14px;color:#1c2536}.sn button[aria-selected=true]{background:#001550;border-color:#001550;color:#fff}button:focus-visible{outline:2px solid #f08a24;outline-offset:1px}.g{margin-bottom:10px}.g p{margin:0 0 8px;color:#46505f}.g .t{font-weight:600;margin:12px 0 6px;color:#1c2536}.b:not(:has(button:not([hidden]))),.min .b:not(:has(button:not([hidden]):not(.rf))){display:none}.h{flex-wrap:wrap}.hs{display:none!important}.min{width:270px!important;height:auto!important;min-height:0;resize:none}.min .n,.min .f,.min .rf{display:none}.ag{display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;margin-bottom:9px;cursor:pointer}.ag input{margin:0;width:15px;height:15px}.ag small{flex:1 0 100%;font-size:12px;color:#8a4b00}.ag small:empty{display:none}.q li.ok::marker{content:\'✓ \'}.q li.ok{color:#1b7f43}.q li.ag2{font-weight:600}.min .h .hs{display:block!important;flex:1 0 100%;font-weight:400;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.min .hs:empty{display:none!important}img{max-width:100%;border:1px solid #c9d2e0;border-radius:4px;margin:0 0 8px;display:block}';
var p=el('div','p'),h=el('div','h'),f=el('div','f'),bb=el('div','b'),s=el('div','s'),hs=el('span','hs'),xb=el('div'),ag=el('label','ag'),sg=el('div'),nv=el('div','n'),so=false,th=el('div'),inf=el('div','i'),lst=el('div'),tb=el('div'),eb=el('div'),r=el('div','r');
s.setAttribute('role','status');
function btn(t,fn,c){var b=el('button',c||'',t);b.type='button';b.onclick=fn;return b;}
var passosV=[];
function say(m,e){if(m&&m!==passosV[passosV.length-1]&&!/ em \d\.\.\.$|\d+ s$/.test(m)){passosV.push(m);if(passosV.length>40)passosV.shift();}if(so)m=m.replace(/^3\/3 /,'');s.textContent=hs.textContent=m;s.className='s'+(e?' e':'');}
var bI=btn('Iniciar análise',function(){analisa();},'vd'),bX=btn('Cancelar envio',function(){cancel=true;}),bR=btn('Refazer e enviar',function(){envia(ultimo,true,ultMan);},'rf'),
  bP=btn('Enviar só a pílula',function(){soPilula=true;}),bF=btn('Incluir imagens',function(){if(!pedeFoto&&semCopia.length){pedeFoto=capturaImagens(semCopia);querFoto=1;}},'m'),bG=btn('Enviar sem imagens',function(){querFoto=2;}),bH=btn('Print hakuna',function(){envia('hk');}),bQ=btn('Print da pílula',function(){envia('rota',false,true);}),bC=btn('Coletar tela',coletar),bV=btn('Parar re-verificação',function(){paraRev=true;});
var paraRev=false;bV.hidden=true;
var querFoto=0,pedeFoto=null,semCopia=[];bF.hidden=bG.hidden=true;
bX.hidden=bR.hidden=bP.hidden=inf.hidden=true;
var bM=btn('_',function(){minimiza(!p.classList.contains('min'));});
var bE1=btn('',function(){if(!rodando)say('');var mi=p.classList.contains('min');if(mi)minimiza(false);abre(aba==='C'&&!mi?antes:'C');},'eng'),antes='A';
bE1.setAttribute('aria-label','Configurações');bE1.title='Configurações';
(function(){
  var N='http://www.w3.org/2000/svg',v=D.createElementNS(N,'svg'),c=D.createElementNS(N,'circle'),d=D.createElementNS(N,'path'),t='';
  v.setAttribute('viewBox','0 0 20 20');v.setAttribute('aria-hidden','true');c.setAttribute('cx','10');c.setAttribute('cy','10');c.setAttribute('r','2.6');
  /* engrenagem de 8 dentes */
  for(var i=0;i<8;i++)[[-.26,6],[-.17,8.2],[.17,8.2],[.26,6]].forEach(function(p){var a=i*Math.PI/4+p[0];t+=(t?'L':'M')+(10+p[1]*Math.cos(a)).toFixed(2)+' '+(10+p[1]*Math.sin(a)).toFixed(2);});
  d.setAttribute('d',t+'Z');d.setAttribute('stroke-linejoin','round');v.append(d,c);bE1.append(v);
})();
function nomeia(b,n){b.setAttribute('aria-label',n);b.title=n;return b;}
nomeia(bM,'Minimizar').className='jn';
h.append(el('span','','YoAssist'),bE1,bM,nomeia(btn('X',fechar,'jn'),'Fechar'),hs);
/* duas partes (Analise e Preencher) e as configuracoes, na engrenagem. So trocam o que aparece */
var LA='yoassist-aba',aba='',subR='',sec={},acoes=[bI,bH,bQ],ultMan=false;
function trava(v){acoes.forEach(function(b){b.disabled=v;});}
function acao(t,fn,c){var b=btn(t,fn,c);acoes.push(b);return b;}
function marca(g,n){qa('button',g).forEach(function(b){b.setAttribute('aria-selected',b.dataset.n===n);});}
function guias(c,L,fn){var g=el('div',c);g.setAttribute('role','tablist');L.forEach(function(x){var b=btn(x[1],function(){fn(x[0]);});b.setAttribute('role','tab');b.dataset.n=x[0];g.append(b);});return g;}
function grupo(){var g=el('div','g');g.append.apply(g,arguments);return g;}
function fila(){var g=el('div','r');g.append.apply(g,arguments);return g;}
nv=guias('n',[['A','Análise'],['R','Preencher']],function(x){if(!rodando&&x!==aba)say('');abre(x);});
/* resultados: ficam na parte em que a acao comecou */
var resA=el('div'),resC=el('div'),dProc=el('div'),dAj=el('div'),
  nC=guias('sn',[['proc','Processos individuais'],['aj','Ajustes']],abreC);
function leva(e){e.append(inf,lst,sg,th);f.scrollTop=0;}
function tit(t){return el('div','t',t);}
sec.A=el('div','sa');var gI=el('div','ini');gI.append(bI);sec.A.append(gI,resA);
sec.R=el('div');sec.R.append(ag,xb,eb,tb);
dProc.append(resC,grupo(tit('Etapas da análise'),fila(acao('Hakuna',function(){etapa('Lendo o hakuna...',eHakuna);}),acao('Sinal da ONU',function(){etapa('Consultando o sinal da ONU...',eSinal);}),acao('Splitter',function(){etapa('Consultando o splitter...',eSplitter);}),
    acao('Gerência do roteador',function(){etapa('Verificando a gerência do roteador...',eGer);}),acao('Dispositivos conectados',function(){etapa('Procurando o roteador...',eDis);}))),
  grupo(tit('Procedimentos'),el('p','','Mostra as etapas antes. Só começa em Iniciar procedimento.'),fila(acao('Reiniciar e ativar',function(){prepara(cxReinicia);}),acao('Otimizar canal',function(){prepara(cxCanal);}))),
  grupo(tit('Prints'),el('p','','Gera o print, anexa no chamado e envia em 3 segundos.'),fila(bQ,bH)));
sec.C=el('div');sec.C.append(el('div','tc','Configurações'),nC,dProc,dAj);
leva(resA);
r.append(bF,bG,bV,bR,bP,bX);f.append(s,sec.A,sec.R,sec.C);bb.append(r);p.append(h,nv,f,bb);sh.append(st,p);
function abre(x){
  if(aba!=='C'&&aba)antes=aba;
  aba=x;marca(nv,x);bE1.setAttribute('aria-pressed',x==='C');Object.keys(sec).forEach(function(y){sec[y].hidden=y!==x;});f.scrollTop=0;
  if(x==='C'){abreC('proc');return;}
  try{localStorage.setItem(LA,x);}catch(e){}
  if(x!=='R')return;
  /* sugestao de outro chamado nao vale neste */
  if(ultSit.length&&ultK!==chave())sugere([]);
  if(agP!==protocolo()){agP=protocolo();agB=null;}
  subR='textos';pintaAg();textos();
}
function abreC(x){marca(nC,x);dProc.hidden=x!=='proc';dAj.hidden=x!=='aj';if(x==='aj'){desfaz=null;ajustes();}}
/* terminou: painel como em um atendimento novo. A mensagem fica alguns segundos */
function zera(){
  vigia++;segueFx=null;agMan=agB=null;
  [lst,xb,eb,th].forEach(function(e){e.replaceChildren();});inf.hidden=bR.hidden=true;leva(resA);
  sugere([]);if(subR)textos();pintaAg();
  var m=s.textContent;setTimeout(function(){if(vivo&&!rodando&&s.textContent===m)say('');},8000);
}
/* externo: zera quando a janela do agendamento fecha */
async function zeraDepois(){
  var v=vigia,n=0;
  while(vivo&&v===vigia){await wait(500);n=rodando||janAg()?0:n+1;if(n>=3){if(vivo&&v===vigia){say('');zera();}return;}}
}
function minimiza(v){
  p.classList.toggle('min',v);bM.textContent=v?'▢':'_';nomeia(bM,v?'Abrir':'Minimizar');
  if(host.style.left){var b=p.getBoundingClientRect();poe(b.left,b.top);}
}
/* digitar no painel nao aciona atalhos do Yoda */
['keydown','keypress','keyup'].forEach(function(e){p.addEventListener(e,function(x){x.stopPropagation();});});
D.body.appendChild(host);
var vivo=true,cancel=false,rodando=false,soPilula=false,ultimo='rota';
/* posicao e tamanho */
var RECENTE=15; /* minutos: ultima resposta do roteador ainda conta como agora */
var REV=10,PAUSA=3000; /* re-verificacoes do sinal e intervalo */
var TENTA=3; /* consultas ao splitter quando ninguem aparece com sinal */
var LS='yoassist-painel',arr=null;
function salvo(){try{return JSON.parse(localStorage.getItem(LS))||{};}catch(e){return {};}}
function guarda(){if(!vivo)return;var b=p.getBoundingClientRect(),a=salvo(),mi=p.classList.contains('min');try{localStorage.setItem(LS,JSON.stringify({x:Math.round(b.left),y:Math.round(b.top),w:mi?a.w:Math.round(b.width),h:mi?a.h:Math.round(b.height)}));}catch(e){}}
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
p.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;var b=p.getBoundingClientRect();tam=b.width+'x'+b.height;});
function solta(){if(tam===null)return;if(p.classList.contains('min')){tam=null;return;}var b=p.getBoundingClientRect();if(tam!==b.width+'x'+b.height)guarda();tam=null;}
addEventListener('pointerup',solta,true);addEventListener('mouseup',solta,true);
function janela(){if(host.style.left){var b=p.getBoundingClientRect();poe(b.left,b.top);}}
addEventListener('resize',janela);
function fechar(){vivo=false;removeEventListener('pointerup',solta,true);removeEventListener('mouseup',solta,true);removeEventListener('resize',janela);host.remove();}
host.addEventListener('yd-close',fechar);

function chave(){return location.pathname+'|'+D.title;}
function enviado(t,v){var k='yd-'+t+':'+chave();try{if(v===0)sessionStorage.removeItem(k);if(v)sessionStorage.setItem(k,'1');return sessionStorage.getItem(k)==='1';}catch(e){return false;}}
function nome(t){var n=new Date(),z=function(x){return String(x).padStart(2,'0');};
  return TIPOS[t].nome+'_'+(protocolo()?protocolo()+'_':'')+n.getFullYear()+'-'+z(n.getMonth()+1)+'-'+z(n.getDate())+'_'+z(n.getHours())+'-'+z(n.getMinutes())+'-'+z(n.getSeconds())+'.png';}
async function modo(sel){var e=q(sel);if(e)return e;var b=q('#toggle_upload');if(b)b.click();return until(function(){return q(sel);},3000);}

async function envia(tipo,forca,man){
  if(rodando)return;
  var T=Object.create(TIPOS[tipo]),volta=foto(),naoVale='A pílula não mostra mais rompimento individual. Nada foi enviado.',duvida=false,abriu=false,res='';
  rodando=true;cancel=soPilula=false;ultimo=tipo;ultMan=!!man;
  if(man==='livre'&&tipo==='rota'){
    T.vale=function(){return true;};
    T.pronto=function(){var p=pilula();return !!p&&!!protocolo()&&(p.cor!=='vermelho'||!!p.aviso||soPilula);};
    T.espera=function(){var p=pilula();return p&&protocolo()?TIPOS.rota.espera():'Esperando a pílula e o protocolo carregarem...';};
    T.falta=function(){return pilula()?TIPOS.rota.falta():'A pílula não carregou.';};
  }else if(man&&tipo==='rota'){naoVale='A pílula não está vermelha. Nada foi enviado.';T.vale=function(){var p=pilula();return !!p&&p.cor==='vermelho';};}
  if(aba==='R')sec.R.insertBefore(th,tb);else{(aba==='A'?resA:resC).append(th);f.scrollTop=aba==='C'?0:f.scrollTop;}bR.hidden=true;trava(true);bX.hidden=false;th.replaceChildren();
  var k=chave(),p0=protocolo();
  function segue(){if(!vivo||cancel)throw new Error('Envio cancelado.');if(chave()!==k||(protocolo()&&protocolo()!==p0))throw new Error('O chamado aberto mudou. Nada foi enviado.');}
  try{
    if(!forca&&enviado(tipo))throw new Error('O print '+T.rotulo+' deste chamado já foi enviado. Para repetir, clique em Refazer e enviar.');
    if(tipo==='rota'&&pilula()&&pilula().cor==='vermelho'&&T.vale()&&!pilula().aviso)abriu=await abreAviso(segue,T.vale);
    if(!T.pronto()){say(T.espera());bP.hidden=tipo!=='rota';}
    var pronto=await until(function(){return !vivo||cancel||chave()!==k||!T.vale()||T.pronto();},45000);
    bP.hidden=true;segue();
    if(!T.vale())throw new Error(naoVale);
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
    for(var n=man==='livre'?0:3;n>0;n--){say('Enviando o print '+T.rotulo+' em '+n+'...');await wait(1000);segue();}
    if(!T.vale())throw new Error(naoVale);
    if(!up.isConnected||up.disabled)throw new Error('O botão de envio do Yoda não está mais disponível.');
    var ev=function(){return qa('app-new-events-card nz-comment').length;},antes=ev();
    bX.hidden=true;up.click();enviado(tipo,true);
    say('Envio acionado. Aguardando o Yoda...');
    if(await until(function(){return ev()>antes;},15000)){res='ok';say('Apareceu um novo evento no chamado. Confira o print nele.');}
    else res='duvida',duvida=true,say('Envio acionado, mas nenhum evento novo apareceu. Confira no chamado antes de repetir.',1);
  }catch(e){say(e.message,1);}
  /* envio sem confirmacao: nao mexe no anexo, pode ainda estar subindo */
  finally{
    bF.hidden=bG.hidden=true;
    /* aviso aberto pelo painel: fecha como estava */
    if(abriu&&chave()===k){var pa=pilula(),be=pa&&pa.aviso&&botCan(pa.aviso,/^entendido$/i);if(be&&be.length===1)be[0].click();}
    try{await volta(duvida);}catch(e){}rodando=false;bX.hidden=bP.hidden=true;bR.hidden=false;trava(false);}
  return res;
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
    await fechaDis();await fechaSin();await fechaSp();await fechaGer();await fechaCan();
    if(chave()!==k)return;
    var a=sel(),b=n&&abas().filter(function(x){return tx(x)===n;})[0];
    if(b&&a!==b){var c=q('.fiber-card__body'),h=c?c.innerHTML:'';b.click();await until(function(){var d=q('.fiber-card__body');return d&&d.innerHTML!==h;},3000);}
    if(!anexo&&!mantemAnexo&&chave()===k&&q('input#upload')){var u=q('#toggle_upload');if(u)u.click();}
    rol.forEach(function(x){if(x[0].isConnected)x[0].scrollTop=x[1];});
  };
}
function leHk(k){return firme(function(){var x=testes();return x.length?[x.map(function(y){return y.tudo+y.st;}),x,x.some(function(y){return y.st==='carregando';})||!!q('brisanet-config-report .ant-spin-spinning,brisanet-config-report .anticon-loading')]:null;},2000,45000,k);}
/* ---- uma etapa so, sem a analise ---- */
async function etapa(m,fn){
  if(rodando)return;
  var volta=foto(),k=chave();
  leva(resC);rodando=so=true;trava(true);bR.hidden=inf.hidden=true;lst.replaceChildren();sugere([]);th.replaceChildren();
  try{say(m);await fn(k);say('Etapa concluída.');}
  catch(e){if(e)say(e.message,1);}
  finally{try{await volta();}catch(e){}rodando=so=false;trava(false);}
}
async function eHakuna(k){
  var ts=await leHk(k);
  if(!ts)throw new Error(testes().length?'Os testes do hakuna não terminaram de carregar. Tente de novo.':'Os testes do hakuna não apareceram neste chamado.');
  var d=diagnostico(ts),de=d.estado?'Estado da ONU: '+d.estado+'.':'';
  d.itens.concat(d.semSinalItens).forEach(item);
  if(d.passo==='splitter')item({st:'erro',t:'ONU sem sinal, com LOS',d:de});
  if(d.passo==='consultar')item({st:'atencao',t:'O hakuna não mostrou o sinal',d:de});
  sugere((d.olt?['olt']:[]).concat(d.passo==='energia'?['energia']:d.passo==='splitter'?['los']:d.passo==='conferir'?['semsinal']:d.irregular?['irregular']:[]));
}
async function eSinal(k){
  var c=await consultaSinal(k);
  item(c.tem?{st:'ok',t:'ONU com sinal',d:rx(c)}:c.sem?{st:'erro',t:'ONU sem sinal'}:{st:'atencao',t:'Sinal da ONU não verificado',d:c.erro});
  if(c.sem)sugere(['semsinal']);
}
async function eSplitter(k){
  var o=await splitter(k),N=o.out.length;
  if(o.erro)item({st:'atencao',t:'Splitter não analisado',d:o.erro});
  else{
    item(o.tem?{st:'ok',t:'Cliente com sinal no splitter',d:rx(o.eu)}:{st:'erro',t:'Cliente sem sinal no splitter'});
    item({st:N&&o.oc<N?'atencao':'ok',t:N?o.oc+' de '+N+(N===1?' outro cliente':' outros clientes')+' da caixa com sinal':'Único cliente na caixa'});
  }
  if(o.sin&&(o.sin.tem||o.sin.sem))item(o.sin.tem?{st:'ok',t:'Consultar sinal: ONU com sinal',d:rx(o.sin)}:{st:'erro',t:'Consultar sinal: ONU sem sinal'});
}
async function eGer(k){
  var g=await gerencia(k),passo=g.passo;
  /* o sinal nao foi checado aqui */
  g.itens.filter(function(x){return x.t!=='Sinal e gerência normais';}).forEach(item);
  if(passo==='gerencia'){var d=await dispositivos(k,g.mac);d.itens.forEach(item);opcoes(d.passo,g.mac,k,[]);}
}
async function eDis(k){
  var mac='';
  try{await botao('Verificar gerência',k,'roteador');}catch(e){if(!vivo)throw null;if(chave()!==k)throw e;}
  mac=macRot();
  var d=await dispositivos(k,mac);d.itens.forEach(item);
  /* a gerencia nao foi checada: so orienta, nao oferece reinicio */
  if(d.passo!=='ger_ok')opcoes(d.passo,mac,k,[],false,true);
}
function prepara(fn){if(rodando)return;leva(resC);lst.replaceChildren();inf.hidden=true;caixa.apply(null,fn(chave()));say('Confira as etapas antes de iniciar.');}
async function analisa(){
  if(rodando)return;
  var volta=foto();leva(resA);
  rodando=true;trava(true);bR.hidden=inf.hidden=true;lst.replaceChildren();sugere([]);eb.replaceChildren();th.replaceChildren();
  var k=chave(),print=false,dg=null;
  try{
    say('1/3 Checando a pílula da rota...');
    var pl=await firme(function(){var x=pilula();return x&&[[x.t,x.cor],x,x.cor==='outro'&&/^(test|carreg|consult|verific|aguard|analis)/i.test(x.t)];},1000,20000,k)||pilula();
    if(!pl)throw new Error('A pílula da rota não carregou. Atualize o chamado e tente de novo.');
    mostra(pl);var t=tipoPilula(pl);
    if(t==='individual'){print=true;sugere(['individual']);}
    else if(t==='fibra'){item({st:'erro',t:'Rompimento na fibra',d:'Rota inoperante. Não precisa de print e o chamado não deve ir para o suporte externo.'});say('Análise concluída.');sugere(['fibra']);}
    else if(t==='vermelha'){item({st:'erro',t:'Pílula vermelha não reconhecida: '+pl.t,d:'Não é rompimento individual nem na fibra. Nenhum print foi enviado; confira no Yoda.'});say('Análise concluída.');sugere(['vermelha']);}
    else{
      /* nem verde nem vermelha (ex.: "Erro da rota"): fica registrado e a analise segue */
      if(t==='outro')item({st:'atencao',t:'Erro na pílula: '+pl.t,d:'A situação da rota não foi confirmada. A análise seguiu sem ela.'});
      say('2/3 Lendo o hakuna...');
      var ts=await leHk(k);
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
        if(passo==='gerencia'){
          say('3/3 Procurando o roteador nos dispositivos conectados...');
          var dv=await dispositivos(k,mac);dv.itens.forEach(item);passo=dv.passo;
        }
      }
      say('Análise concluída.');
      opcoes(passo,mac,k,dg.olt?['olt']:[],dg.irregular);
    }
  }catch(e){if(e)say(e.message,1);}
  finally{try{await volta();}catch(e){}rodando=false;trava(false);}
  if(print&&vivo)envia('rota');
}
/* ---- textos de registro ---- */
/* base: igual para todos, vem de base.bin (criptografada; a chave esta so no favorito) e fica guardada neste navegador. meus: cadastrados a mao. Tudo so neste navegador.
   item: {e:etiqueta, x:externo (true/false), m:mensagem} */
var ultSit=[],ultK='';
var LB='yoassist-base',LM='yoassist-meus';
/* situacao -> etiquetas (sem acento, minusculo) */
var TIT={individual:/^fibra rompida/,fibra:/^rota inoperante/,rota:/^rota inoperante/,olt:/^olt em manutencao/,energia:/^(pon apagada|falha de energia|falta de energia)/,los:/^suspeita de los/,
  irregular:/sinal irregular/,gerencia:/^sem gerencia/,cabo:/^sem gerencia/,normal:/^(lentidao|quedas|sem acesso com sinal)/,semsinal:/^(pon piscando|suspeita de los)/,roteador:/^(sem gerencia|instabilidade geral)/};
var PES=/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|\(?\b\d{2}\)?\s?9?\d{4}-\d{4}\b|\S+@\S+\.\S+/;
function nor(t){return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function bom(L){return Array.isArray(L)?L.filter(function(x){return x&&typeof x.e==='string'&&typeof x.m==='string';}):[];}
function base(){try{return bom((JSON.parse(localStorage.getItem(LB))||{}).itens);}catch(e){return [];}}
function meus(){try{return bom(JSON.parse(localStorage.getItem(LM)));}catch(e){return [];}}
/* texto proprio com a mesma etiqueta vale no lugar do da base; o = nome original, quando a etiqueta foi renomeada */
function itens(){var m=meus();return m.map(function(x){return {e:x.e,x:!!x.x,m:x.m,o:typeof x.o==='string'?x.o:'',meu:true};}).concat(base().filter(function(b){return !m.some(function(x){return nor(x.e)===nor(b.e)||(x.o&&nor(x.o)===nor(b.e));});}));}
function gravaMeus(L){try{localStorage.setItem(LM,JSON.stringify(L));return true;}catch(e){say('O navegador não deixou salvar.',1);return false;}}
/* aprendido: {situacao:{mais:[etiquetas],menos:[etiquetas]}}. 'geral': sem analise */
var LG='yoassist-sugestoes',desf=null;
function mapaG(){try{return JSON.parse(localStorage.getItem(LG))||{};}catch(e){return {};}}
function gravaG(m){try{localStorage.setItem(LG,JSON.stringify(m));}catch(e){}}
function sitsAt(){return ultSit.length?ultSit:['geral'];}
function sugestoes(sits){
  /* fibra e FWA (5G) tem etiquetas parecidas: a analise e de fibra, entao FWA so entra se a pessoa adicionar */
  var I=itens(),m=mapaG(),o=[];
  sits.forEach(function(s){
    var g=m[s]||{},me=g.menos||[],ma=g.mais||[];
    function poe1(b){if(o.indexOf(b)<0)o.push(b);}
    I.forEach(function(b){var n=nor(b.o||b.e);if(TIT[s]&&!/\bfwa\b/.test(n)&&TIT[s].test(n)&&me.indexOf(nor(b.e))<0)poe1(b);});
    ma.forEach(function(n){var b=I.filter(function(x){return nor(x.e)===n;})[0];if(b)poe1(b);});});
  return o;
}
/* v: sugerir ou nao. Tirar vale para todas as situacoes atuais; por vale para a principal */
function aprendeG(b,v){
  var m=mapaG(),S=sitsAt(),n=nor(b.e),pr=S.filter(function(x){return x!=='olt'&&x!=='irregular';})[0]||S[0];
  S.forEach(function(s){
    var g=m[s]||{},ma=(g.mais||[]).filter(function(x){return x!==n;}),me=(g.menos||[]).filter(function(x){return x!==n;});
    if(v&&s===pr&&!(TIT[s]&&TIT[s].test(n)&&!/\bfwa\b/.test(n)))ma.push(n);
    if(!v&&s!=='geral')me.push(n);
    m[s]={mais:ma,menos:me};});
  gravaG(m);desf=v?null:{b:b,s:S.join()};
  if(v)limpaL.forEach(function(x){x();});
  say(v?b.e+' vai ser sugerido nesta situação.':b.e+' não vai mais ser sugerido nesta situação.');
  pintaSug();pintaTxt();
}
/* um clique faz o atendimento inteiro: externo ou resolvido internamente */
function botTexto(b){
  var y=btn(b.e,function(){if(rodando){say('Espere a etapa atual terminar.',1);return;}abre('R');atende(b,1);});
  y.title='Externo: '+(b.x?'Sim':'Não')+'\n\n'+b.m;if(b.x&&!/externo/i.test(b.e))y.append(el('span','ex','Externo'));return y;
}
function ficha(b,v){
  var c=el('span','cp'),z=btn(v?'+':'×',function(){aprendeG(b,v);},v?'z mais':'z');
  z.setAttribute('aria-label',v?'Sugerir '+b.e:'Remover '+b.e+' da sugestão');z.title=v?'Sugerir sempre nesta situação':'Não sugerir mais nesta situação';
  c.append(botTexto(b),z);return c;
}
/* resultado da analise: mesma lista na Analise e em Atender */
function sugere(sits){
  ultSit=sits||[];ultK=chave();desf=null;sg.replaceChildren();pintaSug();
  if(subR==='textos')pintaTxt();
}
var pintaTxt=function(){},pintaSgA=null,limpaL=[];
function pintaSug(){
  if(!ultSit.length){sg.replaceChildren();return;}
  if(!sg.firstChild)pintaSgA=lista1(sg,false);else pintaSgA();
}
function textos(){tb.replaceChildren();pintaTxt=lista1(tb,true);}
/* sugeridos com X, botao + e lupa. Devolve a funcao que redesenha sem perder o que foi digitado */
function lupa(){
  var N='http://www.w3.org/2000/svg',v=D.createElementNS(N,'svg'),d=D.createElementNS(N,'path');
  v.setAttribute('viewBox','0 0 16 16');v.setAttribute('aria-hidden','true');d.setAttribute('d','M7 2a5 5 0 1 0 0 10A5 5 0 0 0 7 2m3.6 8.6L14 14');v.append(d);
  return v;
}
function lista1(onde,todas){
  var c=el('div','q'),t=el('b'),w=el('div','r'),vz=el('div'),g=el('div','res'),bu=el('div','bu'),i=el('input'),mais=false;onde.append(c);
  var bm=btn('+',function(){mais=!mais;if(!mais)i.value='';mostra1();i.focus();c.scrollIntoView({block:'start'});},'mm');bm.setAttribute('aria-label','Adicionar sugestão');bm.title='Adicionar sugestão';
  function mostra1(){
    var S=sugestoes(sitsAt()),p=nor(i.value).split(' ').filter(Boolean),x=itens();
    t.textContent=ultSit.length?'Registro sugerido':'Sugestões';
    vz.textContent=S.length?'':ultSit.length?'Nenhum texto para esta situação.':'Use o + para deixar aqui os textos que você mais usa.';
    w.replaceChildren();S.forEach(function(b){w.append(ficha(b,false));});w.append(bm);bm.setAttribute('aria-pressed',mais);
    if(desf&&desf.s===sitsAt().join())w.append(btn('Desfazer',function(){aprendeG(desf.b,true);}));
    g.replaceChildren();w.hidden=vz.hidden=p.length>0;
    if(p.length){
      var bate=function(a){a=nor(a);return p.every(function(y){return a.indexOf(y)>=0;});},k=x.filter(function(b){return bate(b.e);}),z=el('div','r');
      k=k.concat(x.filter(function(b){return k.indexOf(b)<0&&bate(b.e+' '+b.m);}));
      g.append(el('div','',k.length?'Resultados ('+k.length+'). Clique no nome para atender ou no + para sugerir sempre.':'Nada encontrado.'));
      k.forEach(function(b){z.append(S.indexOf(b)>=0||S.some(function(y){return y.e===b.e;})?botTexto(b):ficha(b,true));});g.append(z);
    }else if(mais)g.append(el('div','','Pesquise a etiqueta e clique no + dela.'));
  }
  i.type='search';i.placeholder='Pesquisar etiqueta ou mensagem';i.setAttribute('aria-label','Pesquisar etiqueta ou mensagem');i.oninput=mostra1;
  bu.append(lupa(),i);
  if(!base().length||erroBase)c.append(el('div','av',erroBase||(CS&&CS.dataset.k?'Carregando a base de textos...':'Este favorito não traz a base de textos. Use o favorito atualizado.')));
  c.append(t,bu,g,vz,w);
  if(todas){
    var o=el('details'),L=itens();o.append(el('summary','','Todas as etiquetas ('+L.length+')'));
    [['Externo',true],['Resolvido interno',false]].forEach(function(y){
      var k=L.filter(function(b){return !!b.x===y[1];}).sort(function(m,n){return m.e.localeCompare(n.e,'pt-BR');}),ol=el('div','r');if(!k.length)return;
      k.forEach(function(b){ol.append(botTexto(b));});o.append(el('div','t',y[0]+' ('+k.length+')'),ol);});
    c.append(o);
  }
  limpaL=limpaL.slice(-3).concat([function(){i.value='';mais=false;}]);mostra1();return mostra1;
}
/* ---- etiquetas do chamado: + > Adicionar etiquetas ---- */
/* pesquisa pelo nome salvo no texto. mapa: etiqueta do texto -> {t: nome no Yoda} escolhido pela pessoa, ou 0 para nao usar */
var LP='yoassist-etiquetas-mapa',colTag='';
function mapa(){try{return JSON.parse(localStorage.getItem(LP))||{};}catch(e){return {};}}
function gravaMapa(e,v){var m=mapa();if(v===null)delete m[nor(e)];else m[nor(e)]=v;try{localStorage.setItem(LP,JSON.stringify(m));}catch(x){}}
function noChamado(){return qa('app-header-with-tags .tag:not(.new) nz-tag').map(tx);}
function janelaTag(){var w=qa('app-add-tags-wizard').filter(visivel)[0];return w&&w.closest('.ant-modal');}
function selTag(id){var j=janelaTag();return j&&q('nz-select#'+id,j);}
function opsAbertas(){var d=qa('.ant-select-dropdown').filter(visivel).pop();return d?qa('.ant-select-dropdown-menu-item',d).filter(function(x){return !/disabled/.test(x.className)&&tx(x);}):[];}
async function abreTag(vv){
  if(janelaTag())await fechaTag();
  var b=q('app-header-with-tags .tag.new nz-tag');
  if(!b||!visivel(b))throw new Error('Não achei o botão + de etiquetas neste chamado.');
  toca(b);
  if(!await until(function(){return selTag('tag_category_kind_id')&&selTag('tags');},8000))throw new Error('A janela Adicionar etiquetas não abriu.');
  await wait(300);vv();
}
async function fechaSel(){
  if(!qa('.ant-select-dropdown').some(visivel))return;
  var b=qa('.cdk-overlay-backdrop').filter(visivel).pop(),o=qa('nz-select.ant-select-open')[0];
  if(b)toca(b);else if(o)toca(q('.ant-select-selection',o)||o);
  if(!await until(function(){return !qa('.ant-select-dropdown').some(visivel);},1200)&&o){toca(q('.ant-select-selection',o)||o);await until(function(){return !qa('.ant-select-dropdown').some(visivel);},1200);}
}
async function fechaTag(){
  await fechaSel();var j=janelaTag();if(!j)return;
  var b=botCan(j,/^cancelar$/i)[0]||q('.ant-modal-close',j);if(b)b.click();
  await until(function(){return !janelaTag();},3000);
}
/* abre uma lista e espera parar de crescer; difere: lista anterior, para nao ler opcoes velhas */
async function abreSel(pega){
  function aberto(){var s=pega();return qa('.ant-select-dropdown').some(visivel)||!!(s&&/ant-select-open/.test(s.className));}
  function rato(e){['pointerdown','mousedown','pointerup','mouseup','click'].forEach(function(t){e.dispatchEvent(new (/^p/.test(t)?PointerEvent:MouseEvent)(t,{bubbles:true,cancelable:true,view:window,button:0}));});}
  var como=[
    function(s){toca(q('.ant-select-selection',s)||s);},
    function(s){var a=q('.ant-select-arrow',s);if(a)toca(q('svg,i',a)||a);},
    function(s){rato(q('.ant-select-arrow',s)||q('.ant-select-selection',s)||s);},
    function(s){var f=q('.ant-select-selection',s)||s;f.focus&&f.focus();f.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',code:'ArrowDown',keyCode:40,which:40,bubbles:true,cancelable:true}));},
    function(s){toca(s);}];
  await until(function(){var s=pega();return !s||!/ant-select-disabled/.test(s.className);},8000);
  for(var i=0;i<como.length;i++){
    var s=pega();if(!s)return false;
    como[i](s);if(await until(aberto,1200))return true;
  }
  return false;
}
async function listaSel(id,vv,difere){
  await fechaSel();
  var fn=typeof id==='function',s=fn?id():selTag(id);if(!s)throw new Error(fn?'A janela do Yoda fechou.':'A janela Adicionar etiquetas fechou.');
  await abreSel(function(){return fn?id():selTag(id);});vv();
  var ant='',desde=Date.now(),t0=Date.now(),n=0;
  await until(function(){
    var o=opsAbertas(),a=o.map(tx).join('|');
    if(a!==ant){ant=a;desde=Date.now();}
    if(!a)return Date.now()-t0>6000;
    if(difere&&a===difere&&Date.now()-t0<3000)return false;
    return Date.now()-desde>=600;},10000);
  /* lista que carrega mais ao rolar */
  for(;n<40;n++){
    var o=opsAbertas();if(!o.length)break;
    var u=o[0].closest('ul')||o[0].parentElement,q0=o.length;if(u.scrollHeight<=u.clientHeight+2)break;
    u.scrollTop=u.scrollHeight;u.dispatchEvent(new Event('scroll',{bubbles:true}));
    if(!await until(function(){return opsAbertas().length>q0;},700))break;
  }
  vv();return opsAbertas();
}
async function escolheTag(id,nome,vv,difere){
  var o=(await listaSel(id,vv,difere)).filter(function(x){return tx(x)===nome;})[0];
  if(!o)return false;
  toca(o);
  var re=id==='tags'?'.ant-select-selection__choice':'.ant-select-selection-selected-value';
  var ok=await until(function(){var s=selTag(id);return s&&qa(re,s).some(function(x){return tx(q('.ant-select-selection__choice__content',x)||x)===nome;});},3000);
  await fechaSel();vv();return !!ok;
}
/* digita na pesquisa do campo Etiquetas e espera a lista responder */
async function buscaTag(t,vv,pega){
  pega=pega||function(){return selTag('tags');};
  function aberta(){return qa('.ant-select-dropdown').some(visivel);}
  var s=pega();if(!s)throw new Error('A janela do Yoda fechou.');
  if(!/ant-select-open/.test(s.className)||!aberta()){await fechaSel();await abreSel(pega);await until(aberta,1500);s=pega()||s;}
  var i=q('input.ant-select-search__field',s);if(!i)throw new Error('Não achei a pesquisa nessa lista do Yoda.');
  function le(){return opsAbertas().map(tx);}
  var ini=le().join('|'),ant=null,desde=0,t0=Date.now();
  i.focus();Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,t);i.dispatchEvent(new Event('input',{bubbles:true}));
  await until(function(){
    var o=le(),a=o.join('|'),d=Date.now()-t0;
    if(a!==ant){ant=a;desde=Date.now();}
    if(d>=400&&o.some(function(x){return nor(x)===nor(t);}))return true;
    return Date.now()-desde>=700&&d>=(!a?3500:a===ini?2000:0);},9000);
  await wait(150);vv();return le();
}
async function marcaTag(n,vv){
  var o=opsAbertas().filter(function(x){return tx(x)===n;})[0];
  if(!o){await buscaTag(n,vv);o=opsAbertas().filter(function(x){return tx(x)===n;})[0];}
  function ch(){var s=selTag('tags');return s?qa('.ant-select-selection__choice',s).map(function(x){return tx(q('.ant-select-selection__choice__content',x)||x);}):[];}
  if(!o)return false;
  if(ch().indexOf(n)<0)toca(o);
  var ok=await until(function(){return ch().indexOf(n)>=0;},3000);
  await fechaSel();vv();
  if(ch().length>1)throw new Error('O Yoda marcou mais de uma etiqueta.');
  return !!ok;
}
function botConcluir(){return until(function(){var x=botCan(janelaTag(),/^concluir$/i);return x.length===1&&!x[0].disabled?x[0]:null;},4000);}
/* nome igual (sem acento, plural e genero). N junta tudo que apareceu, para sugerir quando nao ha igual */
function certa(t,N){if(N.indexOf(t)>=0)return t;var a=acha(t,N);return a?a.t:'';}
function junta(N,L){L.forEach(function(x){if(N.indexOf(x)<0)N.push(x);});}
async function procuraTag(t,N,vv){
  say('Pesquisando a etiqueta '+t+'...');
  junta(N,await buscaTag(t,vv));if(certa(t,N))return certa(t,N);
  var w=t.split(/[^\p{L}\d]+/u).filter(function(x){return x.length>2&&!/^(extern|resolvid|inativ|recorrent|ficou|testand|problem|client|rede|para|com|das|dos)/i.test(x);}).slice(0,3);
  for(var i=0;i<w.length;i++){junta(N,await buscaTag(w[i],vv));if(certa(t,N))return certa(t,N);}
  junta(N,(await listaSel('tags',vv)).map(tx));
  return certa(t,N);
}
/* reserva: so quando o Yoda nao mostra etiquetas, ou nao libera Concluir, sem categoria */
async function porCategoria(t,N,vv){
  say('O Yoda pediu a categoria. Procurando '+t+' em cada uma...');
  var cs=(await listaSel('tag_category_kind_id',vv)).map(tx);
  for(var i=0;i<cs.length;i++){
    if(!await escolheTag('tag_category_kind_id',cs[i],vv))continue;
    var L=await buscaTag(t,vv),n=certa(t,L);
    if(!n){L=(await listaSel('tags',vv)).map(tx);n=certa(t,L);}
    junta(N,L);
    if(n&&await marcaTag(n,vv)){var b=await botConcluir();if(b)return {n:n,b:b};}
  }
  return null;
}
/* compara nomes sem acento, plural e genero: "Lentidão - Resolvida" = "LENTIDAO RESOLVIDO" */
function raizes(t){return nor(t).split(' ').filter(function(w){return w&&!/^(de|da|do|das|dos|na|no|em|a|o|e|com|para|por)$/.test(w);}).map(function(w){return w.length>4?w.replace(/s$/,'').replace(/[ao]$/,''):w;});}
function parecidas(e,N){
  var a=raizes(e),o=[];
  N.forEach(function(t){
    var b=raizes(t),cm=a.filter(function(w){return b.indexOf(w)>=0;}),n=cm.some(function(w){return !/^(extern|resolvid|inativ|recorrent|ficou|testand|problem|client|rede)$/.test(w);})?cm.length:0,p=nor(t)===nor(e)?2:a.slice().sort().join(' ')===b.slice().sort().join(' ')?1.5:a.length+b.length?2*n/(a.length+b.length):0;
    if(p>0)o.push({t:t,p:p});});
  return o.sort(function(m,n){return n.p-m.p;});
}
/* certeza so com nome igual */
function acha(e,N){var p=parecidas(e,N),i=p.filter(function(x){return x.p===(p[0]||{}).p&&x.p>=1.5;});return i.length===1?i[0]:null;}
/* {r:'ok'|'ja', t:nome no Yoda} ou {r:'?', N:nomes que apareceram} */
async function poeTag(t,vv){
  function tem(n){return noChamado().some(function(x){return nor(x)===nor(n);});}
  if(tem(t))return {r:'ja',t:t};
  await abreTag(vv);
  var N=[],n=await procuraTag(t,N,vv),b=null;guardaVistos('e',N);
  if(n&&tem(n))return {r:'ja',t:n};
  if(n){
    if(!await marcaTag(n,vv))throw new Error('A etiqueta '+n+' apareceu na pesquisa, mas o Yoda não marcou.');
    b=await botConcluir();
  }else if(N.length){colTag=N.join(' | ');return {r:'?',N:N};}
  if(!b){
    var pc=await porCategoria(n||t,N,vv);
    if(!pc){if(!N.length)throw new Error('O Yoda não mostrou nenhuma etiqueta.');if(n)throw new Error('O botão Concluir não liberou.');colTag=N.join(' | ');return {r:'?',N:N};}
    n=pc.n;b=pc.b;
  }
  say('Adicionando a etiqueta '+n+'...');
  vv();var av=avisos();b.click();
  var er='',ok=await until(function(){
    var nv=avisos().filter(function(x){return av.indexOf(x)<0&&tx(x)&&avisoRuim(x);})[0];if(nv){er=tx(nv);return true;}
    return tem(n);},15000);
  vv();
  if(er)throw new Error('O Yoda retornou: '+er);
  if(!ok)throw new Error('O Yoda não mostrou a etiqueta no chamado. Confira antes de repetir.');
  return {r:'ok',t:n};
}
/* fluxo completo para um texto {e,...}. Nunca derruba o painel: erro vira aviso com "Tentar de novo" */
async function etiqueta(b,pre,nome){
  if(rodando){say('Espere a etapa atual terminar.',1);return;}
  var m=mapa()[nor(b.e)];pre=pre||'';
  if(!nome&&m===0){say(pre+'Este texto está marcado para não usar etiqueta.');trocaTag(b,'Sem etiqueta neste texto.');solta1();return;}
  eb.replaceChildren();
  var t=nome||(m&&m.t)||b.e,x=await rodaTag(t,pre);
  if(!x)return;
  if(x.erro){var c=el('div','q'),z=el('div','r');c.append(el('b','','Etiqueta do chamado'),el('div','',b.e));z.append(btn('Tentar de novo',function(){etiqueta(b,'',nome);}));c.append(z);eb.replaceChildren(c);return;}
  if(x.r==='?'){perguntaTag(b,x.N,pre,m&&!nome?m.t:'');return;}
  if(x.r==='ok'||nome)gravaMapa(b.e,{t:x.t});
  b.tg=x.t;trocaTag(b,'Etiqueta: '+x.t);solta1();
}
/* abre a janela, pesquisa, conclui e fecha. Nunca derruba o painel; null: painel fechado ou outro chamado */
async function rodaTag(t,pre){
  if(rodando){say('Espere a etapa atual terminar.',1);return null;}
  rodando=true;trava(true);
  var k=chave(),p0=protocolo(),x=null;
  function vv(){if(!vivo)throw null;if(chave()!==k||(protocolo()&&protocolo()!==p0))throw new Error('O chamado aberto mudou.');}
  try{
    x=await poeTag(t,vv);
    if(x.r!=='?')say(pre+(x.r==='ja'?'A etiqueta '+x.t+' já estava no chamado.':'Etiqueta '+x.t+' adicionada.'));
  }catch(e){if(e){say(pre+'Etiqueta não adicionada: '+e.message,1);x={erro:true};}}
  finally{try{await fechaTag();}catch(e){}rodando=false;trava(false);}
  return vivo&&chave()===k?x:null;
}
function trocaTag(b,t){
  var c=el('div','q'),z=el('div','r');z.append(btn('Trocar etiqueta deste texto',function(){perguntaTag(b,[],'');}));
  c.append(el('b','','Etiqueta do chamado'),el('div','',t),z);eb.replaceChildren(c);
}
/* campo para pesquisar outro nome no Yoda */
function campoTag(rot,usa,ini,bt){
  var g=el('div'),l=el('label','',rot),i=el('input'),z=el('div','r');i.value=ini||'';
  function vai(){var t=i.value.trim();if(t)usa(t);else say('Digite o nome.',1);}
  i.onkeydown=function(e){if(e.key==='Enter')vai();};
  l.append(i);z.append(btn(bt||'Adicionar etiqueta',vai,'m'));g.append(l,z);return g;
}
function botsTag(t,N,usa){var z=el('div','r');parecidas(t,N).filter(function(x){return x.p>=.4;}).slice(0,6).forEach(function(v){z.append(btn(v.t,function(){usa(v.t);}));});return z;}
/* por uma etiqueta sem inserir texto */
var dTag=el('div'),dExt=el('div');
/* ---- levar as alteracoes: vao dentro do favorito (dataset.c), sem arquivo e sem servidor ---- */
var LC='yoassist-alteracoes';
function guarda1(){return [['t',LM,'textos'],['e',LP,'etiquetas'],['p',LQ,'problemas'],['s',LT,'tipos de serviço'],['v',LS2,'serviços por chamado'],['i',LI,'prints'],['g',LG,'sugestões']];}
function leCfg(){var o={};guarda1().forEach(function(x){try{var v=JSON.parse(localStorage.getItem(x[1]));if(v&&Object.keys(v).length)o[x[0]]=v;}catch(e){}});return o;}
function resumo(o){return guarda1().filter(function(x){return o[x[0]];}).map(function(x){return x[2]+' ('+Object.keys(o[x[0]]).length+')';}).join(', ');}
function b64u(b){var t='';for(var i=0;i<b.length;i+=8192)t+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function passa(b,F){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new F('gzip'))).arrayBuffer());}
async function codigo(o){return 'YA1.'+b64u(await passa(new TextEncoder().encode(JSON.stringify(o)),CompressionStream));}
/* so aceita o formato conhecido; nada do codigo e executado */
async function abreCod(t){
  var m=String(t).match(/YA1\.([\w-]+)/);if(!m)throw new Error('Não achei alterações nesse texto. Cole o favorito inteiro.');
  var o;
  try{o=JSON.parse(new TextDecoder().decode(await passa(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),function(x){return x.charCodeAt(0);}),DecompressionStream)));}
  catch(e){throw new Error('O código está incompleto. Copie o favorito de novo.');}
  function txt(x){return typeof x==='string'&&x.length<200;}
  function lista(x){return Array.isArray(x)?x.filter(txt):[];}
  function mp(v,ok){var n={};if(v&&typeof v==='object'&&!Array.isArray(v))Object.keys(v).forEach(function(k){if(k!=='__proto__'&&txt(k)&&ok(v[k]))n[k]=v[k];});return n;}
  o=o&&typeof o==='object'?o:{};
  var g=mp(o.g,function(x){return x&&typeof x==='object';});Object.keys(g).forEach(function(k){g[k]={mais:lista(g[k].mais),menos:lista(g[k].menos)};});
  var c={t:bom(o.t).map(function(x){var y={e:x.e.slice(0,80),x:!!x.x,m:x.m};if(txt(x.o)&&x.o)y.o=x.o;return y;}),e:mp(o.e,function(x){return x===0||!!x&&txt(x.t);}),p:mp(o.p,txt),s:mp(o.s,txt),v:mp(o.v,txt),i:mp(o.i,function(x){return !!Object.getOwnPropertyDescriptor(PRT,x);}),g:g};
  Object.keys(c).forEach(function(k){if(!Object.keys(c[k]).length)delete c[k];});
  if(!Object.keys(c).length)throw new Error('Esse favorito não tem alterações.');
  return {c:c,id:m[1].slice(-24)+m[1].length};
}
/* junta: o que chega vale no que for igual, o resto fica */
function junta1(c){
  var a=leCfg();
  var tt=c.t&&meus().filter(function(x){return !c.t.some(function(y){return nor(y.e)===nor(x.e);});}).concat(c.t);
  guarda1().forEach(function(x){if(c[x[0]])localStorage.setItem(x[1],JSON.stringify(x[0]==='t'?tt:Object.assign({},a[x[0]],c[x[0]])));});
}
function repinta(){sg.replaceChildren();pintaSug();if(subR)textos();}
/* favorito com alteracoes: aplica uma vez; o que a pessoa mudar depois continua valendo */
async function doFavorito(){
  var t=CS&&CS.dataset.c;if(!t)return;
  try{var x=await abreCod(t);if(localStorage.getItem(LC)===x.id)return;junta1(x.c);localStorage.setItem(LC,x.id);if(!vivo)return;repinta();if(!rodando)say('Alterações do favorito carregadas: '+resumo(x.c)+'.');}
  catch(e){if(vivo&&!rodando)say('Alterações do favorito não carregadas: '+e.message,1);}
}
async function meuFavorito(){
  if(!CS||!CS.dataset.k||!CS.integrity)throw new Error('Abra o painel pelo favorito para copiar.');
  var c=await codigo(leCfg());
  return {id:c.slice(4).slice(-24)+c.slice(4).length,u:"javascript:(d=>{let s=d.createElement('script');s.src='"+CS.src+"';s.integrity='"+CS.integrity+"';s.crossOrigin='';s.dataset.k='"+CS.dataset.k+"';s.dataset.c='"+c+"';s.onerror=()=>alert('YoAssist não carregou');d.head.append(s)})(document)"};
}
function levaCfg(){
  var c=el('div','q'),o=leCfg(),tem=Object.keys(o).length,z=el('div','r'),i=el('textarea'),l=el('label','','Receber alterações: cole aqui o favorito'),z2=el('div','r'),ds=null;
  c.append(el('div','',tem?'Suas alterações: '+resumo(o)+'.':'Você ainda não fez alterações.'));
  if(tem){
    z.append(btn('Copiar favorito com minhas alterações',async function(){
      try{var f1=await meuFavorito();await navigator.clipboard.writeText(f1.u);localStorage.setItem(LC,f1.id);say('Favorito copiado. No outro computador, crie um favorito e cole no campo URL.');}
      catch(e){say(/favorito para copiar/.test(e.message)?e.message:'O navegador bloqueou a cópia. Clique de novo.',1);}},'m'));
    c.append(z,el('div','av','Passe só para quem é da equipe: ele tem a chave dos textos e os seus textos.'));
  }
  i.rows=3;i.placeholder='javascript:...';l.append(i);
  z2.append(btn('Carregar',async function(){
    try{
      var x=await abreCod(i.value),an={};guarda1().forEach(function(y){an[y[1]]=localStorage.getItem(y[1]);});
      junta1(x.c);localStorage.setItem(LC,x.id);repinta();ajustes('leva');say('Alterações carregadas: '+resumo(x.c)+'.');
      desfaz=function(){Object.keys(an).forEach(function(k){if(an[k]===null)localStorage.removeItem(k);else localStorage.setItem(k,an[k]);});desfaz=null;repinta();ajustes('leva');say('Carregamento desfeito.');};ajustes('leva');
    }catch(e){say(e.message,1);}}));
  if(desfaz)z2.append(btn('Desfazer',function(){desfaz();}));
  c.append(l,z2);return c;
}
var desfaz=null;
/* ---- editor dos chamados: grava nos mesmos lugares em que o painel aprende ---- */
function servicoDe(e,p){var t=p&&mapaT()[nor(p)];return mapaS()[nor(e)]||(t&&t!=='?'?t:'');}
/* leva o que foi aprendido para o nome novo */
function renomeia(de,pa){
  var a=nor(de),b=nor(pa);if(a===b)return;
  [LP,LQ,LS2,LI].forEach(function(k){try{var m=JSON.parse(localStorage.getItem(k))||{};if(a in m){m[b]=m[a];delete m[a];localStorage.setItem(k,JSON.stringify(m));}}catch(e){}});
  var g=mapaG();Object.keys(g).forEach(function(k){['mais','menos'].forEach(function(y){g[k][y]=(g[k][y]||[]).map(function(x){return x===a?b:x;});});});gravaG(g);
}
var fechaEd=null;
function editor(){
  if(fechaEd)return;
  var fundo=el('div','ed'),cx=el('div','ec'),hd=el('div','eh'),gr=el('div','eg'),le=el('div','ee'),li=el('div','eL'),fo=el('div','eF'),bu=el('div','bu'),pq=el('input'),
    at=null,ini='',ler=null,ms=null;
  cx.setAttribute('role','dialog');cx.setAttribute('aria-modal','true');cx.setAttribute('aria-label','Editar chamados');
  function sai(){fundo.remove();fechaEd=null;repinta();if(aba==='C')ajustes();}
  function mudou(){return !!ler&&JSON.stringify(ler())!==ini;}
  function diz(t,e){if(ms){ms.className=e?'e':'';ms.textContent=t;}}
  /* alteracao sem salvar: pergunta antes de sair dela */
  function livra(f){
    if(!mudou()){f();return;}
    diz('Há mudanças não salvas neste chamado.',1);
    var a=btn('Descartar mudanças',function(){ler=null;f();}),b=btn('Continuar editando',function(){a.remove();b.remove();diz('');});
    qa('.dc',fo).forEach(function(x){x.remove();});a.className=b.className='dc';ms.after(a,b);a.focus();
  }
  fechaEd=function(){livra(sai);};
  function lista(){
    var p=nor(pq.value).split(' ').filter(Boolean),L=itens().filter(function(b){var n=nor(b.e+' '+b.m);return p.every(function(w){return n.indexOf(w)>=0;});})
      .sort(function(a,b){return a.e.localeCompare(b.e,'pt-BR');}),y=li.scrollTop;
    li.replaceChildren();L.forEach(function(b){
      var k=nor(b.e),x=btn(b.e,function(){livra(function(){form(b);});}),pr=printDe0(b);
      x.append(el('small','',(b.x?'Externo':'Interno')+(pr==='nenhum'?'':' · '+PRT[pr])+(b.x&&mapaP()[k]?' · '+mapaP()[k]:'')));
      x.setAttribute('aria-current',!!at&&nor(at.e)===k);li.append(x);});
    if(!L.length)li.append(el('div','','Nada encontrado.'));
    li.scrollTop=y;
  }
  function campo(t,e,dica){var l=el('label','',t);l.append(e);if(dica)l.append(el('small','',dica));return l;}
  function sugest(i,id,L){var d=el('datalist');d.id=id;L.forEach(function(t){d.append(new Option(t));});i.setAttribute('list',id);return d;}
  function unicos(L){return L.filter(function(x,i){return x&&x!=='?'&&L.indexOf(x)===i;}).sort(function(a,b){return a.localeCompare(b,'pt-BR');});}
  function marca1(tp,t,v,nm){var l=el('label','ck'),i=el('input');i.type=tp;if(nm)i.name=nm;i.checked=v;l.append(i,D.createTextNode(t));return [l,i];}
  /* b: chamado aberto; null: novo */
  function form(b){
    at=b;
    var k=b?nor(b.e):'',bs=el('div','eS'),bb1=el('div','eB'),e=el('input'),m=el('textarea'),et=el('input'),pb=el('input'),sv=el('input'),
      mt=b?mapa()[k]:undefined,p0=b?mapaP()[k]||'':'',orig=b&&base().filter(function(x){return nor(x.e)===nor(b.o||b.e);})[0],
      v=b?printDe0(b):'nenhum',s0=b?servicoDe(b.e,p0||problema(b.e,unicos(PROB.concat(vistos('p'))))):'';
    e.maxLength=80;e.value=b?b.e:'';m.value=b?b.m:'';et.value=mt&&mt.t||'';pb.value=p0;sv.value=s0;
    var ex=marca1('radio','Sim, abre O.S.',!!b&&!!b.x,'yd-ex'),no=marca1('radio','Não, resolvido interno',!!b&&!b.x,'yd-ex'),
      pp=marca1('checkbox','Pílula',v==='rota'||v==='ambos'),ph=marca1('checkbox','Hakuna',v==='hk'||v==='ambos'),se=marca1('checkbox','Não pôr etiqueta',mt===0),
      fx=el('fieldset'),fp=el('fieldset'),par=el('div','par');
    fx.append(el('legend','','Vai para externo?'),ex[0],no[0]);fp.append(el('legend','','Prints anexados'),pp[0],ph[0]);
    var P1=unicos(PROB.concat(vistos('p'),Object.keys(mapaP()).map(function(x){return mapaP()[x];})));
    function tela(){
      par.hidden=!ex[1].checked;et.disabled=se[1].checked;
      et.placeholder=e.value.trim()||'Mesmo nome da etiqueta';
      var au=problema(pb.value.trim()||e.value,P1)||pb.value.trim();
      pb.placeholder=au?'Automático: '+au:'O painel pergunta na abertura da O.S.';
      var t=tipoDe(pb.value.trim()||au);sv.placeholder=t?'Automático: '+t:'O painel pergunta na abertura da O.S.';
    }
    [e,pb].forEach(function(x){x.oninput=tela;});[ex[1],no[1],se[1]].forEach(function(x){x.onchange=tela;});
    par.append(campo('Tipo de problema',pb,'Vazio: o painel compara com a etiqueta ou pergunta, e aprende.'),campo('Tipo de serviço',sv,'Vazio: usa o que vem entre parênteses no problema.'));
    var le1=campo('Etiqueta no Yoda',et,'Preencha só se no Yoda ela tiver outro nome.');
    bs.append(campo('Nome da etiqueta',e),campo('Mensagem do chamado',m),fx,par,fp,le1,se[0],
      sugest(et,'yd-le',unicos(vistos('e').concat(Object.keys(mapa()).map(function(x){return (mapa()[x]||{}).t;})))),sugest(pb,'yd-lp',P1),sugest(sv,'yd-ls',unicos(['Reparo físico','Reparo rápido','Serviço adicional'].concat(vistos('s'),Object.keys(mapaT()).map(function(x){return mapaT()[x];})))));
    /* os textos aqui sao do YoAssist; o Yoda so muda no atendimento */
    ler=function(){return [e.value.trim(),m.value.trim(),ex[1].checked?1:no[1].checked?0:-1,pp[1].checked,ph[1].checked,se[1].checked,et.value.trim(),pb.value.trim(),sv.value.trim()];};
    ini=JSON.stringify(ler());
    ms=el('div');ms.setAttribute('role','status');
    function salva(){
      qa('.dc',fo).forEach(function(x){x.remove();});
      var n=e.value.trim(),t=m.value.trim(),x=ex[1].checked,L=meus(),pv=pb.value.trim(),sv1=sv.value.trim();
      if(!n){diz('Preencha o nome da etiqueta.',1);e.focus();return;}
      if(!t){diz('Preencha a mensagem do chamado.',1);m.focus();return;}
      if(!x&&!no[1].checked){diz('Marque se vai para externo.',1);ex[1].focus();return;}
      if(PES.test(n+' '+t)){diz('O texto parece ter CPF, telefone ou e-mail. Remova o dado do cliente.',1);return;}
      if(itens().some(function(y){return nor(y.e)===nor(n)&&nor(y.e)!==k;})){diz('Já existe um chamado com essa etiqueta.',1);e.focus();return;}
      L=L.filter(function(y){return nor(y.e)!==k;});
      /* igual ao original da base: nao precisa guardar copia */
      if(!orig||orig.e!==n||orig.m!==t||!!orig.x!==x){var g={e:n,x:x,m:t};if(orig&&nor(orig.e)!==nor(n))g.o=orig.e;L.push(g);}
      if(!gravaMeus(L)){diz('O navegador não deixou salvar.',1);return;}
      if(b)renomeia(b.e,n);
      if(se[1].checked)gravaMapa(n,0);else if(et.value.trim())gravaMapa(n,{t:et.value.trim()});else gravaMapa(n,null);
      gravaP(n,pv);
      /* so vira regra da etiqueta se for diferente do que ja viria sozinho */
      var pj=pv||problema(n,P1),jt=mapaT()[nor(pj)],vem=jt&&jt!=='?'?jt:tipoDe(pj);
      gravaS(n,x&&sv1&&nor(sv1)!==nor(vem||'')?sv1:'');
      if(x&&!sv1&&jt)gravaT(pj,'');
      var pi=pp[1].checked&&ph[1].checked?'ambos':pp[1].checked?'rota':ph[1].checked?'hk':'nenhum',nb=itens().filter(function(y){return nor(y.e)===nor(n);})[0];
      gravaI(n,pi===(x?printPadrao(nb.o||n):'nenhum')?null:pi);
      form(nb);lista();diz('Salvo.');q('button.m',fo).focus();
    }
    bb1.append(ms,btn(b?'Salvar':'Cadastrar',salva,'m'));
    if(b){
      /* da base: volta ao original. Proprio: apaga */
      var ap=btn(orig?'Voltar ao original':'Apagar',function(){
        if(!ap.dataset.ok){ap.dataset.ok='1';ap.textContent=orig?'Confirmar: voltar ao original':'Confirmar: apagar';return;}
        if(!gravaMeus(meus().filter(function(y){return nor(y.e)!==k;})))return;
        gravaMapa(b.e,null);gravaP(b.e,'');gravaS(b.e,'');gravaI(b.e,null);
        ler=null;var nb=orig&&itens().filter(function(y){return nor(y.e)===nor(orig.e);})[0];
        if(nb){if(b.o){var g=mapaG();Object.keys(g).forEach(function(q1){['mais','menos'].forEach(function(y){g[q1][y]=(g[q1][y]||[]).map(function(x){return x===k?nor(orig.e):x;});});});gravaG(g);}form(nb);}else form(null);
        lista();diz(orig?'Voltou ao original.':'Apagado.');q('button.m',fo).focus();
      });
      if(!orig||b.meu||mt!==undefined||p0||mapaS()[k]||mapaI()[k])bb1.append(ap);
    }
    fo.replaceChildren(bs,bb1);tela();
    qa('button',li).forEach(function(x){x.setAttribute('aria-current','false');});lista();
  }
  hd.append(el('span','','Editar chamados'),nomeia(btn('X',function(){fechaEd();}),'Fechar editor'));
  pq.type='search';pq.placeholder='Pesquisar';pq.setAttribute('aria-label','Pesquisar chamado');pq.oninput=lista;bu.append(lupa(),pq);
  le.append(btn('+ Novo chamado',function(){livra(function(){form(null);q('input',fo).focus();});},'m'),bu,li);
  gr.append(le,fo);cx.append(hd,gr);fundo.append(cx);
  ['keydown','keypress','keyup'].forEach(function(t){fundo.addEventListener(t,function(x){x.stopPropagation();if(t==='keydown'&&x.key==='Escape')fechaEd();});});
  sh.append(fundo);
  form(itens().sort(function(a,b){return a.e.localeCompare(b.e,'pt-BR');})[0]||null);pq.focus();
}
function ajustes(ab){
  dAj.replaceChildren();
  var ch=el('div','aj'),zh=el('div','r');zh.append(btn('Abrir editor',function(){editor();},'m'));
  ch.append(el('b','','Editar chamados'),el('div','','Mensagem, etiqueta, externo, prints, tipo de problema e tipo de serviço. Também cadastra novos.'),zh);dAj.append(ch);
  function sec1(t,e){var d=el('details','aj');d.append(el('summary','',t),e);dAj.append(d);return d;}
  var ap=el('div');formTag();formExt();aprendidas(ap);
  var dl=sec1('Levar para outro computador ou passar para alguém',levaCfg());dl.open=ab==='leva';
  /* conta de novo ao abrir: pode ter mudado aqui mesmo */
  dl.firstChild.addEventListener('click',function(){if(!dl.open)dl.lastChild.replaceWith(levaCfg());});
  sec1('Só adicionar etiqueta',dTag);sec1('Só encaminhar para externo',dExt);sec1('O que o painel aprendeu',ap);
  var dc=el('div','q'),zc=el('div','r');zc.append(bC);dc.append(el('div','','Copia a estrutura da tela para corrigir o YoAssist. Deixe aberta a janela com problema.'),zc);sec1('Coletar tela',dc);
}
function formTag(t,N){
  var c=el('div','q');dTag.replaceChildren(c);
  async function usa(n){var x=await rodaTag(n,'');if(x&&x.r==='?'){say('Não achei a etiqueta '+n+' no Yoda.',1);formTag(n,x.N);}}
  c.append(el('div','','Põe a etiqueta sem enviar registro.'));
  if(N){var z=botsTag(t,N,usa);c.append(el('div','',z.children.length?'Nomes parecidos no Yoda:':'Nenhum nome parecido no Yoda. Tente outro.'),z);}
  c.append(campoTag('Nome da etiqueta',usa,t));
}
function aprendidas(c){
  var m=mapa(),K=Object.keys(m),I=itens(),q1=el('div','q'),rs=btn('Voltar sugestões ao padrão',function(){
    if(rs.dataset.ok){gravaG({});rs.remove();pintaSug();say('Sugestões de volta ao padrão.');}else{rs.dataset.ok='1';rs.textContent='Confirmar: voltar ao padrão';}});
  c.append(q1);
  if(Object.keys(mapaG()).length){var zr=el('div','r');zr.append(rs);q1.append(zr);}
  if(!K.length){if(!q1.firstChild)q1.append(el('div','','Nada ainda. O painel aprende quando você escolhe uma etiqueta ou muda uma sugestão.'));return;}
  c=q1;
  var d=el('details'),su=el('summary');function conta(){su.textContent='Etiquetas aprendidas ('+Object.keys(mapa()).length+')';}
  conta();d.append(su);
  K.map(function(k){var i=I.filter(function(x){return nor(x.e)===k;})[0];return {k:k,e:i?i.e:k,t:m[k]?m[k].t:'sem etiqueta'};}).sort(function(a,b){return a.e.localeCompare(b.e,'pt-BR');}).forEach(function(x){
    var g=el('div','ci'),z=el('div','r');z.append(btn('Trocar',function(){z.replaceWith(campoTag('Nova etiqueta',function(n){gravaMapa(x.k,{t:n});ajustes();say('Certo. '+x.e+' agora usa a etiqueta '+n+'.');},m[x.k]?m[x.k].t:'','Salvar'));}),btn('Esquecer',function(){gravaMapa(x.k,null);g.remove();conta();say('Certo. O painel vai pesquisar '+x.e+' de novo.');}));
    g.append(el('b','',x.e),el('div','',x.t),z);d.append(g);});
  c.append(d);
}
/* sem nome igual no Yoda: a pessoa escolhe uma vez e o painel lembra */
function perguntaTag(b,N,pre,sab){
  var c=el('div','q'),w=el('div','r');
  function usa(n){if(N.indexOf(n)>=0)gravaMapa(b.e,{t:n});etiqueta(b,'',n);}
  if(sab)w.append(btn('Tentar de novo',function(){etiqueta(b);}));
  w.append(btn('Não usar etiqueta neste texto',function(){gravaMapa(b.e,0);trocaTag(b,'Sem etiqueta neste texto.');say('Certo, este texto fica sem etiqueta.');solta1();}),btn('Agora não',function(){eb.replaceChildren();solta1();}));
  c.append(el('b','','Qual etiqueta do Yoda usar para "'+b.e+'"?'),el('div','',sab?'A etiqueta aprendida, '+sab+', não apareceu no Yoda agora. Ela continua guardada até você escolher outra.':'O painel aprende: na próxima vez, este texto usa a etiqueta escolhida.'),botsTag(b.e,N,usa),campoTag('Pesquisar outro nome no Yoda',usa),w);eb.replaceChildren(c);c.scrollIntoView({block:'nearest'});
  say(pre+(N.length?'Não achei a etiqueta '+b.e+' no Yoda. ':'')+'Escolha a etiqueta.');
}
/* ---- atendimento externo: Enviar > Suporte Externo > Novo agendamento > tipo de problema. Para antes de Continuar ---- */
var LQ='yoassist-problemas',vigia=0,colProb='',ultProb='';
function mapaP(){try{return JSON.parse(localStorage.getItem(LQ))||{};}catch(e){return {};}}
function gravaP(e,n){var m=mapaP();if(n)m[nor(e)]=n;else delete m[nor(e)];try{localStorage.setItem(LQ,JSON.stringify(m));}catch(x){}}
/* janela pelo titulo; os eventos do chamado tambem tem "Novo Agendamento", entao so vale o que esta por cima da pagina */
function janelaDe(re){
  var o=null;
  qa('*').forEach(function(x){
    if(x.children.length||!re.test(tx(x))||!visivel(x))return;
    var w=x.closest('.ant-modal,.ant-drawer-content');
    if(!w)for(var e=x;e&&e!==D.body;e=e.parentElement)if(getComputedStyle(e).position==='fixed'){w=e;break;}
    if(w)o=w;});
  return o;
}
function janEnc(){return janelaDe(/^Encaminhar chamado$/i);}
function janAg(){return janelaDe(/^Novo agendamento$/i);}
/* campo de lista logo depois do rotulo */
function campoDe(w,re){
  if(!w)return null;
  var l=folhas(w).filter(function(x){return re.test(tx(x));})[0];
  return l?qa('nz-select',w).filter(function(x){return visivel(x)&&(l.compareDocumentPosition(x)&4);})[0]||null:null;
}
/* "PON Piscando - Externo" = "PON Piscando (reparo fisico)". Certeza: todas as palavras do nome menor estao no maior e nao ha outro perto */
function comparaP(e,L){
  function pal(t){return raizes(t.replace(/\([^)]*\)/g,' ')).filter(function(w){return w!=='extern';});}
  var a=pal(e);
  return L.map(function(t){var b=pal(t),n=a.filter(function(w){return b.indexOf(w)>=0;}).length;return {t:t,p:a.length+b.length?2*n/(a.length+b.length):0,s:n>0&&n===Math.min(a.length,b.length)};}).sort(function(m,n){return n.p-m.p;});
}
function problema(e,L){var c=comparaP(e,L);return c[0]&&c[0].s&&c[0].p>=.75&&(!c[1]||c[0].p-c[1].p>=.1)?c[0].t:'';}
/* "PON Apagada (reparo rapido)" -> opcao "Reparo rapido" do campo de baixo */
function tipoDe(n){var m=n.match(/\(([^()]*)\)\s*$/);return m?m[1].trim():'';}
function achaTipo(t,L){
  var a=raizes(t),i=L.filter(function(x){return nor(x)===nor(t);});if(i.length)return i[0];
  i=L.filter(function(x){var b=raizes(x);return a.length&&a.every(function(w){return b.indexOf(w)>=0;});});
  return i.length===1?i[0]:'';
}
/* aprendido: problema -> opcao do campo de baixo; '?' pergunta na proxima vez */
var LT='yoassist-tipos',LS2='yoassist-servicos',LX='yoassist-listas';
/* tipo de servico definido para a etiqueta: vale antes do aprendido por problema */
function mapaS(){try{return JSON.parse(localStorage.getItem(LS2))||{};}catch(e){return {};}}
function gravaS(e,v){var m=mapaS();if(v)m[nor(e)]=v;else delete m[nor(e)];try{localStorage.setItem(LS2,JSON.stringify(m));}catch(x){}}
/* nomes vistos nas listas do Yoda, para o editor sugerir */
function vistos(k){try{var v=(JSON.parse(localStorage.getItem(LX))||{})[k];return Array.isArray(v)?v.filter(function(x){return typeof x==='string';}):[];}catch(e){return [];}}
function guardaVistos(k,L){
  try{var o=JSON.parse(localStorage.getItem(LX))||{},a=vistos(k);L.forEach(function(x){if(x&&a.indexOf(x)<0)a.push(x);});o[k]=a.slice(-400);localStorage.setItem(LX,JSON.stringify(o));}catch(e){}
}
var PROB=['Suspeita de LOS (reparo físico)','Problema na Maquineta de Cartão (reparo rápido)','PON Piscando (reparo físico)','PON Apagada (reparo rápido)','Telefone mudo (reparo rápido)','Problemas com o Telefone Fixo (reparo rápido)','Cabo da Fibra Rompido (reparo físico)','Cabo desconectado (reparo físico)','Suporte a equipamento particular (serviço adicional)'];
function mapaT(){try{return JSON.parse(localStorage.getItem(LT))||{};}catch(e){return {};}}
function gravaT(n,v){var m=mapaT();m[nor(n)]=v;try{localStorage.setItem(LT,JSON.stringify(m));}catch(x){}}
function marcados(){var c=campoDe(janAg(),/tipos de problema/i);return c?qa('.ant-select-selection__choice',c).map(function(x){return tx(q('.ant-select-selection__choice__content',x)||x);}).filter(Boolean):[];}
function semPar(t){return t.replace(/\([^()]*\)\s*$/,'').replace(/\s*-\s*extern[oa]\s*$/i,'').trim();}
/* mesmo nome, com ou sem o que vem entre parenteses */
function mesmoP(t,N){
  if(N.indexOf(t)>=0)return t;
  var i=N.filter(function(x){return nor(x)===nor(t);});if(i.length)return i[0];
  i=N.filter(function(x){return nor(semPar(x))===nor(semPar(t));});return i.length===1?i[0]:'';
}
/* N junta tudo que apareceu; N.ach, so o que veio das pesquisas. A lista do Yoda carrega em partes, entao pesquisar e o que garante achar */
async function mostraOp(n,pega,vv){
  function acho(){return opsAbertas().filter(function(x){return tx(x)===n;})[0];}
  if(acho())return acho();
  try{await buscaTag(semPar(n),vv,pega);}catch(e){vv();if(!/pesquisa nessa lista/.test(e.message))throw e;}
  if(!acho())await listaSel(pega,vv);
  return acho();
}
async function procuraP(t,N,pega,vv,exato){
  var n='';N.ach=[];
  async function um(w){var L=await buscaTag(w,vv,pega);junta(N,L);junta(N.ach,L);return L.length;}
  say('Pesquisando o problema '+semPar(t)+'...');
  try{
    await um(semPar(t));n=mesmoP(t,N.ach);if(n)return n;
    var W=semPar(t).split(/[^\p{L}\d]+/u).filter(function(x){return x.length>2&&!/^(extern|resolvid|inativ|recorrent|ficou|testand|problem|client|para|com|das|dos)/i.test(x);}).slice(0,4);
    for(var i=0;i<W.length;i++){
      /* sem o final, acha tambem plural e genero: Rompida, Rompido */
      var c=W[i].length>5?W[i].replace(/s$/i,'').replace(/[ao]$/i,''):W[i];
      if(!await um(c)&&c!==W[i])await um(W[i]);
      n=mesmoP(t,N.ach);if(n)return n;
    }
  }catch(e){vv();if(!/pesquisa nessa lista/.test(e.message))throw e;}
  junta(N,(await listaSel(pega,vv)).map(tx));
  return mesmoP(t,N)||(exato?'':problema(t,N));
}
async function externo(b,nome){
  if(rodando){say('Espere a etapa atual terminar.',1);return;}
  vigia++;rodando=true;trava(true);xb.replaceChildren();
  var p0=protocolo(),parar=false,perg=null,bS=btn('Parar encaminhamento',function(){parar=true;}),jaAg=false;r.append(bS);
  /* a pagina pode mudar de endereco no caminho: confere pelo protocolo */
  function vv(){if(!vivo)throw null;if(parar)throw new Error('Encaminhamento parado. Confira a janela aberta no Yoda.');var p=protocolo();if(p&&p!==p0)throw new Error('O chamado aberto mudou.');}
  function ate(f,ms){return until(function(){return !vivo||parar||f();},ms);}
  async function escolhe(campo,n,multi){
    function feito(){var s=campo();return !!s&&qa(multi?'.ant-select-selection__choice':'.ant-select-selection-selected-value',s).some(function(x){return tx(q('.ant-select-selection__choice__content',x)||x)===n;});}
    if(!feito()){
      var o=multi?await mostraOp(n,campo,vv):opsAbertas().filter(function(x){return tx(x)===n;})[0];
      if(!o)return false;
      toca(o);
    }
    return await ate(function(){return feito()||(!multi&&janAg());},4000)&&(feito()||(!multi&&!!janAg()));
  }
  try{
    if(!janAg()){
      if(!janEnc()){
        say('Abrindo o Enviar...');
        var it=qa('app-attendance-header .item').filter(function(x){return /^Enviar$/i.test(tx(q('.icon-label',x)||x))&&visivel(x);});
        if(it.length!==1)throw new Error('Não achei o botão Enviar ao lado do protocolo. Veja se o chamado está em Trabalhando.');
        toca(q('.icon',it[0])||it[0]);
        await ate(function(){return janEnc()||janAg();},10000);vv();
      }
      if(!janAg()){
        var cE=function(){return campoDe(janEnc(),/^Encaminhar para/i);};
        if(!await ate(cE,5000))throw new Error('A janela Encaminhar chamado não abriu.');
        vv();
        if(aguarda(b)){
          say('Marcando Aguardar chamado...');
          var cg=chaveAg();if(!cg)throw new Error('Não achei a opção Aguardar chamado. Marque no Yoda e clique em Encaminhar de novo.');
          if(!ligada(cg)){toca(cg);if(!await ate(function(){var c=chaveAg();return c&&ligada(c);},3000))throw new Error('O Yoda não marcou Aguardar chamado. Marque lá e clique em Encaminhar de novo.');}
          vv();jaAg=true;agFeito=p0;
        }
        say('Selecionando Suporte Externo...');
        await listaSel(cE,vv);
        if(!await escolhe(cE,'Suporte Externo'))throw new Error('Não consegui selecionar Suporte Externo. Selecione no Yoda e clique de novo em Encaminhar.');
        vv();if(!janAg())await fechaSel();
        await ate(janAg,4000);vv();
        if(!janAg()){
          /* so botoes que claramente passam de tela; qualquer outro fica para a pessoa */
          var bt=botCan(janEnc(),/^(continuar|pr[oó]ximo|avan[cç]ar)$/i).filter(function(x){return !x.disabled;});
          if(bt.length===1)bt[0].click();
          else say('Suporte Externo selecionado. Confirme na janela do Yoda; eu continuo quando abrir o Novo agendamento.');
          await ate(janAg,180000);vv();
          if(!janAg())throw new Error('A tela Novo agendamento não abriu.');
        }
      }
    }
    var cP=function(){return campoDe(janAg(),/tipos de problema/i);};
    if(!await ate(cP,10000))throw new Error('Não achei a lista de tipos de problema. No Novo agendamento, volte para a etapa Serviço.');
    vv();
    var L=[],jm=marcados(),sv=mapaP()[nor(b.e)],n='';
    /* ja marcado na janela: segue com ele, sem pesquisar */
    if(nome?jm.indexOf(nome)>=0:jm.length)n=nome||jm[0];
    else{
      n=await procuraP(nome||sv||b.e,L,cP,vv,!!nome);
      if(!L.length)throw new Error('O Yoda não mostrou a lista de problemas.');
      guardaVistos('p',L);
      if(!n){await fechaSel();colProb=L.join(' | ');perg=L;return;}
      if(nome)nome=n;
    }
    /* trocou de problema: desmarca o que o painel tinha marcado */
    if(ultProb&&ultProb!==n&&marcados().indexOf(ultProb)>=0){
      var ch=qa('.ant-select-selection__choice',cP()).filter(function(x){return tx(q('.ant-select-selection__choice__content',x)||x)===ultProb;})[0],rm=ch&&q('.ant-select-selection__choice__remove',ch);
      if(rm)toca(rm);
      else{var ov=await mostraOp(ultProb,cP,vv);if(ov)toca(ov);}
      await ate(function(){return marcados().indexOf(ultProb)<0;},2000);vv();
    }
    if(!await escolhe(cP,n,true)){await fechaSel();throw new Error('Não consegui marcar o problema '+n+'. Marque no Yoda.');}
    await fechaSel();vv();
    guardaVistos('p',[n]);ultProb=n;if(nome){if(mapaP()[nor(b.e)]!==nome)gravaS(b.e,'');gravaP(b.e,nome);}
    /* campo de baixo: tipo do servico, o que vem entre parenteses no problema */
    var tp=tipoDe(n),pend='',sab=mapaS()[nor(b.e)]||mapaT()[nor(n)]||'',disse='';
    function aprendeT(v){gravaT(n,v);if(mapaS()[nor(b.e)])gravaS(b.e,v==='?'?'':v);}
    function serve2(v){return !!v&&(disse?v===disse:sab==='?'?false:sab&&(v===sab||!!achaTipo(sab,[v]))?true:!sab||!tp?!tp||!!achaTipo(tp,[v]):false);}
    function livre(){var x=botCan(janAg(),/^continuar$/i);return x.length===1&&!x[0].disabled?x[0]:null;}
    function c2(){var w=janAg(),c=cP(),y=w&&campoDe(w,/tipo de servi[cç]o/i);return y&&y!==c?y:w&&c?qa('nz-select',w).filter(function(x){return visivel(x)&&!c.contains(x)&&(c.compareDocumentPosition(x)&4);})[0]||null:null;}
    function valor2(){var x=c2();return x?tx(q('.ant-select-selection-selected-value,.ant-select-selection__choice__content',x)):'';}
    /* se o campo for de botoes ou opcoes soltas em vez de lista */
    function solto(){var w=janAg(),c=cP();return tp&&w&&c?folhas(w).filter(function(x){return nor(tx(x))===nor(tp)&&!c.contains(x)&&(c.compareDocumentPosition(x)&4);})[0]||null:null;}
    {
      await ate(function(){return c2()||solto();},livre()?1500:!tp?4000:10000);vv();
      if(c2()){
        /* trocar o problema recria este campo: confere se a escolha ficou e repete */
        for(var g=0;g<4;g++){
          await wait(g?900:300);vv();
          if(!c2())await ate(c2,4000);
          if(serve2(valor2())){await wait(700);if(serve2(valor2())){pend='';break;}continue;}
          say('Selecionando '+(disse||(sab!=='?'&&sab)||tp||'o tipo de serviço')+'...');
          var t2='',L2=[];
          try{L2=(await listaSel(c2,vv)).map(tx);}catch(x){vv();}
          t2=L2.indexOf(disse)>=0?disse:sab==='?'?'':L2.indexOf(sab)>=0?sab:(sab&&achaTipo(sab,L2))||achaTipo(tp,L2);guardaVistos('s',L2);
          if(!t2&&L2.length){
            /* nenhuma ou mais de uma opcao: pergunta e aprende. Vale tambem escolher direto no Yoda */
            await fechaSel();vv();
            var v1=valor2(),ped='';
            perguntaT(n,L2,tp,function(x){ped=x;});
            await ate(function(){return ped||!cP()||(valor2()&&valor2()!==v1);},180000);vv();
            if(!cP())break;
            if(!ped&&!(valor2()&&valor2()!==v1)){pend='Nenhum tipo de serviço foi escolhido.';break;}
            disse=ped||valor2();aprendeT(disse);xb.replaceChildren();g=0;
            continue;
          }
          if(t2){var o2=opsAbertas().filter(function(x){return tx(x)===t2;})[0];if(o2)toca(o2);await ate(function(){return valor2()===t2;},3000);}
          await fechaSel();vv();await wait(700);
          if(t2&&valor2()===t2){pend='';break;}
          pend=L2.length?'Não consegui selecionar "'+(t2||tp)+'" no tipo de serviço.':'O Yoda não mostrou a lista de tipos de serviço.';
        }
      }else if(solto()&&!livre()){toca(solto());await wait(300);}
    }
    var esc2=valor2(),bc=await ate(livre,pend?500:5000);vv();
    if(!bc||pend){
      say((pend||'O Continuar ainda não liberou.')+' Complete no Yoda; eu continuo quando o Continuar liberar.',1);
      if(pend){var v0=valor2();await ate(function(){return !cP()||(valor2()&&valor2()!==v0&&livre());},180000);if(cP()&&valor2()&&valor2()!==v0){esc2=valor2();aprendeT(esc2);}}
      else await ate(function(){return !cP()||livre();},180000);
      vv();bc=livre();
    }
    if(!cP()){say('Agora escolha a data no Yoda.');xb.replaceChildren();zeraDepois();return;}
    if(!bc)throw new Error('Problema marcado: '+n+'. O botão Continuar não liberou; confira no Yoda.');
    bc.click();
    var foi=await ate(function(){return !cP();},10000);vv();
    say(foi?'Problema: '+n+'. Agora escolha a data no Yoda.':'Cliquei em Continuar, mas a tela não mudou. Confira no Yoda.',!foi);
    caixaExt('Agendamento aberto',b.e+' = '+n+'.'+(esc2?' Serviço: '+esc2+'.':'')+(jaAg||agFeito===p0?' Aguardar chamado marcado.':aguarda(b)?' Aguardar chamado não foi marcado: a janela já tinha passado.':''),[btn('Trocar problema deste texto',function(){perguntaP(b,L);})].concat(esc2?[btn('Trocar tipo de serviço',function(){aprendeT('?');if(cP())externo(b,n);else say('Certo. Na próxima vez com '+n+', eu pergunto.');})]:[]));
    if(foi)zeraDepois();
  }catch(e){if(e){say(e.message,1);if(vivo&&!/chamado aberto mudou/.test(e.message))oferece(b,'');}}
  finally{bS.remove();rodando=false;trava(false);if(perg&&vivo)perguntaP(b,perg,nome);}
}
function caixaExt(t,d,bts){var c=el('div','q'),z=el('div','r');c.append(el('b','',t),el('div','',d));z.append.apply(z,bts);c.append(z);xb.replaceChildren(c);return c;}
/* a pessoa marcou o problema direto no Yoda: aprende e segue para o tipo de servico */
async function olhaP(b){
  var v=vigia,ini=marcados().join('|'),ant='',desde=0;
  while(vivo&&v===vigia&&janAg()){
    await wait(200);
    var m=marcados(),a=m.join('|');
    if(a!==ant||qa('.ant-select-dropdown').some(visivel)){ant=a;desde=Date.now();continue;}
    if(a&&a!==ini&&!rodando&&Date.now()-desde>=600){
      var novo=m.filter(function(x){return ini.split('|').indexOf(x)<0;})[0]||m[0];
      if(v===vigia)externo(b,novo);
      return;
    }
  }
}
/* sem nome equivalente: a pessoa escolhe uma vez e o painel lembra */
function perguntaP(b,L,termo){
  var ach=L.ach||[],T=L.slice();junta(T,vistos('p'));
  /* primeiro o que a pesquisa achou, do mais parecido para o menos */
  var C=comparaP(termo||b.e,T).filter(function(x){return x.p>0||ach.indexOf(x.t)>=0;}).sort(function(x,y){return (ach.indexOf(y.t)>=0?1:0)-(ach.indexOf(x.t)>=0?1:0)||y.p-x.p;}).slice(0,10).map(function(x){return x.t;});
  var s=el('select'),l=el('label','','Todos os problemas vistos'),z=C.map(function(t){return btn(t,function(){externo(b,t);});});
  s.append(new Option('Escolher...',''));T.slice().sort(function(x,y){return x.localeCompare(y,'pt-BR');}).forEach(function(t){s.append(new Option(t,t));});s.onchange=function(){if(s.value)externo(b,s.value);};l.append(s);
  caixaExt('Qual problema usar para "'+b.e+'"?',(termo?'Pesquisei "'+termo+'". ':'')+(C.length?'Encontrados no Yoda. Escolha o correto e o painel aprende para as próximas.':'Nenhum parecido no Yoda. Pesquise outro nome; o painel aprende o que você escolher.'),z)
    .append(campoTag('Pesquisar outro nome no Yoda',function(t){externo(b,t);},'','Pesquisar'),l);
  say('Escolha o tipo de problema, aqui ou no Yoda.');
  olhaP(b);
}
/* os que combinam com o que esta entre parenteses vem primeiro */
function perguntaT(n,L,tp,cb){
  var a=raizes(tp),c=L.slice();c.sort(function(x,y){function p(t){return raizes(t).filter(function(w){return a.indexOf(w)>=0;}).length;}return p(y)-p(x)||L.indexOf(x)-L.indexOf(y);});
  var bx=caixaExt('Tipo de serviço: qual usar para "'+n+'"?','O painel aprende: na próxima vez, este problema usa a opção escolhida.',c.slice(0,8).map(function(t){return btn(t,function(){cb(t);});}));
  if(c.length>8){var s=el('select'),l=el('label','','Outras opções');s.append(new Option('Escolher...',''));c.slice(8).forEach(function(t){s.append(new Option(t,t));});s.onchange=function(){if(s.value)cb(s.value);};l.append(s);bx.append(l);}
  say('Escolha o tipo de serviço, aqui ou no Yoda.');
}
function oferece(b,d){caixaExt('Suporte Externo: '+b.e,d,[btn('Encaminhar',function(){externo(b);},'m'),btn('Não encaminhar',function(){vigia++;xb.replaceChildren();})]);}
/* ---- Aguardar chamado: marcado sozinho quando o chamado fala em valor ---- */
var agMan=null;
function dinheiro(t){
  t=String(t).replace(/\bsem (?:nenhum )?(?:valor|custo)(?:es)?\b/gi,' ').replace(/R\$\s*0+(?:[.,]0+)?(?![\d.,]*\d)/g,' ');
  var m=t.match(/(?:R\$\s*\d[\d.,]*\d|R\$\s*\d|\d+(?:[.,]\d{1,2})?\s*(?:reais|real)\b)/i)||t.match(/[^\s]*\breais\b/i)||t.match(/\bvalor(?:es)?\b/i)||t.match(/\b(?:em\s+)?(?:at[eé]\s+)?\d{1,2}\s?x\b(?!\s*\d)/i)||t.match(/\bparcel\w+/i)||t.match(/\b\d{1,2}\s+vezes\s+(?:de|sem juros|no cart)/i);
  return m?m[0].trim():'';
}
function achaValor(b){
  var o=b?dinheiro(b.e+' . '+b.m):'';
  if(o)return o;
  noChamado().some(function(t){return !!(o=dinheiro(t));});if(o)return o;
  qa('app-new-events-card .message-ballon,app-new-events-card nz-comment').some(function(e){return !!(o=dinheiro(tx(e)));});
  return o;
}
var agB=null,agP='',agFeito='';
/* a marca feita a mao vale so neste chamado; um valor que aparece depois marca de novo */
function aguarda(b){
  var v=achaValor(b||agB);
  if(agMan&&agMan.p===protocolo()&&(agMan.v||agMan.f===v))return agMan.v;
  return !!v;
}
function pintaAg(){
  var i=q('input',ag),v=achaValor(agB);
  if(!i){i=el('input');i.type='checkbox';i.onchange=function(){agMan={p:protocolo(),v:i.checked,f:achaValor(agB)};pintaAg();};ag.append(i,D.createTextNode('Aguardar chamado'),el('small'));}
  i.checked=aguarda();q('small',ag).textContent=v?(i.checked?'Marcado porque achei "':'Achei "')+v+'" no chamado.':'';
}
function chaveAg(){
  var w=janEnc(),l=w&&folhas(w).filter(function(x){return /^Aguardar chamado/i.test(tx(x));})[0];
  return l?qa('.ant-switch,.ion-switch,[role=switch],input[type=checkbox]',w).filter(function(x){return visivel(x)&&(l.compareDocumentPosition(x)&4);})[0]||null:null;
}
function ligada(e){return e.checked===true||e.getAttribute('aria-checked')==='true'||/(^|\s)(ant-switch-checked|ion-switch--active)(\s|$)/.test(e.className);}
/* ---- atendimento externo completo: registro > print > etiqueta > encaminhar ---- */
var LI='yoassist-prints',segueFx=null,PRT={rota:'Pílula',hk:'Hakuna',ambos:'Pílula e hakuna',nenhum:'Sem print'};
function solta1(){var g=segueFx;segueFx=null;if(g)g();}
function mapaI(){try{return JSON.parse(localStorage.getItem(LI))||{};}catch(e){return {};}}
function gravaI(e,v){var m=mapaI();if(v===null)delete m[nor(e)];else m[nor(e)]=v;try{localStorage.setItem(LI,JSON.stringify(m));}catch(x){}}
function printDe0(b){var v=mapaI()[nor(b.e)];return PRT[v]?v:b.x?printPadrao(b.o||b.e):'nenhum';}
/* fibra, LOS e PON piscando: pilula. Sinal e gerencia: hakuna. PON apagada (energia), 5G e servicos: nenhum. A pessoa pode trocar */
function printPadrao(e){
  var t=nor(e);
  if(/\bfwa\b|\b5g\b/.test(t))return 'nenhum';
  if(/^(suspeita de )?los\b|^pon piscando|^fibra rompida/.test(t))return 'rota';
  if(/^(fibra (baixa|ressecada)|sinal irregular|sem gerencia|sem acesso|lentidao|quedas)/.test(t))return 'hk';
  return 'nenhum';
}
function printDe(b){
  var e=b.e,v=mapaI()[nor(e)];if(PRT[v])return v;
  if(!b.x)return 'nenhum';
  var d=printPadrao(b.o||e),p=pilula();
  /* rompimento individual sempre leva a pilula */
  return p&&tipoPilula(p)==='individual'&&d!=='rota'?(d==='hk'?'ambos':'rota'):d;
}
function vezesEv(t){return nor(tx(q('app-new-events-card'))).split(nor(t).slice(0,60)).length;}
function caixaMsg(){return q('app-new-events-card .card-footer textarea');}
/* conta 5 s e envia o registro. 'ok', 'editar' (a pessoa vai enviar), 'duvida' ou '' */
async function enviaTexto(m0){
  if(rodando)return '';
  rodando=true;cancel=false;trava(true);bX.hidden=false;
  var k=chave(),p0=protocolo(),ed=false,res='',bE=btn('Editar antes',function(){ed=true;});r.append(bE);
  function segue(){if(!vivo)throw null;if(cancel)throw new Error('Envio cancelado. O texto ficou na mensagem.');if(chave()!==k||(protocolo()&&protocolo()!==p0))throw new Error('O chamado aberto mudou. Nada foi enviado.');}
  try{
    for(var n=30;n>0;n--){
      segue();var m=caixaMsg();if(!m)throw new Error('A caixa de mensagem sumiu. Nada foi enviado.');
      if(ed||m.value!==m0)return 'editar';
      say('Enviando o registro em '+Math.ceil(n/10)+'...');await wait(100);
    }
    segue();if(ed||caixaMsg().value!==m0)return 'editar';
    var b=await until(function(){var x=q('app-new-events-card #send_button');return x&&!x.disabled?x:null;},3000);segue();
    if(!b)throw new Error('O Yoda não liberou o botão de enviar mensagem. O texto ficou na caixa.');
    var n0=vezesEv(m0),av=avisos(),er='';bX.hidden=bE.hidden=true;b.click();say('Enviando o registro...');
    var foi=await until(function(){
      var a=avisos().filter(function(x){return av.indexOf(x)<0&&tx(x)&&avisoRuim(x);})[0];if(a){er=tx(a);return true;}
      return !vivo||chave()!==k||vezesEv(m0)>n0;},20000);
    if(!vivo)throw null;
    if(er)throw new Error('O Yoda retornou: '+er);
    if(chave()!==k)throw new Error('O chamado aberto mudou logo após o envio.');
    if(foi){res='ok';say('Registro enviado.');}
    else{res='duvida';say('Cliquei em enviar, mas o registro não apareceu nos eventos.',1);}
  }catch(e){if(e)say(e.message,1);}
  finally{bE.remove();bX.hidden=true;rodando=false;trava(false);}
  return res;
}
function passos(b,at,d,bts){
  var pr=printDe(b),c=caixaExt((b.x?'Atendimento externo: ':'Resolvido interno: ')+b.e,d||'',bts||[]),o=el('ol');
  /* [numero do passo, texto]: o interno nao tem encaminhamento, e so tem print se a pessoa puser nos Ajustes */
  [[1,'Enviar o registro'],[2,pr==='nenhum'?(b.x?'Sem print':''):'Enviar o print: '+PRT[pr].toLowerCase()],[3,'Adicionar a etiqueta'],[4,b.x?'Encaminhar para Suporte Externo':'']].filter(function(y){return y[1];})
    .forEach(function(y){o.append(el('li',y[0]<at?'ok':y[0]===at?'ag2':'',y[1]));});
  c.insertBefore(o,c.lastChild);return c;
}
/* passo: 1 registro, 2 print, 3 etiqueta, 4 encaminhar. Qualquer falha para e deixa escolher */
async function atende(b,passo,livre){
  if(rodando){say('Espere a etapa atual terminar.',1);return;}
  var v=++vigia,p0=protocolo(),kt='txt-'+nor(b.e);agB=b;segueFx=null;pintaAg();if(passo<=1)b.tg='';
  function vale(){return vivo&&v===vigia&&protocolo()===p0;}
  function de(n){return function(){atende(b,n,true);};}
  function para(n,d,bts){passos(b,n,d,bts.concat([btn('Parar aqui',function(){vigia++;segueFx=null;xb.replaceChildren();})]));}
  if(!p0){say('O protocolo do chamado não carregou.',1);return;}
  var pl=pilula();
  if(!livre&&!b.x&&passo<=1&&enviado(kt)){
    say('Este registro já foi enviado neste chamado.');
    para(1,'Já enviado neste chamado.',[btn('Enviar de novo',function(){enviado(kt,0);atende(b,1,true);}),btn('Só a etiqueta',de(3))]);return;
  }
  if(!livre&&b.x&&pl&&tipoPilula(pl)==='fibra'){
    say('Rota inoperante. Nada foi enviado.',1);
    para(passo,'A pílula mostra rompimento na fibra: o chamado não deve ir para o suporte externo.',[btn('Continuar mesmo assim',de(passo))]);return;
  }
  if(passo<=1&&!enviado(kt)){
    passos(b,1);
    var m=caixaMsg(),rasc=!!(m&&m.value.trim());
    if(!await insere(b.m)){if(vale())para(1,'O registro não foi inserido.',[btn('Tentar de novo',de(1))]);return;}
    if(!vale())return;
    var edita=rasc||/X{3,}/.test(b.m),x=edita?'editar':await enviaTexto(caixaMsg().value);
    if(!vale())return;
    if(x==='editar'){
      say(edita&&!rasc?'Troque o XXXX e envie. Eu sigo depois.':'Revise e envie o registro. Eu sigo depois.');
      para(1,rasc?'Já havia um texto na mensagem, então não enviei sozinho.':'Assim que você enviar, eu continuo.',[]);
      esperaEnvio(b,v,kt);return;
    }
    if(x!=='ok'){
      para(1,x?'Confira nos eventos se o registro entrou.':'O registro não foi enviado.',[btn('O registro foi enviado, continuar',function(){enviado(kt,true);atende(b,2,true);})]);
      if(!x)esperaEnvio(b,v,kt);return;
    }
    enviado(kt,true);
  }
  if(passo<=2){
    var pr=printDe(b),L=pr==='ambos'?['rota','hk']:pr==='nenhum'?[]:[pr];
    for(var i=0;i<L.length;i++){
      passos(b,2);
      if(enviado(L[i]))continue;
      var z=await envia(L[i],false,'livre');if(!vale())return;
      if(z!=='ok'){
        para(2,z?'Confira nos eventos se o print entrou.':'Print '+TIPOS[L[i]].rotulo+' não enviado.',(z?[]:[btn('Tentar o print de novo',de(2))]).concat([btn(z?'Continuar':'Continuar sem print',de(3))]));return;
      }
    }
  }
  if(passo<=3){
    passos(b,3);var fez=false;
    segueFx=function(){fez=true;};
    await etiqueta(b,b.x?'':'Registro enviado. ');if(!vale())return;
    if(!fez){segueFx=function(){if(vale())atende(b,4,true);};para(3,b.x?'Falta a etiqueta. Depois dela eu continuo.':'Falta a etiqueta.',[btn('Continuar sem etiqueta',de(4))]);return;}
    segueFx=null;if(b.x)eb.replaceChildren();
  }
  if(!b.x){if(passo===4)say(b.tg?'Registro enviado. Etiqueta '+b.tg+' adicionada.':'Registro enviado, sem etiqueta.');zera();return;}
  passos(b,4);
  await externo(b);
}
/* a pessoa vai enviar: segue quando o texto sair da caixa e aparecer nos eventos */
async function esperaEnvio(b,v,kt){
  var k=chave(),u='',n0=0;
  while(vivo&&v===vigia&&chave()===k){
    var m=caixaMsg(),t=m?m.value.trim():'';
    if(t){if(t!==u){u=t;n0=vezesEv(u);}}
    else if(u&&m&&!rodando&&vezesEv(u)>n0){enviado(kt,true);atende(b,2,true);return;}
    await wait(300);
  }
}
/* mesmo fluxo a partir da lista; ou so o encaminhamento */
function formExt(){
  var c=el('div','q'),s=el('select'),l=el('label','','Etiqueta do atendimento'),z=el('div','r'),L=itens().filter(function(x){return x.x;}).sort(function(m,n){return m.e.localeCompare(n.e,'pt-BR');});
  s.append(new Option('Escolher...',''));L.forEach(function(x,i){s.append(new Option(x.e,i));});l.append(s);
  s.onchange=function(){agB=L[s.value]||null;pintaAg();};
  function com(f){return function(){if(s.value==='')say('Escolha a etiqueta.',1);else f(L[s.value]);};}
  z.append(btn('Só encaminhar',com(function(b){abre('R');agB=b;externo(b);}),'m'));
  c.append(el('div','','Abre o agendamento sem enviar registro, print ou etiqueta.'),l,z);dExt.replaceChildren(c);
}
/* cadastro manual: etiqueta, externo e mensagem */
/* baixa a base da mesma versao do painel, abre com a chave do favorito e guarda. So repete quando a versao muda */
var LV='yoassist-base-versao',erroBase='';
async function buscaBase(){
  var k=CS&&CS.dataset.k,u=CS&&CS.src.split('?')[0].replace(/[^/]*$/,'base.bin');
  if(!k)return;
  try{if(localStorage.getItem(LV)===u&&base().length)return;}catch(e){}
  try{
    var r=await fetch(u);if(!r.ok)throw new Error('download');
    var b=new Uint8Array(await r.arrayBuffer()),c=Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/')),function(x){return x.charCodeAt(0);});
    c=await crypto.subtle.importKey('raw',c,'AES-GCM',false,['decrypt']);
    c=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},c,b.subarray(12));
    var t=await new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    if(!bom(JSON.parse(t).itens).length)throw new Error('vazia');
    localStorage.setItem(LB,t);localStorage.setItem(LV,u);
  }catch(e){erroBase=e.name==='OperationError'||e.name==='DataError'||e.name==='InvalidCharacterError'?'A chave deste favorito não abre a base de textos. Peça o favorito atualizado.':'Não consegui baixar a base de textos. Feche e abra o painel para tentar de novo.';}
  /* mostra o que chegou, sem mexer em um cadastro aberto */
  if(!vivo)return;
  if(subR==='textos')textos();sg.replaceChildren();pintaSug();
}
/* coloca o texto na caixa de mensagem; nao envia */
async function insere(t){
  var feito=false;
  if(rodando){say('Espere a etapa atual terminar para inserir o texto.',1);return false;}
  rodando=true;trava(true);
  try{
    var k=chave(),m=await modo('app-new-events-card .card-footer textarea');
    if(!vivo)return;
    if(!m||chave()!==k)throw new Error('Caixa de mensagem não encontrada neste chamado.');
    var v=m.value.trim()?m.value.replace(/\s+$/,'')+'\n\n'+t:t;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(m,v);
    m.dispatchEvent(new Event('input',{bubbles:true}));m.focus();
    if(m.value!==v)throw new Error('O Yoda não aceitou o texto inteiro. Confira a mensagem.');
    say(/X{3,}/.test(t)?'Texto inserido. Troque o XXXX antes de enviar.':'Texto inserido na mensagem. Revise e envie.');
    feito=true;
  }catch(e){say(e.message,1);}
  finally{rodando=false;trava(false);}
  return feito;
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
/* ---- Configuracoes da rede > Dispositivos conectados: acha o MAC do roteador e a porta ---- */
var REMAC=/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b|\b[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}\b|\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{12}\b/gi,colDis='';
function limpaMac(t){return (t.replace(/[^0-9a-f]/gi,'').toUpperCase().match(/../g)||[]).join(':');}
function macs(t){return (t.match(REMAC)||[]).map(limpaMac);}
/* numero da porta LAN; '' se nao houver ou se houver mais de uma no texto */
function porta(t){var o=[],m,re=/\b(?:lan|eth(?:ernet)?|porta(?:\s*lan)?)\s*[-_:#]?\s*0?([1-8])(?![\d.:])/gi;while((m=re.exec(t)))if(o.indexOf(m[1])<0)o.push(m[1]);return o.length===1?o[0]:'';}
function lePecas(e){
  var o=[];
  /* tabela: usa os titulos das colunas */
  qa('tbody tr',e).filter(visivel).forEach(function(l){
    var c=qa('td',l).map(tx),m=macs(c.join(' | '));if(!m.length)return;
    var tb1=l.closest('table'),h=qa('th',tb1).length?qa('th',tb1):qa('th',e);h=h.map(function(x){return nor(tx(x));});
    var i=h.length===c.length?h.findIndex(function(x){return /\b(porta|interface|lan|conexao|conectado)\b/.test(x);}):-1,p=i>=0&&/^\d$/.test(c[i])?c[i]:porta(i>=0?c[i]:c.join(' | '));
    o.push({m:m[0],p:p,w:!p&&/wi-?fi|wlan|ssid|2[.,]4|5[.,]?8?\s*ghz/i.test(c.join(' '))});
  });
  if(o.length)return o;
  /* lista ou cartoes: o maior bloco que ainda tem um MAC so */
  qa('*',e).filter(function(x){return !x.children.length&&macs(tx(x)).length===1&&visivel(x);}).forEach(function(x){
    var b=x;while(b!==e&&b.parentElement&&b.parentElement!==e&&macs(b.parentElement.innerText||'').length===1)b=b.parentElement;
    var t=(b.innerText||'').replace(/\s+/g,' ');o.push({m:macs(tx(x))[0],p:porta(t),w:/wi-?fi|wlan/i.test(t)});
  });
  return o;
}
/* tela "Dispositivos Conectados" (Diagrama | Listagem): maior bloco com o titulo e a Listagem, fora do card da ONU */
function telaDis(){
  var l=qa('*').filter(function(x){return !x.children.length&&/^Listagem$/i.test(tx(x))&&visivel(x);}).pop();if(!l)return null;
  var e=l;while(e.parentElement&&e.parentElement!==D.body&&!e.parentElement.classList.contains('cdk-overlay-container')&&!e.parentElement.querySelector('.fiber-card'))e=e.parentElement;
  return /Dispositivos Conectados/i.test(tx(e))?{e:e,l:l}:null;
}
async function fechaDis(){
  var w=telaDis();if(!w)return;
  /* o X fica na linha do titulo, depois de Listagem */
  var h=w.l;while(h!==w.e&&!/Dispositivos Conectados/i.test(tx(h)))h=h.parentElement;
  var x=qa('button,[role=button],svg,i',h).filter(function(y){return visivel(y)&&!tx(y)&&(w.l.compareDocumentPosition(y)&4)&&y.getBoundingClientRect().left>=w.l.getBoundingClientRect().right-2;}).pop();
  if(x)toca(x);
  if(!await until(function(){return !telaDis();},2500)){D.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',keyCode:27,bubbles:true}));await until(function(){return !telaDis();},1500);}
}
/* o Yoda as vezes mostra so o primeiro ou so o ultimo digito diferente: e o mesmo equipamento */
function quaseMac(a,b){a=a.replace(/[^0-9a-f]/gi,'').toUpperCase();b=b.replace(/[^0-9a-f]/gi,'').toUpperCase();return a.length===12&&b.length===12&&(a.slice(1)===b.slice(1)||a.slice(0,11)===b.slice(0,11));}
async function dispositivos(k,mac){
  var its=[],b,tit=D.title;
  function add(st,t,d){its.push({st:st,t:t,d:d||''});}
  function sai(p){return {passo:p,itens:its};}
  function v2(){if(!vivo)throw null;if(D.title!==tit)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');}
  function falhou(d){add('atencao','Dispositivos conectados não verificados',d);return sai('ger_manual');}
  if(!mac)return falhou('Não achei o MAC do roteador em Informações Roteador.');
  var L=[],abriu=false,onu=false,er='';
  for(var n=1;n<=3&&!L.length;n++){
    var av=avisos();
    say('3/3 Procurando o roteador nos dispositivos conectados ('+n+'/3)...');
    await fechaDis();
    try{b=await botao('Dispositivos conectados',k,'rede');}catch(x){v2();er=x.message;continue;}
    v2();b.click();
    await until(function(){
      if(!vivo||D.title!==tit||telaDis())return true;
      var a=avisos().filter(function(x){return av.indexOf(x)<0&&tx(x)&&avisoRuim(x);})[0];if(a)er='O Yoda retornou: '+tx(a);return !!a;},12000);
    v2();if(!telaDis())continue;
    abriu=true;await wait(300);
    var w=telaDis();if(!w)continue;toca(w.l);
    /* a secao ONU abre pela seta; pode demorar a aparecer */
    function secao(){var y=telaDis();return y&&folhas(y.e).filter(function(x){return /^ONU$/i.test(tx(x));})[0];}
    function aberta(){var y=telaDis();return !!y&&(folhas(y.e).some(function(x){return /^(MAC|Interface)$/i.test(tx(x));})||macs(y.e.innerText||'').length>0||/nenhum|n[aã]o h[aá] dados|sem dispositivo/i.test(y.e.innerText||''));}
    await until(function(){return !vivo||D.title!==tit||aberta()||secao();},8000);v2();
    await wait(500);
    if(!aberta()){
      var so=secao();if(!so)continue;
      toca(so);
      if(!await until(aberta,1500)){
        var li=so,ic;while(li&&!(ic=qa('svg,i',li).filter(function(x){return visivel(x)&&x.getBoundingClientRect().left>so.getBoundingClientRect().right;}).pop())&&li.parentElement&&telaDis()&&li!==telaDis().e)li=li.parentElement;
        if(ic)toca(ic);
        await until(aberta,1500);
      }
      v2();
    }
    onu=onu||aberta();
    var ant=null,desde=0;
    /* dados podem levar alguns segundos */
    await until(function(){
      if(!vivo||D.title!==tit)return true;
      var y=telaDis(),t=y?y.e.innerText:'';if(!macs(t).length)return false;
      if(t!==ant){ant=t;desde=Date.now();}return Date.now()-desde>=1200;},10000);
    v2();
    if(telaDis())L=lePecas(telaDis().e);
    if(L.length?L.some(function(x){return x.m===mac&&!x.p;}):n===3)colDis=coleta().t+'\n'+(telaDis()?coleta(telaDis().e).t:'');
  }
  await fechaDis();v2();
  if(!abriu)return falhou(er||'A tela de dispositivos conectados não abriu.');
  if(!L.length&&!onu)return falhou('Não consegui abrir a lista da ONU.');
  var eu=L.filter(function(x){return x.m===mac;}),bug='';
  if(!eu.length){
    var qs=L.filter(function(x){return quaseMac(x.m,mac);}),q1=qs.filter(function(x){return x.p==='1';})[0]||qs[0];
    if(q1){eu=qs.filter(function(x){return x.m===q1.m;});bug=' O Yoda mostra '+q1.m+': só o primeiro ou o último dígito muda, então é o mesmo roteador.';}
  }
  function lugar(x){return x.p?'LAN '+x.p:x.w?'Wi-Fi':'porta não informada';}
  var lista=L.length?'Encontrados ('+L.length+'): '+L.slice(0,8).map(function(x){return x.m+' em '+lugar(x);}).join('; ')+(L.length>8?'; e mais '+(L.length-8):'')+'.':'';
  if(eu.length>1){add('erro','MAC do roteador repetido '+eu.length+' vezes',mac+' aparece em '+eu.map(lugar).filter(function(x,i,a){return a.indexOf(x)===i;}).join(', ')+'.'+bug);return sai('ger_varios');}
  if(eu.length&&eu[0].p==='1'){add('ok','Roteador conectado na LAN 1 da ONU','MAC '+mac+'.'+bug);return sai('ger_ok');}
  if(eu.length&&eu[0].p){add('erro','Roteador na LAN '+eu[0].p+' da ONU, e não na LAN 1','MAC '+mac+'.'+bug);return sai('ger_porta');}
  if(eu.length){add('atencao','Roteador encontrado, mas sem a porta','MAC '+mac+' aparece como '+lugar(eu[0])+'.'+bug);return sai('ger_manual');}
  /* a porta WAN costuma ter MAC vizinho ao da etiqueta: avisa, sem dar como certo */
  var viz=L.filter(function(x){return x.m.slice(0,14)===mac.slice(0,14)&&Math.abs(parseInt(x.m.slice(15),16)-parseInt(mac.slice(15),16))<=8;})[0];
  add('erro','Roteador não aparece nos dispositivos conectados',(L.length?'O MAC '+mac+' não está na lista. ':'Nenhum dispositivo apareceu na ONU em 3 tentativas. ')+(viz?'Há um MAC quase igual, '+viz.m+' em '+lugar(viz)+', que pode ser do mesmo roteador. ':'')+lista);
  return sai(viz?'ger_manual':'ger_sem');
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
function macRot(){var o='';qa('.fiber-card .info-grid__cell').forEach(function(c){var m=tx(c).match(/^MAC\s*((?:[0-9a-f]{2}:){5}[0-9a-f]{2})/i);if(m)o=m[1].toUpperCase();});return o;}
async function gerencia(k){
  var its=[],mac='',b;
  function add(st,t,d){its.push({st:st,t:t,d:d||''});}
  var cru={ok:false,lida:false,data:'',min:null};
  function sai(p){return {passo:p,mac:mac,itens:its,cru:cru};}
  function vivo2(){if(!vivo)throw null;if(chave()!==k)throw new Error('O chamado aberto mudou. Inicie a análise de novo.');}
  await fechaGer();
  try{b=await botao('Verificar gerência',k,'roteador');}
  catch(e){vivo2();add('atencao','Gerência do roteador não verificada',e.message);return sai('conferir');}
  mac=macRot();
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
function cxReinicia(k){return ['Procedimento: reiniciar e ativar','O cliente fica sem internet por alguns minutos.',['Reiniciar a ONU','Ativar a ONU','Ativar o roteador'],[btn('Iniciar procedimento',function(){procede(k);},'m')]];}
function cxCanal(k){return ['Procedimento: otimizar canal','Para lentidão ou quedas. O Wi-Fi do cliente pode cair por alguns instantes.',
  ['Otimizar canal pelo Yoda','Se der erro, trocar manualmente: 2.4 GHz para 1, 6 ou 11 (modo BGN) e 5.8 GHz (modo AC), sempre no canal mais distante do atual, e salvar'],
  [btn('Iniciar procedimento',function(){canal(k);},'m'),btn('Só trocar manualmente',function(){canal(k,true);})]];}
function opcoes(passo,mac,k,extra,irregular,soVe){
  function tx1(a){sugere(extra.concat(a||[]));}
  /* troca a caixa atual pela seguinte */
  var at=null;function nova(){if(at)at.remove();at=caixa.apply(null,arguments);}
  function volta(){return btn('Voltar',function(){if(!rodando)menu();});}
  function menu(){
    tx1(/^ger/.test(passo)?[passo==='ger_varios'?'cabo':'gerencia']:irregular?['irregular']:passo==='todos'?['rota']:passo==='conferir'?['semsinal']:passo==='bug'?['normal']:/^(energia|los|normal|roteador)$/.test(passo)?[passo]:[passo]);
    function reinicia(){
      nova.apply(null,cxReinicia(k));}
    if(passo==='ger_ok')reinicia();
    else if(passo==='ger_sem')nova('O que verificar com o cliente','Provável problema no local. Depois de conferir, inicie a análise de novo.',['Roteador ligado e com luzes acesas; testar outra tomada','Cabo bem encaixado da LAN 1 da ONU até a WAN do roteador','Se continuar, testar outro cabo de rede']);
    else if(passo==='ger_varios')nova('O que fazer','O cabo da ONU deve estar na LAN do roteador. Peça ao cliente para passar o cabo para a porta WAN e inicie a análise de novo.');
    else if(passo==='ger_porta')nova('O que fazer','Peça ao cliente para passar o cabo para a LAN 1 da ONU e inicie a análise de novo.');
    else if(passo==='ger_manual'){
      nova('Confira no Yoda','Em Configurações da rede, Dispositivos conectados, Listagem, abra a ONU e veja se o MAC '+(mac||'do roteador')+' está na LAN 1.',null,soVe?null:[btn('Está na LAN 1: reiniciar e ativar',function(){procede(k);})]);
    }else if(passo==='normal'){
      nova.apply(null,cxCanal(k));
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
/* clica no botao, confere a pergunta do Yoda e confirma. Nao espera o retorno: os avisos sao lidos em paralelo */
async function comando(n,pergunta,k,segue,aba){
  var b=await botao(n,k,aba||'onu');segue();
  var antes=avisos();
  b.click();
  function pop(){return qa('.ant-popover').filter(function(x){return visivel(x)&&pergunta.test(tx(x));});}
  await until(function(){return pop().length;},4000);
  var ps=pop(),ok=ps.length===1?qa('button.ant-btn-primary',ps[0]).filter(visivel):[];
  if(ok.length!==1)throw new Error('Não reconheci a confirmação de '+n+'. Nada foi confirmado; termine essa etapa no Yoda.');
  segue();ok[0].click();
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
  rodando=true;trava(true);bR.hidden=true;lst.replaceChildren();th.replaceChildren();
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
    if(chave()===k)sugere(['normal']);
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
    say('Procedimento concluído.');sugere(['normal']);
  }catch(e){if(e){falha(e.message+(comecou?' A otimização já tinha começado e pode terminar no Yoda.':''));say('A otimização não foi concluída.',1);}}
  finally{try{if(!aberto)await volta();}catch(e){}rodando=false;trava(false);}
}
/* um clique: reinicia a ONU, ativa a ONU e ativa o roteador, sem espera e sem perguntar de novo */
async function procede(k){
  if(rodando)return;
  var parar=false,fase=[],volta=foto(),antes=avisos(),vi=[],lendo=true;
  rodando=true;trava(true);bR.hidden=true;th.replaceChildren();qa('.q',lst).forEach(function(x){x.remove();});
  var bS=btn('Parar procedimento',function(){parar=true;}),z=el('div','r');z.append(bS);r.append(z);
  function segue(){
    var f=fase.length?' Já enviado: '+fase.join(', ')+'.':'';
    if(!vivo)throw null;
    if(parar)throw new Error('Procedimento parado.'+f);
    if(chave()!==k)throw new Error('O chamado aberto mudou. Procedimento parado.'+f);
  }
  /* le os avisos do Yoda enquanto os comandos seguem */
  (async function(){while(lendo&&vivo){avisos().forEach(function(x){if(antes.indexOf(x)<0&&tx(x)){antes.push(x);vi.push({t:tx(x),ruim:avisoRuim(x)});}});await wait(100);}})();
  try{
    var pl=pilula();if(!pl||pl.cor==='vermelho')throw new Error(pl?'A pílula está vermelha: '+pl.t+'. Nada foi reiniciado.':'A pílula da rota sumiu. Nada foi reiniciado.');
    say('1/3 Reiniciando a ONU...');
    await comando('Reiniciar',/Deseja realmente reiniciar a ONU\?/,k,segue);fase.push('Reiniciar ONU');
    segue();say('2/3 Ativando a ONU...');
    await comando('Ativar ONU',/Deseja realmente ativar a ONU\?/,k,segue);fase.push('Ativar ONU');
    segue();say('3/3 Ativando o roteador...');
    await comando('Ativar',/ativar (o |este |esse )?(roteador|dispositivo|cpe)/i,k,segue,'roteador');fase.push('Ativar roteador');
    say('Comandos enviados. Lendo o retorno do Yoda...');
    await until(function(){return !vivo||vi.length>=3||chave()!==k;},5000);
  }catch(e){if(e){var er=e.message+(fase.length&&!/Já enviado/.test(e.message)?' Já enviado: '+fase.join(', ')+'.':'');say(er,1);fase.erro=er;}}
  finally{
    lendo=false;z.remove();
    if(vivo&&chave()===k){
      var ru=vi.filter(function(x){return x.ruim;});
      if(fase.length)item({st:fase.erro||ru.length?'atencao':'ok',t:fase.erro?'Procedimento incompleto':ru.length?'Comandos enviados com erro':'ONU reiniciada e roteador ativado',d:'Enviados: '+fase.join(', ')+'.'});
      ru.forEach(function(x){item({st:'erro',t:'O Yoda retornou erro',d:x.t});});
      if(!fase.erro)say(ru.length?'Comandos enviados, mas o Yoda retornou erro. Confira abaixo.':'Comandos enviados. Espere o equipamento voltar e inicie a análise de novo para conferir a gerência.',ru.length?1:0);
    }
    try{await volta();}catch(e){}rodando=false;trava(false);}
}
async function coletar(){
  var c;
  try{c=coleta();if(colSin)c.t+='\n## CONSULTAR SINAL NAO RECONHECIDO\n'+colSin;if(colTag)c.t+='\n## ETIQUETAS DO YODA\n'+colTag;if(colProb)c.t+='\n## PROBLEMAS DO AGENDAMENTO\n'+colProb;if(colDis)c.t+='\n## DISPOSITIVOS CONECTADOS\n'+colDis;if(colCan)c.t+='\n## OTIMIZAR CANAL COM ERRO\n'+colCan;if(jGer)c.t+='\n## ULTIMA FALHA DE GERENCIA\n'+jGer;}catch(e){say('Erro ao coletar: '+e.message,1);return;}
  try{await navigator.clipboard.writeText(c.t);say('Tela copiada ('+c.t.length+' caracteres)'+(c.jan?'.':', mas não achei nenhuma janela aberta.')+' Confira se não sobrou dado de cliente antes de enviar.');}
  catch(e){say('O navegador bloqueou a cópia. Clique de novo em Coletar tela.',1);}
}
say('');
abre((function(){try{return localStorage.getItem(LA)==='R'?'R':'A';}catch(e){return 'A';}})());
buscaBase();doFavorito();
(async function(){
  var u=protocolo();
  while(vivo){
    await wait(2000);if(!vivo)return;
    var a=protocolo();
    if(a&&u&&a!==u&&!rodando){if(!/ e$/.test(s.className))say('');zera();}
    if(a&&!(rodando&&a!==u))u=a;
    if(aba==='R'&&!p.classList.contains('min')){if(agP!==a){agP=a;agB=null;}pintaAg();}
  }
})();
})();
