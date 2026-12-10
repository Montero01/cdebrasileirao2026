import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parseHTML} from '/workspace/work/academy-icons-qa/node_modules/linkedom/esm/index.js';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=[...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
function boot({employee=false,cards=[],player='Ana Silva'}={}){
 const {window}=parseHTML(source),{document}=window;
 Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,get(){return this._v??this.querySelector('option')?.value??'';},set(v){this._v=String(v);}});
 const state={tables:{profiles:[{id:'actor',full_name:employee?'Colaborador':'Rodrigo F. L. Campos',role:employee?'employee':'supervisor',email:'qa@example.invalid'}],brasileirao_editions:[{id:'a',name:'Edição A',rounds:3,format:'points',created_at:'2026-12-01'},{id:'b',name:'Edição B',rounds:3,format:'points',created_at:'2026-11-01'}],brasileirao_teams:[{id:'team-a',edition_id:'a',name:'Time A',players:[player]},{id:'team-b',edition_id:'b',name:'Time B',players:['Bruno']}],brasileirao_cards:structuredClone(cards),brasileirao_scores:[],brasileirao_champions:[]},calls:[],writeError:null,readError:null,holdWrite:null,holdEdition:null,holdRead:null};
 const db={auth:{getSession:async()=>({data:{session:null}}),signOut:async()=>{}},from(table){const q={action:'read',filters:[],orders:[],a:0,b:999,one:false,payload:null,select(){return this;},eq(k,v){this.filters.push([k,v]);return this;},order(k,options={}){this.orders.push([k,options.ascending!==false]);return this;},range(a,b){this.a=a;this.b=b;return this;},single(){this.one=true;return this;},upsert(payload){this.action='write';this.payload=structuredClone(payload);return this;},async then(resolve,reject){try{state.calls.push({table,action:this.action,payload:this.payload,range:[this.a,this.b]});if(this.action==='write'){
 if(state.holdWrite)await state.holdWrite;
 if(state.writeError)return resolve({data:null,error:state.writeError});
 const keys=table==='brasileirao_cards'?['edition_id','team_id','round','player','criterion']:['edition_id','team_id','round','criterion'];const rows=state.tables[table],old=rows.find(r=>keys.every(k=>r[k]===this.payload[k]));const saved={...old,...this.payload};if(old)Object.assign(old,saved);else rows.push(saved);return resolve({data:structuredClone(saved),error:null});
 }
 const edition=this.filters.find(([k])=>k==='edition_id')?.[1];if(state.holdRead&&edition===state.holdEdition)await state.holdRead;
 if(state.readError===table)return resolve({data:null,error:{message:'Falha de leitura'}});
 let rows=structuredClone(state.tables[table]||[]).filter(r=>this.filters.every(([k,v])=>r[k]===v));
 rows.sort((a,b)=>{for(const[k,asc]of this.orders){const c=String(a[k]).localeCompare(String(b[k]));if(c)return asc?c:-c;}return 0;});rows=rows.slice(this.a,this.b+1);
 return resolve({data:this.one?rows[0]??null:rows,error:null});
 }catch(e){return reject(e);}}};return q;}};
 const runtime=vm.createContext({window,document,supabase:{createClient:()=>db},console,confirm:()=>true,location:{reload(){}},setTimeout:(fn,ms)=>ms===2500?(fn(),0):setTimeout(fn,ms),clearTimeout});
 vm.runInContext(script,runtime);const run=code=>vm.runInContext(code,runtime),tick=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setTimeout(r,0));};
 return{window,document,state,run,tick,player,async start(){await run("checkProfile({id:'actor',email:'qa@example.invalid'})");run("openScoreModal('team-a',1)");},snapshot(){return JSON.parse(run('JSON.stringify({currentEdition,teamsData,scoresData,cardsData,cardsRaw,editionDataFresh,scoreWritePending})'));}};
}
const writes=t=>t.state.calls.filter(c=>c.action==='write');
let t=boot();await t.start();assert(t.run('isSupervisor'),'Rodrigo reconhecido como supervisor');
await t.run("updateCard('Ana Silva','yellow',1)");assert.equal(t.snapshot().cardsRaw[0].count,1);assert(t.document.querySelector('#scoreSaveStatus').textContent.includes('Cartão salvo'));
await t.run("loadEditionData('a')");t.run("openScoreModal('team-a',1)");assert.equal(t.snapshot().cardsData['team-a-1-Ana Silva-yellow'],1,'Cartão permanece depois de recarregar');
await t.run("updateCard('Ana Silva','red',1)");await t.run("updateCard('Ana Silva','yellow',-1)");assert.equal(t.snapshot().cardsData['team-a-1-Ana Silva-yellow'],0);assert.equal(t.run("getTeamCards('team-a').red"),1);
// Nenhum incremento é anunciado ou exibido quando o banco rejeita o lançamento.
t=boot();await t.start();t.state.writeError={code:'23514',message:'Regra do banco recusou o cartão'};await t.run("updateCard('Ana Silva','yellow',1)");assert.equal(t.snapshot().cardsRaw.length,0);assert.equal(t.document.querySelector('#playerCardList .card-count').textContent,'0');assert(t.document.querySelector('#scoreSaveStatus').textContent.includes('não confirmado'));assert(!t.snapshot().scoreWritePending);assert(!t.document.querySelector('#editionSelector').disabled);
await t.run("updateScore('performance',1)");assert.equal(t.document.querySelector('#scorePerformance').textContent,'0');assert.equal(Object.keys(t.snapshot().scoresData).length,0);
// Durante o envio, outros cliques não gravam com o mesmo valor antigo.
t=boot();await t.start();let release;t.state.holdWrite=new Promise(r=>release=r);const first=t.run("updateCard('Ana Silva','yellow',1)");await t.tick();await t.run("updateCard('Ana Silva','yellow',1)");await t.run("updateCard('Ana Silva','red',1)");assert.equal(writes(t).length,1);assert.equal(t.snapshot().cardsRaw.length,0,'Aguarda confirmação antes de exibir');assert(t.document.querySelector('#editionSelector').disabled);t.run("closeModal('scoreModal')");assert(t.document.querySelector('#scoreModal').classList.contains('open'));release();await first;assert.equal(t.snapshot().cardsRaw[0].count,1);
// Falha de atualização preserva os cartões confirmados e impede editar base incompleta.
t.state.holdWrite=null;t.state.readError='brasileirao_cards';await t.run("loadEditionData('a')");assert.equal(t.snapshot().cardsRaw[0].count,1);assert.equal(t.snapshot().teamsData.length,1);assert(!t.snapshot().editionDataFresh);assert(t.document.querySelector('#dataStatus').textContent.includes('mantidos'));const n=writes(t).length;await t.run("updateCard('Ana Silva','yellow',1)");assert.equal(writes(t).length,n);t.state.readError=null;await t.run("loadEditionData('a')");assert(t.snapshot().editionDataFresh);
// Atualizar mantém a edição escolhida; falhas no catálogo não apagam registros locais.
t=boot();await t.start();await t.run("loadEditionData('b')");await t.run('loadAllData()');assert.equal(t.snapshot().currentEdition.id,'b');t.state.readError='brasileirao_editions';await t.run('loadAllData()');assert.equal(t.snapshot().currentEdition.id,'b');assert.equal(t.snapshot().teamsData[0].id,'team-b');assert(!t.document.querySelector('#btnRefreshData').disabled);
// Mais de 1.000 registros são paginados, sem sumir cartões ao consultar uma edição maior.
const many=Array.from({length:1501},(_,i)=>({edition_id:'a',team_id:'team-a',round:1,player:'P'+i,criterion:'yellow',count:1}));t=boot({cards:many});await t.start();assert.equal(t.snapshot().cardsRaw.length,1501);assert.equal(t.run("getTeamCards('team-a').yellow"),1501);assert.equal(t.state.calls.filter(c=>c.table==='brasileirao_cards'&&c.action==='read').length,4);
// Uma resposta da edição anterior não substitui os dados da edição escolhida depois.
t=boot();await t.start();let releaseRead;t.state.holdEdition='b';t.state.holdRead=new Promise(r=>releaseRead=r);const old=t.run("loadEditionData('b')");await t.tick();await t.run("loadEditionData('a')");releaseRead();await old;assert.equal(t.snapshot().currentEdition.id,'a');assert.equal(t.snapshot().teamsData[0].id,'team-a');assert(t.snapshot().editionDataFresh);
// Histórico antigo é mantido e exibido sem converter critérios em cores.
t=boot({cards:[{edition_id:'a',team_id:'team-a',round:1,player:'Jogador anterior',criterion:'assiduidade',count:2}]});await t.start();assert(t.document.querySelector('#playerCardList').textContent.includes('Registros anteriores preservados'));assert(t.document.querySelector('#playerCardList').textContent.includes('Assiduidade: 2'));assert.equal(t.run("getTeamCards('team-a').yellow"),0);
// Nomes com aspas funcionam sem inserir código nos manipuladores dos botões.
const name='Ana "Joana" d\'Ávila';t=boot({player:name});await t.start();const plus=t.document.querySelector('[data-card-type="yellow"][data-delta="1"]');plus.dispatchEvent(new t.window.Event('click'));await t.tick();assert.equal(writes(t)[0].payload.player,name);
t=boot({employee:true});await t.start();await t.run("updateCard('Ana Silva','yellow',1)");await t.run("updateScore('performance',1)");assert.equal(writes(t).length,0,'Colaborador comum continua sem editor');
console.log('Brasileirão PASS: Rodrigo, amarelos/vermelhos, persistência/releitura, falhas sem falso sucesso, pontuação, cliques concorrentes, leitura parcial, paginação, troca de edição, histórico, nomes e acesso.');
