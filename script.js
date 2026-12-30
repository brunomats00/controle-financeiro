const $=id=>document.getElementById(id), R=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const mem={};
const get=k=>{try{return JSON.parse(localStorage.getItem(k))??mem[k]}catch{return mem[k]}};
const put=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let key,db;
const hoje=new Date(), iso=new Date(hoje-hoje.getTimezoneOffset()*6e4).toISOString().slice(0,10);
$('mes').value=iso.slice(0,7);$('data').value=iso;
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
$('fl').onsubmit=async e=>{e.preventDefault();
const u=$('user').value.trim().toLowerCase(),novo=e.submitter?.value==='new',users=get('fin-users')||{},h=await hash(u+'|'+$('pass').value);
if(novo){if(users[u])return $('msg').textContent='Esse perfil já existe. Clique em Entrar.';users[u]=h;put('fin-users',users)}
else if(users[u]!==h)return $('msg').textContent='Usuário ou senha incorretos. Se é o primeiro acesso, clique em Criar perfil.';
abrir('fin-'+u)};
function abrir(k){key=k;db=get(key)||{tx:[],cats:['Alimentação','Moradia','Transporte','Saúde','Lazer','Salário','Outros'],metas:[]};
$('login').hidden=true;$('app').hidden=false;$('fl').reset();$('msg').textContent='';draw()};
$('sair').onclick=()=>{sairNuvem?.();$('app').hidden=true;$('login').hidden=false;db=key=null};
function el(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function btn(t,f){const b=el('button',t);b.type='button';b.onclick=f;return b}
function bar(p){const d=el('div',null,'bar'),i=el('i');i.style.width=Math.min(100,p)+'%';d.append(i);return d}
function row(...n){const d=el('div',null,'row');d.append(...n);return d}
const ico=c=>({'Alimentação':'🛒','Moradia':'🏠','Transporte':'🚗','Saúde':'💊','Lazer':'🎮','Salário':'💼'}[c]||'💰');
function anel(g,t,sub){const a=el('div',null,'anel');a.style.setProperty('--g',g);a.append(el('b',t),el('small',sub));return a}
function save(){put(key,db);draw()}
function draw(){
const tx=db.tx.filter(t=>t.data.startsWith($('mes').value)).sort((a,b)=>b.data.localeCompare(a.data));
const soma=k=>tx.filter(t=>t.tipo===k).reduce((s,t)=>s+t.v,0),r=soma('r'),d=soma('d');
$('saldo').textContent=R(r-d);$('saldo').className='saldo '+(r<d?'neg':'pos');
$('totais').textContent='Receitas: '+R(r)+'. Despesas: '+R(d)+'.';
$('cat').replaceChildren(...db.cats.map(c=>el('option',c)));
const [ano,mm]=$('mes').value.split('-').map(Number);
const ms=[5,4,3,2,1,0].map(n=>{const x=new Date(ano,mm-1-n,1),k=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'),t=db.tx.filter(y=>y.data.startsWith(k));
return{n:x.toLocaleString('pt-BR',{month:'short'}).replace('.',''),v:['r','d'].map(q=>t.filter(y=>y.tipo===q).reduce((a,y)=>a+y.v,0))}});
const max=Math.max(1,...ms.flatMap(m=>m.v));
$('meses').replaceChildren(...ms.map(m=>{const c=el('div'),p=el('div',null,'par');m.v.forEach(v=>{const i=el('i');i.style.height=v/max*100+'%';i.title=R(v);p.append(i)});c.append(p,el('small',m.n));return c}));
const g={};tx.filter(t=>t.tipo==='d').forEach(t=>g[t.cat]=(g[t.cat]||0)+t.v);
const cores=['#ff7a00','#c96f1c','#a98260','#77716c','#4a4a50','#ffb57a'];let acc=0;
const ord=Object.entries(g).sort((a,b)=>b[1]-a[1]);
const fatias=ord.map(([c,v],n)=>{const de=acc;acc+=v/d*100;return cores[n%6]+' '+de+'% '+acc+'%'});
$('graf').replaceChildren(...(d?[anel(fatias.join(','),R(d),'total do mês'),...ord.map(([c,v],n)=>{const l=el('span',ico(c)+' '+c);l.style.borderLeft='4px solid '+cores[n%6];l.style.paddingLeft='8px';return row(l,el('span',R(v)+' ('+Math.round(v/d*100)+'%)'))})]:[el('p','Adicione uma despesa neste mês para ver o gráfico.','mut')]));
$('lista').replaceChildren(...tx.map(t=>{const s=el('span',null,'esq'),n=el('span');n.append(el('b',t.desc),el('br'),el('small',t.data.split('-').reverse().join('/')+', '+t.cat));s.append(el('span',ico(t.cat),'ico'),n);
const a=el('span');a.append(el('span',(t.tipo==='d'?'- ':'+ ')+R(t.v)+' ',t.tipo==='d'?'neg':'pos'),btn('Excluir',()=>{db.tx=db.tx.filter(x=>x!==t);save()}));return row(s,a)}));
if(!tx.length)$('lista').append(el('p','Nenhum lançamento neste mês.','mut'));
$('metas').replaceChildren(...db.metas.map(m=>{const i=el('input');i.type='number';i.step='0.01';i.placeholder='Guardar (R$)';i.setAttribute('aria-label','Valor a guardar');
const a=el('span');a.append(i,' ',btn('Guardar',()=>{const v=+i.value;if(v){m.s=Math.max(0,m.s+v);save()}}),' ',btn('Excluir',()=>{db.metas=db.metas.filter(x=>x!==m);save()}));
const p=Math.round(m.s/m.a*100);return row(el('b',m.n),anel('var(--ac) 0 '+p+'%,var(--line) 0',p+'%','da meta'),el('span',R(m.s)+' de '+R(m.a)+' ('+Math.round(m.s/m.a*100)+'%)'),bar(m.s/m.a*100),a)}));
$('cats').replaceChildren(...db.cats.map(c=>row(el('span',c),btn('Excluir',()=>{if(db.cats.length>1){db.cats=db.cats.filter(x=>x!==c);save()}}))));
}
$('mes').onchange=draw;
$('ft').onsubmit=e=>{e.preventDefault();db.tx.push({tipo:$('tipo').value,desc:$('desc').value.trim(),v:+$('valor').value,data:$('data').value,cat:$('cat').value});
const c=$('cat').value;$('mes').value=$('data').value.slice(0,7);$('desc').value=$('valor').value='';save();$('cat').value=c};
$('fm').onsubmit=e=>{e.preventDefault();db.metas.push({n:$('mn').value.trim(),a:+$('ma').value,s:0});e.target.reset();save()};
$('fc').onsubmit=e=>{e.preventDefault();const c=$('cn').value.trim();if(c&&!db.cats.includes(c))db.cats.push(c);e.target.reset();save()};

// Login com Google e GitHub: cole aqui o firebaseConfig do seu projeto
const FIREBASE=null;
let sairNuvem;
if(FIREBASE)(async()=>{const u='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const {initializeApp}=await import(u+'app.js'),A=await import(u+'auth.js'),auth=A.getAuth(initializeApp(FIREBASE));
for(const [id,P] of [['google',A.GoogleAuthProvider],['github',A.GithubAuthProvider]])$(id).onclick=async()=>{try{const r=await A.signInWithPopup(auth,new P());abrir('fin-uid-'+r.user.uid)}catch(e){$('msg').textContent='Não foi possível entrar: '+e.code}};
sairNuvem=()=>A.signOut(auth);$('social').hidden=false})();
