/* Admin console (v26). script.js ke globals (A, DB, esc, rs, dt, say, STATUS, SERVICES, ROLE, CLOUD, CFG) use hota hai. */
(async()=>{
if(page!=='admin2')return;
const me=await A.me().catch(()=>null);
if(!me||me.role!=='admin')return void(location.href='login.html?admin=1');
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const SL=['Payment Check','Documents Pending','Submitted','In Review','Sent to Provider','Completed','Rejected'];
const ROLES=['customer','retailer','distributor','superdistributor'];
const NAV=[['Overview'],['dash','Dashboard','fa-gauge'],['Operations'],['apps','Applications','fa-file-lines'],['trk','Status & Ack No.','fa-location-crosshairs'],['pay','Payments & Requests','fa-indian-rupee-sign'],['People'],['usr','Users & Partners','fa-users'],['led','Wallet Ledger','fa-wallet'],['Business'],['rep','Reports & Export','fa-chart-line'],['fee','Service Pricing','fa-tags'],['set','Settings & Backup','fa-gear']];
const TT={dash:'Dashboard',apps:'Applications',trk:'Status & Acknowledgement',pay:'Payments & Requests',usr:'Users & Partners',led:'Wallet Ledger',rep:'Reports & Export',fee:'Service Pricing',set:'Settings & Backup'};
let tab='dash',U=[],P=[],T=[],X=[],cur=null,curU=null,F={q:'',st:'',sv:'',from:'',to:'',uq:'',ur:'',lq:''};
const $v=$('#view');
$('#adm').textContent=me.name||'Admin';
$('#mode').className='chip '+(CLOUD?'ok':'warn');$('#mode').innerHTML=CLOUD?'<i class="fa-solid fa-cloud"></i> Online':'<i class="fa-solid fa-database"></i> Demo (is browser ka data)';
$('#nav').innerHTML=NAV.map(n=>n.length===1?`<h6>${n[0].toUpperCase()}</h6>`:`<button data-t="${n[0]}"><i class="fa-solid ${n[2]}"></i> ${n[1]}${n[0]==='pay'?' <span class="nb" id="nb"></span>':''}</button>`).join('');
const toast=(t,err)=>{const e=$('#toast');e.textContent=t;e.className='toast show'+(err?' err':'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',2600)};
const safe=async(f,okm)=>{try{await f();if(okm)toast(okm)}catch(e){toast('Error: '+(e.message||e),1)}await load()};
const pl=x=>`<span class="pl s-${String(x).replace(/\W/g,'')}">${esc(x)}</span>`;
const nm=id=>{const x=U.find(y=>y.id===id);return x?esc(x.name)+' <small>('+esc(x.email)+')</small>':'-'};
const amt=a=>a.pay?a.pay.amt:a.fee||0;
const isI=v=>v&&((v.data&&v.data.startsWith('data:image'))||(v.path&&/\.(jpe?g|png|webp|gif)$/i.test(v.path)));
const day=d=>new Date(d).toISOString().slice(0,10);
const table=(h,rows,empty='Kuch nahi mila.')=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${h.length}" class="empty">${empty}</td></tr>`}</tbody></table>`;
const csv=(name,rows)=>{const t=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download=name;a.click()};
const balOf=id=>X.filter(t=>t.uid===id).reduce((s,t)=>s+(t.type==='credit'?+t.amount:-t.amount),0);
const kc=(l,v,i,c,t,go)=>`<div class="kc"${go?` data-go="${go}"`:''} style="--c:${c};--t:${t}"><i class="fa-solid ${i}"></i><div><b>${v}</b><small>${l}</small></div></div>`;

async function load(){[U,P,T,X]=await Promise.all([A.allUsers(),A.allApps(),A.allTopups(),A.allTxns().catch(()=>[])]);
  const pv=P.filter(a=>a.status==='Payment Check').length,pp=U.filter(x=>x.planStatus==='pending').length,tp=T.filter(t=>t.status==='pending').length;
  $('#nb').textContent=pv+pp+tp||'';
  const need=[];if(pv)need.push(pv+' application payment verify karni hai');if(pp)need.push(pp+' partner request pending');if(tp)need.push(tp+' wallet top-up pending');
  const dp=P.filter(a=>a.pend).length;if(dp)need.push(dp+' application me documents baaki');
  $('#alert').innerHTML=need.length?`<div class="al"><i class="fa-solid fa-bell"></i> <b>Dhyan dein:</b> ${need.join(' &middot; ')}</div>`:'';
  render();if(cur&&$('#vm').classList.contains('show'))showApp(cur,1);if(curU&&$('#vm').classList.contains('show')&&$('#vm').dataset.k==='u')showUser(curU,1)}

/* ---------- views ---------- */
const V={};
V.dash=()=>{const now=new Date(),cus=U.filter(x=>x.role!=='admin'),part=cus.filter(x=>x.role!=='customer'),live=P.filter(a=>a.status!=='Rejected'),rev=live.reduce((t,a)=>t+amt(a),0),
  td=P.filter(a=>day(a.date)===day(now)).length,open=P.filter(a=>!['Completed','Rejected'].includes(a.status)).length,float=X.reduce((s,t)=>s+(t.type==='credit'?+t.amount:-t.amount),0),
  mo=live.filter(a=>{const d=new Date(a.date);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()}).reduce((t,a)=>t+amt(a),0);
  const days=[...Array(7)].map((_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return[d.toLocaleDateString('en-IN',{weekday:'short'}),P.filter(a=>day(a.date)===day(d)).length]}),mx=Math.max(1,...days.map(d=>d[1]));
  const byS=SL.map(s=>[s,P.filter(a=>a.status===s).length]),mS=Math.max(1,...byS.map(x=>x[1]));
  const sv=[...new Set([...SERVICES,...P.map(a=>a.service)])].map(s=>[s,P.filter(a=>a.service===s).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),mV=Math.max(1,...sv.map(x=>x[1]));
  return `<div class="kp">${kc('Total users',cus.length,'fa-users','#2563eb','#e8f0ff','usr')+kc('Partners / Resellers',part.length,'fa-store','#7c3aed','#f1eaff','usr')+kc('Applications',P.length,'fa-file-lines','#0d9488','#e0f7f4','apps')+kc('Aaj ki applications',td,'fa-calendar-day','#ea580c','#fff1e6','apps')+kc('Open / pending',open,'fa-hourglass-half','#d97706','#fef3c7','apps')+kc('Completed',P.filter(a=>a.status==='Completed').length,'fa-circle-check','#16a34a','#dcfce7','apps')+kc('Total revenue',rs(rev),'fa-indian-rupee-sign','#16a34a','#eaf8ef','rep')+kc('Is mahine ki kamai',rs(mo),'fa-chart-line','#2563eb','#e8f0ff','rep')+kc('Wallet float (users ka paisa)',rs(float),'fa-wallet','#dc2626','#fdecec','led')}</div>
  <div class="g2"><div class="card"><h2>Pichhle 7 din ki applications</h2><div class="bars">${days.map(d=>`<div><b>${d[1]}</b><i style="height:${d[1]/mx*100}%"></i>${d[0]}</div>`).join('')}</div></div>
  <div class="card"><h2>Status breakdown</h2><div class="hb">${byS.map(([s,n])=>`<div><span>${s}</span><i style="--w:${n/mS*100}%"></i><b>${n}</b></div>`).join('')}</div></div></div>
  <div class="g2"><div class="card"><h2>Latest applications <small><a href="#" data-go="apps">Sab dekhein</a></small></h2>${appTable(P.slice(0,8))}</div>
  <div class="card"><h2>Service wise</h2><div class="hb">${sv.map(([s,n])=>`<div><span>${esc(s)}</span><i style="--w:${n/mV*100}%;--c:#7c3aed"></i><b>${n}</b></div>`).join('')||'<p class="empty">Abhi koi application nahi.</p>'}</div></div></div>`};

const appRow=a=>`<tr><td><b>${esc(a.id)}</b><br><small>${dt(a.date)}</small></td><td>${esc(a.service)}</td><td>${esc(a.name)}<br><small>${esc(a.mobile||'')}</small></td><td>${a.pay?`UPI ${rs(a.pay.amt)}<br><small>UTR ${esc(a.pay.utr)}</small>`:a.fee?`Wallet ${rs(a.fee)}`:'Free'}</td><td>${a.ack?esc(a.ack):'<small>-</small>'}</td><td>${Object.keys(a.docs||{}).length}${a.pend?' '+pl('Pend'):''}</td><td>${pl(a.status)}</td><td><button class="btn sm pri" data-v="${esc(a.id)}">View</button></td></tr>`;
const AH=['ID','Service','Applicant','Payment','Ack No.','Docs','Status',''];
const appTable=l=>table(AH,l.map(appRow),'Koi application nahi mili.');
const filt=()=>P.filter(a=>(!F.st||(F.st==='_p'?a.pend:a.status===F.st))&&(!F.sv||a.service===F.sv)&&(!F.from||day(a.date)>=F.from)&&(!F.to||day(a.date)<=F.to)&&(!F.q||[a.id,a.name,a.mobile,a.email,a.service,a.ack,a.aadhaar,a.pay&&a.pay.utr,...Object.values(a.fields||{})].join(' ').toLowerCase().includes(F.q.toLowerCase())));
V.apps=()=>{const l=filt();return `<div class="card"><div class="tools"><input type="search" id="fq" value="${esc(F.q)}" placeholder="Search: ID, naam, mobile, Aadhaar, UTR, ack no."><select id="fst"><option value="">Saare status</option><option value="_p"${F.st==='_p'?' selected':''}>Docs pending</option>${SL.map(s=>`<option${F.st===s?' selected':''}>${s}</option>`).join('')}</select><select id="fsv"><option value="">Saari services</option>${SERVICES.map(s=>`<option${F.sv===s?' selected':''}>${s}</option>`).join('')}</select><input type="date" id="ffr" value="${F.from}" title="From"><input type="date" id="fto" value="${F.to}" title="To"><button class="btn sm" id="fclr">Clear</button><button class="btn sm pri" id="fexp"><i class="fa-solid fa-file-csv"></i> Export (${l.length})</button></div>${appTable(l)}</div>`};

V.trk=()=>{const l=P.filter(a=>a.status!=='Rejected');const lk=location.origin+location.pathname.replace(/[^/]*$/,'')+'track.html';
  return `<div class="card"><h2><i class="fa-solid fa-link"></i> Public status page</h2><p class="mu" style="margin-bottom:8px">Koi bhi apna Acknowledgement No., Application ID ya Aadhaar daalkar status dekh sakta hai (sirf status dikhta hai). Yahan se har application ka Ack No. aur customer ko dikhne wala update likhein.</p><div class="tools"><input class="grow" readonly value="${esc(lk)}" id="tlk"><button class="btn sm pri" data-copy="tlk">Copy link</button><a class="btn sm" href="track.html" target="_blank">Open</a></div></div>
  <div class="card"><h2>Acknowledgement numbers <small>${l.length} applications</small></h2>${table(['ID','Applicant','Service','Status','Ack No.','Customer ko update (remark)',''],l.map(a=>`<tr><td><b>${esc(a.id)}</b></td><td>${esc(a.name)}<br><small>${esc(a.mobile||'')}</small></td><td>${esc(a.service)}</td><td>${pl(a.status)}</td><td><input data-ack="${esc(a.id)}" value="${esc(a.ack||'')}" placeholder="Ack no." style="width:130px;padding:6px 8px;border:1px solid #cfd8ee;border-radius:8px"></td><td><input data-rem="${esc(a.id)}" value="${esc(a.remark||'')}" placeholder="e.g. PAN print ho raha hai" style="width:100%;min-width:180px;padding:6px 8px;border:1px solid #cfd8ee;border-radius:8px"></td><td><button class="btn sm pri" data-trs="${esc(a.id)}">Save</button></td></tr>`),'Abhi koi application nahi.')}</div>`};

V.pay=()=>{const pv=P.filter(a=>a.status==='Payment Check'),pp=U.filter(x=>x.planStatus==='pending');
  return `<div class="card"><h2>Application payments (UPI) verify</h2>${table(['ID','User','Amount','UTR',''],pv.map(a=>`<tr><td>${esc(a.id)}</td><td>${nm(a.uid)}</td><td>${rs(a.pay&&a.pay.amt)}</td><td>${esc(a.pay&&a.pay.utr)}</td><td><button class="btn sm ok2" data-ok="${esc(a.id)}">Payment mila</button> <button class="btn sm dng" data-no="${esc(a.id)}">Reject</button></td></tr>`),'Koi application payment check ke liye nahi.')}</div>
  <div class="card"><h2>Partner / reseller activation requests</h2>${table(['User','Plan','UTR',''],pp.map(x=>`<tr><td>${esc(x.name)}<br><small>${esc(x.email)}</small></td><td>${esc(ROLE[x.reqRole]||x.reqRole)}</td><td>${esc(x.planUtr)}</td><td><button class="btn sm" data-u="${esc(x.id)}">View ID</button> <button class="btn sm ok2" data-pa="${esc(x.id)}">Approve</button> <button class="btn sm dng" data-pr="${esc(x.id)}">Reject</button></td></tr>`),'Koi partner request nahi.')}</div>
  <div class="card"><h2>Wallet top-up requests</h2>${table(['Date','User','Amount','UTR',''],T.map(t=>`<tr><td>${dt(t.date)}</td><td>${nm(t.uid)}</td><td>${rs(t.amount)}</td><td>${esc(t.utr)}</td><td>${t.status==='pending'?`<button class="btn sm ok2" data-ap="${t.id}">Approve</button> <button class="btn sm dng" data-rj="${t.id}">Reject</button>`:pl(t.status)}</td></tr>`),'Koi top-up request nahi.')}</div>`};

const userRows=()=>U.filter(x=>x.role!=='admin'&&(!F.ur||x.role===F.ur||(F.ur==='_b'&&x.blocked))&&(!F.uq||[x.name,x.email,x.mobile,x.code].join(' ').toLowerCase().includes(F.uq.toLowerCase())));
V.usr=()=>{const l=userRows();return `<div class="card"><h2><i class="fa-solid fa-user-plus"></i> Naya user / reseller banayein</h2><form class="fm" id="nu"><div><label>Full name</label><input id="nuN" required></div><div><label>Email</label><input id="nuE" type="email" required></div><div><label>Mobile</label><input id="nuM" inputmode="numeric" maxlength="10"></div><div><label>Password (min 6)</label><input id="nuP" required minlength="6"></div><div><label>Account type</label><select id="nuR"><option value="customer">Customer</option><option value="retailer" selected>Retailer</option><option value="distributor">Distributor</option><option value="superdistributor">Super Distributor</option></select></div><div style="align-self:end"><button class="btn pri">Create account</button></div></form><p class="mu" style="margin-top:6px">${CLOUD?'Online mode me user register page se banta hai; yahan se sirf role/block manage hota hai.':'Isse reseller ki ID turant active ho jati hai (payment verify ki zarurat nahi).'}</p></div>
  <div class="card"><div class="tools"><input type="search" id="uq" value="${esc(F.uq)}" placeholder="Search naam, email, mobile, code"><select id="ur"><option value="">Sab type</option>${ROLES.map(r=>`<option value="${r}"${F.ur===r?' selected':''}>${ROLE[r]}</option>`).join('')}<option value="_b"${F.ur==='_b'?' selected':''}>Blocked</option></select><button class="btn sm pri" id="uexp"><i class="fa-solid fa-file-csv"></i> Export</button></div>
  ${table(['Name','Email / Mobile','Type','Code / Ref','Wallet','Apps','Joined','Status',''],l.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.email)}<br><small>${esc(x.mobile||'')}</small></td><td>${esc(ROLE[x.role]||x.role)}</td><td>${esc(x.code)}${x.refBy?'<br><small>Ref: '+esc(x.refBy)+'</small>':''}</td><td>${rs(balOf(x.id))}</td><td>${P.filter(a=>a.uid===x.id).length}</td><td>${dt(x.date)}</td><td>${x.blocked?pl('Blocked'):x.planStatus==='pending'?pl('pending'):pl('active')}</td><td><button class="btn sm pri" data-u="${esc(x.id)}">Manage</button></td></tr>`),'Koi user nahi mila.')}</div>`};

V.led=()=>{const l=X.filter(t=>!F.lq||[nmText(t.uid),t.note,t.ref].join(' ').toLowerCase().includes(F.lq.toLowerCase())),cr=l.filter(t=>t.type==='credit').reduce((s,t)=>s+ +t.amount,0),db=l.filter(t=>t.type==='debit').reduce((s,t)=>s+ +t.amount,0);
  return `<div class="kp">${kc('Total credit',rs(cr),'fa-arrow-down','#16a34a','#dcfce7')+kc('Total debit',rs(db),'fa-arrow-up','#dc2626','#fee2e2')+kc('Net float',rs(cr-db),'fa-wallet','#2563eb','#e8f0ff')}</div>
  <div class="card"><h2>Manual wallet adjust</h2><form class="fm" id="adj"><div><label>User email</label><input id="adjE" type="email" required></div><div><label>Amount (minus = kaatna)</label><input id="adjA" inputmode="numeric" required></div><div><label>Note</label><input id="adjN"></div><div style="align-self:end"><button class="btn pri">Apply</button></div></form></div>
  <div class="card"><div class="tools"><input type="search" id="lq" value="${esc(F.lq)}" placeholder="Search user / note / ref"><button class="btn sm pri" id="lexp"><i class="fa-solid fa-file-csv"></i> Export</button></div>${table(['Date','User','Details','Type','Amount'],l.slice(0,300).map(t=>`<tr><td>${dt(t.date)}</td><td>${nm(t.uid)}</td><td>${esc(t.note)}</td><td>${pl(t.type)}</td><td><b>${t.type==='credit'?'+':'-'}${rs(t.amount)}</b></td></tr>`),'Koi transaction nahi.')}</div>`};
const nmText=id=>{const x=U.find(y=>y.id===id);return x?x.name+' '+x.email:''};

V.rep=()=>{const live=P.filter(a=>a.status!=='Rejected'),svc=[...new Set(P.map(a=>a.service))];
  return `<div class="card"><h2>Export (CSV / Excel)</h2><div class="act" style="margin:0"><button class="btn pri sm" data-exp="apps"><i class="fa-solid fa-file-csv"></i> Applications</button><button class="btn pri sm" data-exp="users"><i class="fa-solid fa-file-csv"></i> Users</button><button class="btn pri sm" data-exp="txns"><i class="fa-solid fa-file-csv"></i> Wallet transactions</button></div></div>
  <div class="card"><h2>Service wise summary</h2>${table(['Service','Total','Completed','Rejected','Open','Revenue'],svc.map(s=>{const l=P.filter(a=>a.service===s);return `<tr><td>${esc(s)}</td><td>${l.length}</td><td>${l.filter(a=>a.status==='Completed').length}</td><td>${l.filter(a=>a.status==='Rejected').length}</td><td>${l.filter(a=>!['Completed','Rejected'].includes(a.status)).length}</td><td><b>${rs(l.filter(a=>a.status!=='Rejected').reduce((t,a)=>t+amt(a),0))}</b></td></tr>`}),'Abhi data nahi.')}</div>
  <div class="card"><h2>Mahine wise revenue</h2>${(()=>{const m={};live.forEach(a=>{const k=new Date(a.date).toLocaleDateString('en-IN',{month:'short',year:'numeric'});m[k]=m[k]||[0,0];m[k][0]++;m[k][1]+=amt(a)});return table(['Month','Applications','Revenue'],Object.entries(m).map(([k,v])=>`<tr><td>${k}</td><td>${v[0]}</td><td><b>${rs(v[1])}</b></td></tr>`),'Abhi data nahi.')})()}</div>`};

V.fee=async()=>{const f=await A.fees();const items=[...SERVICES,'Photo Crop','PAN Download'];
  return `<div class="card"><h2>Service pricing</h2><p class="mu" style="margin-bottom:8px">Yahan badla hua rate naye applications par lagega.</p>${table(['Service','Charge (₹)',''],items.map(s=>`<tr><td>${esc(s)}</td><td><input type="number" min="0" data-fee="${esc(s)}" value="${f[s]??0}" style="width:100px;padding:6px 8px;border:1px solid #cfd8ee;border-radius:8px"></td><td><button class="btn sm pri" data-fs="${esc(s)}">Save</button></td></tr>`))}</div>`};

V.set=()=>`<div class="g3"><div class="card"><h2><i class="fa-solid fa-key"></i> Admin password / email</h2><form class="fm" id="pw"><div class="w"><label>Admin email</label><input id="pwE" type="email" value="${esc(me.email)}" required></div><div class="w"><label>Naya password (min 6)</label><input id="pwP" type="password" minlength="6" ${CLOUD?'':'required'}></div><div class="w"><button class="btn pri">Update</button> <span class="mu" id="pwM"></span></div></form>${CLOUD?'<p class="mu" style="margin-top:6px">Online mode me sirf password badlega. Email Supabase Auth se badlein.</p>':''}</div>
  <div class="card"><h2><i class="fa-solid fa-link"></i> Important links</h2><div class="act" style="margin:0"><a class="btn sm" href="track.html" target="_blank">Public Track page</a><a class="btn sm" href="login.html" target="_blank">User login</a><a class="btn sm" href="register.html" target="_blank">Register page</a><a class="btn sm" href="index.html" target="_blank">Website</a></div></div></div>
  ${CLOUD?'':`<div class="card"><h2><i class="fa-solid fa-database"></i> Backup &amp; Restore (demo mode)</h2><p class="mu" style="margin-bottom:8px">Demo mode me sab data sirf is browser me rehta hai. Browser data clear karne ya dusre phone/computer par jaane se data nahi dikhega. Isliye regular backup lein, ya Supabase online mode chalu karein (config.js).</p><div class="act" style="margin:0"><button class="btn pri sm" id="bk"><i class="fa-solid fa-download"></i> Backup download</button><label class="btn sm"><i class="fa-solid fa-upload"></i> Restore<input type="file" id="rs" hidden accept=".json"></label></div></div>`}`;

function render(){const v=V[tab]();Promise.resolve(v).then(h=>{$v.innerHTML=h});$$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));$('#ttl').textContent=TT[tab];$('#sub').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
const go=t=>{tab=t;$('#sd').classList.remove('open');render();scrollTo(0,0)};

/* ---------- application modal ---------- */
function showApp(id,keep){const a=P.find(x=>x.id===id);if(!a)return;cur=id;if(keep&&document.activeElement&&$('#vm').contains(document.activeElement))return;
  const f=Object.entries(a.fields||{}).map(([k,v])=>`<div><small>${esc(k)}</small><b>${esc(v)||'-'}</b></div>`).join('');
  const d=Object.entries(a.docs||{}).map(([k,v])=>`<figure>${isI(v)?(v.data?`<img src="${v.data}" data-z="1" alt="">`:`<img data-lazy="${esc(v.path)}" data-z="1" alt="">`):'<div class="fi"><i class="fa-solid fa-file-pdf"></i></div>'}<figcaption><b>${esc(k)}</b><small>${esc(v.name)}</small>${v.data?`<a class="btn sm" href="${v.data}" download="${esc(v.name)}">Download</a>`:v.path?`<button class="btn sm" data-path="${esc(v.path)}">Open</button>`:'<small>File nahi mili</small>'}</figcaption></figure>`).join('')||'<p class="mu">Koi document upload nahi hua.</p>';
  $('#vm').dataset.k='a';
  $('#vb').innerHTML=`<div class="vh"><div><h2>${esc(a.id)} &middot; ${esc(a.service)}</h2><small class="mu">${new Date(a.date).toLocaleString()} &middot; Account: ${nm(a.uid)}</small></div><div>${pl(a.status)}</div></div>
  <h3>Applicant</h3><div class="kv"><div><small>Name</small><b>${esc(a.name)}</b></div><div><small>Mobile</small><b>${esc(a.mobile)}</b></div><div><small>Email</small><b>${esc(a.email)||'-'}</b></div>${f}</div>
  <h3>Payment</h3><div class="kv"><div><small>Mode</small><b>${a.pay?'UPI':a.fee?'Wallet':'Free'}</b></div><div><small>Amount</small><b>${rs(amt(a))}</b></div>${a.pay?`<div><small>UTR</small><b>${esc(a.pay.utr)}</b></div>`:''}</div>
  <h3>Documents ${a.pend?pl('Pend'):''}</h3><div class="dg">${d}</div>
  <h3>Tracking &amp; notes</h3><div class="fm"><div><label>Acknowledgement No.</label><input id="vack" value="${esc(a.ack||'')}"></div><div><label>Status</label><select id="vs">${SL.map(x=>`<option${x===a.status?' selected':''}>${x}</option>`).join('')}</select></div><div class="w"><label>Customer ko dikhne wala update</label><input id="vrem" value="${esc(a.remark||'')}" placeholder="e.g. Documents verify ho gaye"></div><div class="w"><label>Internal note (sirf admin)</label><textarea id="vnote" rows="2">${esc(a.notes||'')}</textarea></div></div>
  <div class="act"><button class="btn pri sm" id="vsave"><i class="fa-solid fa-floppy-disk"></i> Save</button><label class="btn sm"><input type="file" id="vd" hidden accept=".pdf,image/*">${a.result?'Replace':'Upload'} final PAN</label>${a.result?`<a class="btn sm" href="${a.result.data}" download="${esc(a.result.name)}">&#10004; ${esc(a.result.name)}</a>`:''}<button class="btn sm" id="vpr"><i class="fa-solid fa-print"></i> Print</button><button class="btn sm dng" id="vdel"><i class="fa-solid fa-trash"></i> Delete</button><button class="btn sm" id="vx" style="margin-left:auto">Close</button></div>`;
  $('#vm').classList.add('show');
  $$('#vb img[data-lazy]').forEach(async im=>{try{im.src=await A.docUrl(im.dataset.lazy)}catch(e){im.replaceWith(Object.assign(document.createElement('small'),{textContent:'Preview nahi khula, Open dabayein'}))}})}

/* ---------- user modal ---------- */
function showUser(id,keep){const x=U.find(u=>u.id===id);if(!x)return;curU=id;if(keep&&document.activeElement&&$('#vm').contains(document.activeElement))return;const ap=P.filter(a=>a.uid===id);
  $('#vm').dataset.k='u';
  $('#vb').innerHTML=`<div class="vh"><div><h2>${esc(x.name)}</h2><small class="mu">${esc(x.email)} &middot; ${esc(x.mobile||'-')}</small></div><div>${x.blocked?pl('Blocked'):pl('active')}</div></div>
  <div class="kv" style="margin-top:10px">${x.planStatus==='pending'?`<div><small>Partner request</small><b>Payment verification pending</b></div><div><small>Requested plan</small><b>${esc(ROLE[x.reqRole]||x.reqRole)}</b></div><div><small>Payment UTR</small><b>${esc(x.planUtr||'-')}</b></div>`:''}<div><small>Type</small><b>${esc(ROLE[x.role]||x.role)}</b></div><div><small>Referral code</small><b>${esc(x.code)}</b></div><div><small>Referred by</small><b>${esc(x.refBy||'-')}</b></div><div><small>Wallet</small><b>${rs(balOf(x.id))}</b></div><div><small>Applications</small><b>${ap.length}</b></div><div><small>Joined</small><b>${dt(x.date)}</b></div></div>
  <h3>Manage</h3><div class="fm"><div><label>Account type</label><select id="ur2">${ROLES.map(r=>`<option value="${r}"${x.role===r?' selected':''}>${ROLE[r]}</option>`).join('')}</select></div>${CLOUD?'':`<div><label>Naya password (reset)</label><input id="up2" placeholder="Khali = no change"></div>`}</div>
  <div class="act"><button class="btn pri sm" id="usave">Save</button><button class="btn sm ${x.blocked?'ok2':'dng'}" id="ublk">${x.blocked?'Unblock':'Block'} user</button><button class="btn sm" id="vx" style="margin-left:auto">Close</button></div>
  <h3>Is user ki applications</h3>${table(['ID','Service','Status','Date'],ap.map(a=>`<tr><td>${esc(a.id)}</td><td>${esc(a.service)}</td><td>${pl(a.status)}</td><td>${dt(a.date)}</td></tr>`),'Koi application nahi.')}`;
  $('#vm').classList.add('show')}

/* ---------- events ---------- */
$('#nav').onclick=e=>{const b=e.target.closest('[data-t]');if(b)go(b.dataset.t)};
$('#mb').onclick=()=>$('#sd').classList.toggle('open');$('#sdbg').onclick=()=>$('#sd').classList.remove('open');$('#out').onclick=logout;
$('#gq').onkeydown=e=>{if(e.key==='Enter'){F.q=e.target.value;go('apps')}};
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='fq'){F.q=t.value;const p=t.selectionStart;render();setTimeout(()=>{const n=$('#fq');if(n){n.focus();n.setSelectionRange(p,p)}},30)}
  if(t.id==='uq'||t.id==='lq'){F[t.id]=t.value;const id=t.id,p=t.selectionStart;render();setTimeout(()=>{const n=$('#'+id);if(n){n.focus();n.setSelectionRange(p,p)}},30)}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='fst'){F.st=t.value;render()}if(t.id==='fsv'){F.sv=t.value;render()}if(t.id==='ffr'){F.from=t.value;render()}if(t.id==='fto'){F.to=t.value;render()}if(t.id==='ur'){F.ur=t.value;render()}
  if(t.id==='vd'&&t.files[0]){const f=t.files[0];if(f.size>2*1024*1024)return toast('File 2 MB se chhoti ho.',1);safe(async()=>A.deliver(cur,{name:f.name,data:await rd(f)}),'Final PAN upload ho gaya')}
  if(t.id==='rs'&&t.files[0]){const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(!confirm('Purana data replace hoga. Pakka?'))return;Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v));toast('Restore ho gaya');setTimeout(()=>location.reload(),600)}catch{toast('File sahi nahi hai',1)}};r.readAsText(t.files[0])}});
const EXP={apps:()=>csv('applications.csv',[['ID','Date','Service','Name','Mobile','Email','Status','Ack No','Amount','Payment','UTR','Remark'],...P.map(a=>[a.id,day(a.date),a.service,a.name,a.mobile,a.email,a.status,a.ack,amt(a),a.pay?'UPI':a.fee?'Wallet':'Free',a.pay&&a.pay.utr,a.remark])]),
 users:()=>csv('users.csv',[['Name','Email','Mobile','Type','Code','Referred by','Wallet','Joined','Blocked'],...U.filter(x=>x.role!=='admin').map(x=>[x.name,x.email,x.mobile,ROLE[x.role]||x.role,x.code,x.refBy,balOf(x.id),day(x.date),x.blocked?'Yes':''])]),
 txns:()=>csv('wallet.csv',[['Date','User','Note','Type','Amount'],...X.map(t=>[day(t.date),nmText(t.uid),t.note,t.type,t.amount])])};
document.addEventListener('click',async e=>{const t=e.target,b=t.closest('button,a'),d=b?b.dataset:{};
  if(t.dataset&&t.dataset.z){$('#lbi').src=t.src;$('#lb').classList.add('show');return}
  if(t.closest('#lb')){$('#lb').classList.remove('show');return}
  const g=t.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go);return}
  if(!b)return;
  if(d.v)showApp(d.v);if(d.u)showUser(d.u);if(b.id==='vx')$('#vm').classList.remove('show');
  if(d.copy){const i=$('#'+d.copy);i.select();navigator.clipboard&&navigator.clipboard.writeText(i.value);toast('Link copy ho gaya')}
  if(b.id==='fclr'){F={...F,q:'',st:'',sv:'',from:'',to:''};render()}
  if(b.id==='fexp'){const l=filt();csv('applications.csv',[['ID','Date','Service','Name','Mobile','Status','Ack No','Amount'],...l.map(a=>[a.id,day(a.date),a.service,a.name,a.mobile,a.status,a.ack,amt(a)])])}
  if(b.id==='uexp')EXP.users();if(b.id==='lexp')EXP.txns();if(d.exp)EXP[d.exp]();
  if(b.id==='vsave'){const a=P.find(x=>x.id===cur),v=$('#vs').value;if(v==='Rejected'&&a.status!=='Rejected'&&!confirm('Reject karne par wallet fee wapas hogi. Pakka?'))return;
    safe(async()=>{await A.appUpdate(cur,{ack:$('#vack').value.trim(),remark:$('#vrem').value.trim(),notes:$('#vnote').value.trim()});if(v!==a.status)await A.setStatus(cur,v)},'Save ho gaya')}
  if(b.id==='vdel'&&confirm('Ye application delete ho jayegi. Pakka?'))safe(async()=>{await A.appDelete(cur);$('#vm').classList.remove('show')},'Delete ho gayi');
  if(b.id==='vpr'){const a=P.find(x=>x.id===cur),w=window.open('','_blank');w.document.write(`<title>${esc(a.id)}</title><body style="font-family:sans-serif;padding:20px"><h2>${esc(a.id)} - ${esc(a.service)}</h2><p>${new Date(a.date).toLocaleString()} | Status: ${esc(a.status)} | Ack: ${esc(a.ack||'-')}</p><table border="1" cellpadding="6" style="border-collapse:collapse"><tr><td>Name</td><td>${esc(a.name)}</td></tr><tr><td>Mobile</td><td>${esc(a.mobile)}</td></tr><tr><td>Email</td><td>${esc(a.email)}</td></tr>${Object.entries(a.fields||{}).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table><script>print()<\/script>`);w.document.close()}
  if(d.trs){const id=d.trs;safe(()=>A.appUpdate(id,{ack:$(`[data-ack="${id}"]`).value.trim(),remark:$(`[data-rem="${id}"]`).value.trim()}),'Save ho gaya')}
  if(d.ok)safe(()=>A.setStatus(d.ok,'In Review'),'Payment verify');if(d.no&&confirm('Reject karein?'))safe(()=>A.setStatus(d.no,'Rejected'));
  if(d.ap)safe(()=>A.approveTopup(isNaN(d.ap)?d.ap:+d.ap),'Wallet me paisa add');if(d.rj)safe(()=>A.rejectTopup(isNaN(d.rj)?d.rj:+d.rj));
  if(d.pa&&confirm('UTR check ho gaya? Approve se user partner ban jayega.'))safe(()=>A.approvePartner(d.pa),'Partner active');if(d.pr&&confirm('Reject karein?'))safe(()=>A.rejectPartner(d.pr));
  if(d.fs){const v=parseInt($(`[data-fee="${d.fs}"]`).value,10);if(isNaN(v)||v<0)return toast('Sahi amount likhein',1);safe(()=>A.setFee(d.fs,v),'Rate update ho gaya')}
  if(b.id==='usave'){const x=U.find(u=>u.id===curU),p={role:$('#ur2').value};if($('#up2')&&$('#up2').value.trim()){if($('#up2').value.trim().length<6)return toast('Password min 6 akshar',1);p.password=$('#up2').value.trim()}safe(()=>A.userUpdate(curU,p),'User update ho gaya')}
  if(b.id==='ublk'){const x=U.find(u=>u.id===curU);safe(()=>A.userUpdate(curU,{blocked:!x.blocked}),x.blocked?'Unblock ho gaya':'Block ho gaya')}
  if(b.id==='bk'){const o={};Object.keys(localStorage).filter(k=>k.startsWith('ds_')).forEach(k=>o[k]=localStorage.getItem(k));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='digitalpanseva-backup-'+day(Date.now())+'.json';a.click()}
  if(d.path){const w=window.open('','_blank');try{w.location=await A.docUrl(d.path)}catch(err){w.close();toast('Document nahi khul paya',1)}}});
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='adj'){e.preventDefault();safe(()=>A.adminCredit($('#adjE').value.trim().toLowerCase(),parseInt($('#adjA').value,10),$('#adjN').value.trim()),'Wallet update ho gaya');f.reset()}
  if(f.id==='nu'){e.preventDefault();const em=$('#nuE').value.trim().toLowerCase();if($('#nuM').value&&!/^[6-9]\d{9}$/.test($('#nuM').value))return toast('Sahi mobile likhein',1);
    safe(()=>A.userCreate({name:$('#nuN').value.trim(),email:em,mobile:$('#nuM').value.trim(),password:$('#nuP').value,role:$('#nuR').value,code:'DS'+Math.random().toString(36).slice(2,7).toUpperCase(),refBy:'',reqRole:'',planUtr:''}),'Account ban gaya')}
  if(f.id==='pw'){e.preventDefault();const em=$('#pwE').value.trim().toLowerCase(),pw=$('#pwP').value;
    try{if(CLOUD){if(pw)ok(await sb.auth.updateUser({password:pw}))}else await A.userUpdate(me.id,{email:em,...(pw?{password:pw}:{}),custom:true});toast('Update ho gaya. Naya login use karein.');me.email=em;$('#pwP').value=''}catch(err){toast('Error: '+(err.message||err),1)}}});
setInterval(()=>{if(!$('#vm').classList.contains('show')&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName))load()},30000);
await load();
})();
