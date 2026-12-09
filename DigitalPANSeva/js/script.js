/* Digital PAN Seva. CFG.supabase bhara ho to ONLINE mode, warna DEMO mode (data sirf is browser me). */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DB={get:(k,d=[])=>{try{return JSON.parse(localStorage.getItem('ds_'+k))??d}catch{return d}},set:(k,v)=>localStorage.setItem('ds_'+k,JSON.stringify(v))};
const CFG=window.DS_CONFIG||{},EJ=CFG.emailjs||{},WC=CFG.wallet||{};
const CLOUD=!!(CFG.supabase&&CFG.supabase.url&&CFG.supabase.anonKey&&window.supabase);
const sb=CLOUD?supabase.createClient(CFG.supabase.url,CFG.supabase.anonKey):null;
const STATUS=['Payment Check','Documents Pending','Submitted','In Review','Sent to Provider','Completed','Rejected'];
const SERVICES=['PAN e-KYC Instant','PAN e-Sign','Offline PAN New','Minor PAN','PAN Correction','PAN Reprint'];
const ROLE={customer:'Customer',retailer:'Retailer',distributor:'Distributor',superdistributor:'Super Distributor',admin:'Admin'};
const rs=n=>'\u20B9'+Number(n||0).toLocaleString('en-IN');
const dt=d=>new Date(d).toLocaleDateString();
function toggleMenu(){const n=$('#navLinks');if(n)n.classList.toggle('open')}
const say=(el,t,ok)=>{el.textContent=t;el.className='msg '+(ok?'ok':'err')};
const page=document.body.dataset.page;
const SUP=CFG.support||{};
document.querySelectorAll('[data-sup]').forEach(e=>{const v=SUP[e.dataset.sup];if(v)e.textContent=v});
document.querySelectorAll('[data-sup-href]').forEach(e=>{
  const kind=e.dataset.supHref;
  if(kind==='email'&&SUP.email)e.href='mailto:'+SUP.email;
  if(kind==='phone'&&SUP.phone)e.href='tel:'+SUP.phone.replace(/[^+0-9]/g,'');
  if(kind==='whatsapp'&&SUP.whatsapp)e.href='https://wa.me/'+String(SUP.whatsapp).replace(/[^0-9]/g,'');
});
document.querySelectorAll('a[href^="tel:"]').forEach(e=>{if(SUP.phone)e.href='tel:'+SUP.phone.replace(/[^+0-9]/g,'')});

/* ---------- DEMO (localStorage) adapter ---------- */
if(!CLOUD){try{const AD=CFG.admin||{},ae=(AD.email||'admin@digitalseva.local').trim().toLowerCase(),ap=AD.password||'admin123',us=DB.get('users'),x=us.find(u=>u.role==='admin');
  if(!x)us.push({id:'u0',name:'Admin',email:ae,mobile:'',password:ap,role:'admin',code:'DSADMIN',refBy:'',date:Date.now()});
  else if(!x.custom){x.email=ae;x.password=ap}
  // Remove only the built-in sample/demo account; keep real registered users intact.
  const demoIds=us.filter(v=>v.id==='udemo'||v.code==='DSDEMO'||v.mobile==='9999999999').map(v=>v.id);
  const cleanUsers=us.filter(v=>!demoIds.includes(v.id));
  if(cleanUsers.length!==us.length){DB.set('users',cleanUsers);const tx=DB.get('txns').filter(v=>!demoIds.includes(v.uid));DB.set('txns',tx)}
  DB.set('users',cleanUsers)}catch(e){console.warn('storage blocked',e)}}
const FEEV=()=>({...(CFG.fees||{}),...DB.get('feeo',{})});
const bal=uid=>DB.get('txns').filter(t=>t.uid===uid).reduce((s,t)=>s+(t.type==='credit'?t.amount:-t.amount),0);
const addTx=(uid,type,amount,note,ref)=>{const t=DB.get('txns');t.push({id:Date.now()+Math.random(),uid,type,amount,note,ref,date:Date.now()});DB.set('txns',t)};
const normId=v=>String(v||'').trim().toLowerCase().replace(/\s+/g,'');
const normMob=v=>{let d=String(v||'').replace(/[\s\-()]/g,'');if(/^\+?91\d{10}$/.test(d))d=d.replace(/^\+?91/,'');if(/^0\d{10}$/.test(d))d=d.slice(1);return /^\d{10}$/.test(d)?d:''};
const local={
 me:async()=>DB.get('users').find(u=>u.id===DB.get('session',null))||null,
 login:async(email,pw)=>{const id=normId(email),pwd=String(pw||''),pwt=pwd.trim(),mob=normMob(id);
   const u=DB.get('users').find(x=>{const idOk=String(x.email||'').trim().toLowerCase()===id||(mob&&String(x.mobile||'').trim()===mob)||String(x.code||'').trim().toLowerCase()===id||(x.role==='admin'&&id==='admin');return idOk&&(x.password===pwd||x.password===pwt)});
   if(!u)throw new Error('Invalid login credentials');if(u.blocked)throw new Error('blocked');DB.set('session',u.id);return u},
 logout:async()=>DB.set('session',null),
 emailTaken:async e=>DB.get('users').some(u=>u.email===e),
 mobileTaken:async m=>DB.get('users').some(u=>u.mobile===m),
 refName:async c=>(DB.get('users').find(x=>x.code===c&&x.role!=='customer')||{}).name||null,
 register:async u=>{const us=DB.get('users');if(us.some(x=>x.email===u.email))throw new Error('taken');
   if(u.planUtr&&(us.some(x=>x.planUtr===u.planUtr)||DB.get('topups').some(t=>t.utr===u.planUtr)))throw new Error('UTR_USED');
   us.push({...u,role:'customer',planStatus:u.reqRole?'pending':'none',id:'u'+Date.now(),date:Date.now()});DB.set('users',us)},
 approvePartner:async id=>{const us=DB.get('users'),x=us.find(r=>r.id===id);if(!x||x.planStatus!=='pending')return;x.role=x.reqRole;x.planStatus='active';DB.set('users',us)},
 rejectPartner:async id=>{const us=DB.get('users'),x=us.find(r=>r.id===id);if(x&&x.planStatus==='pending'){x.planStatus='rejected';DB.set('users',us)}},
 fees:async()=>FEEV(),
 nextId:async()=>'DS'+(DB.get('apps').length+1001),
 myApps:async u=>DB.get('apps').filter(a=>a.uid===u.id).reverse(),
 allApps:async()=>DB.get('apps').slice().reverse(),
 allUsers:async()=>DB.get('users'),
 team:async code=>DB.get('users').filter(x=>x.refBy===code),
 balance:async u=>bal(u.id),
 txns:async u=>DB.get('txns').filter(t=>t.uid===u.id).reverse(),
 myTopups:async u=>DB.get('topups').filter(t=>t.uid===u.id).reverse(),
 requestTopup:async(u,amount,utr)=>{const t=DB.get('topups');if(t.some(x=>x.utr===utr))throw new Error('dup');t.push({id:Date.now(),uid:u.id,amount,utr,status:'pending',date:Date.now()});DB.set('topups',t)},
 allTopups:async()=>DB.get('topups').slice().reverse(),
 approveTopup:async id=>{const t=DB.get('topups'),x=t.find(r=>r.id===id);if(!x||x.status!=='pending')return;x.status='approved';DB.set('topups',t);addTx(x.uid,'credit',x.amount,'Wallet top-up (UTR '+x.utr+')',x.utr)},
 rejectTopup:async id=>{const t=DB.get('topups'),x=t.find(r=>r.id===id);if(x&&x.status==='pending'){x.status='rejected';DB.set('topups',t)}},
 adminCredit:async(email,amount,note)=>{const u=DB.get('users').find(x=>x.email===email);if(!u)throw new Error('USER_NOT_FOUND');addTx(u.id,amount>0?'credit':'debit',Math.abs(amount),note||'Admin adjustment','admin')},
 addApp:async(app,docs,u)=>{const fee=app.pay?0:FEEV()[app.service]||0;if(bal(u.id)<fee)throw new Error('INSUFFICIENT_BALANCE');
   const dd={};Object.entries(docs).forEach(([k,v])=>dd[k]={type:v.type,name:v.name,data:v.data});
   const apps=DB.get('apps');const id='DS'+(apps.length+1001);apps.push({...app,id,uid:u.id,fee,docs:dd,status:app.status||'Submitted',date:Date.now()});DB.set('apps',apps);
   if(fee>0)addTx(u.id,'debit',fee,app.service+' application',id);return id},
 chargeCrop:async u=>{const fee=FEEV()['Photo Crop']??10;if(fee<=0)return;if(bal(u.id)<fee)throw new Error('INSUFFICIENT_BALANCE');addTx(u.id,'debit',fee,'Photo crop','crop')},
 chargePan:async u=>{const fee=FEEV()['PAN Download']??5;if(fee<=0)return;if(bal(u.id)<fee)throw new Error('INSUFFICIENT_BALANCE');addTx(u.id,'debit',fee,'PAN download','pandl')},
 setStatus:async(id,s)=>{const apps=DB.get('apps'),a=apps.find(x=>x.id===id);if(!a||a.status==='Rejected')return;a.status=s;DB.set('apps',apps);if(s==='Rejected'&&a.fee>0)addTx(a.uid,'credit',a.fee,'Refund: '+a.service+' rejected',a.id)},
 addDocs:async(id,docs,u)=>{const apps=DB.get('apps'),a=apps.find(x=>x.id===id&&x.uid===u.id);if(!a)throw new Error('NOT_FOUND');a.docs=a.docs||{};Object.entries(docs).forEach(([k,v])=>a.docs[k]={type:v.type,name:v.name,data:v.data});const need=((SV.find(x=>x.n===a.service)||{d:()=>[]}).d([])).filter(d=>d[2]);if(need.every(d=>a.docs[d[0]])){a.pend=false;if(a.status==='Documents Pending')a.status='Submitted'}DB.set('apps',apps)},
 deliver:async(id,f)=>{const apps=DB.get('apps'),a=apps.find(x=>x.id===id);if(!a)throw new Error('NOT_FOUND');a.result=f;a.status='Completed';DB.set('apps',apps)},
 docUrl:async()=>null,
 track:async q=>{q=String(q||'').replace(/\s/g,'').toUpperCase();if(!q)return[];return DB.get('apps').filter(a=>[a.id,a.ack,a.aadhaar].some(v=>v&&String(v).toUpperCase()===q)).map(a=>({id:a.id,service:a.service,name:a.name,status:a.status,ack:a.ack||'',remark:a.remark||'',date:a.date}))},
 appUpdate:async(id,p)=>{const apps=DB.get('apps'),a=apps.find(x=>x.id===id);if(!a)throw new Error('NOT_FOUND');Object.assign(a,p);DB.set('apps',apps)},
 appDelete:async id=>DB.set('apps',DB.get('apps').filter(x=>x.id!==id)),
 userUpdate:async(id,p)=>{const us=DB.get('users'),x=us.find(r=>r.id===id);if(!x)throw new Error('NOT_FOUND');Object.assign(x,p);DB.set('users',us)},
 userCreate:async u=>{const us=DB.get('users');if(us.some(x=>x.email===u.email))throw new Error('taken');us.push({...u,planStatus:'active',id:'u'+Date.now(),date:Date.now()});DB.set('users',us)},
 allTxns:async()=>DB.get('txns').slice().reverse(),
 setFee:async(svc,f)=>{const o=DB.get('feeo',{});o[svc]=f;DB.set('feeo',o)}
};

/* ---------- ONLINE (Supabase) adapter ---------- */
const mapU=p=>p&&{id:p.id,name:p.name,email:p.email,mobile:p.mobile,role:p.role,code:p.code,refBy:p.ref_by||'',reqRole:p.req_role||'',planStatus:p.plan_status||'none',planUtr:p.plan_utr||'',date:p.created_at,blocked:!!p.blocked};
const mapA=a=>({id:a.id,uid:a.uid,service:a.service,name:a.name,mobile:a.mobile,email:a.email,fee:a.fee,fields:a.fields||{},docs:a.docs||{},status:a.status,date:a.created_at,ack:a.ack||'',remark:a.remark||'',notes:a.notes||''});
const ok=r=>{if(r.error)throw r.error;return r.data};
const cloud=CLOUD?{
 me:async()=>{const{data:{session}}=await sb.auth.getSession();if(!session)return null;return mapU(ok(await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle()))},
 login:async(email,password)=>{email=normId(email);password=String(password||'').trim();
   if(!email.includes('@')){const key=normMob(email)||email;const r=await sb.rpc('login_email',{p_mobile:key});
     if(r.error)throw new Error('SQLMISSING: '+(r.error.message||''));
     if(!r.data)throw new Error('Invalid login credentials');email=r.data}
   ok(await sb.auth.signInWithPassword({email,password}));const u=await cloud.me();if(!u){await sb.auth.signOut();throw new Error('noprofile')}return u},
 logout:()=>sb.auth.signOut(),
 emailTaken:async e=>(await sb.rpc('email_taken',{e})).data===true,
 mobileTaken:async m=>(await sb.rpc('mobile_taken',{p_mobile:m})).data===true,
 refName:async c=>(await sb.rpc('ref_name',{c})).data||null,
 register:async u=>{const{data:{user}}=await sb.auth.getUser();ok(await sb.from('profiles').insert({id:user.id,name:u.name,email:u.email,mobile:u.mobile,pin:u.pin,biz:u.biz,role:'customer',code:u.code,ref_by:u.refBy,fee:u.fee,req_role:u.reqRole||null,plan_utr:u.planUtr||null}))},
 approvePartner:async id=>ok(await sb.rpc('approve_partner',{p_id:id})),
 rejectPartner:async id=>ok(await sb.rpc('reject_partner',{p_id:id})),
 fees:async()=>Object.fromEntries(ok(await sb.from('service_fees').select('*')).map(r=>[r.service,r.fee])),
 nextId:async()=>'Auto',
 myApps:async u=>ok(await sb.from('applications').select('*').eq('uid',u.id).order('created_at',{ascending:false})).map(mapA),
 allApps:async()=>ok(await sb.from('applications').select('*').order('created_at',{ascending:false})).map(mapA),
 allUsers:async()=>ok(await sb.from('profiles').select('*').order('created_at',{ascending:false})).map(mapU),
 team:async code=>ok(await sb.from('profiles').select('*').eq('ref_by',code).order('created_at',{ascending:false})).map(mapU),
 balance:async()=>ok(await sb.rpc('wallet_balance'))||0,
 txns:async u=>ok(await sb.from('wallet_txns').select('*').eq('uid',u.id).order('created_at',{ascending:false}).limit(50)).map(t=>({...t,date:t.created_at})),
 myTopups:async u=>ok(await sb.from('topups').select('*').eq('uid',u.id).order('created_at',{ascending:false})).map(t=>({...t,date:t.created_at})),
 requestTopup:async(u,amount,utr)=>{const r=await sb.from('topups').insert({amount,utr});if(r.error){if(r.error.code==='23505')throw new Error('dup');throw r.error}},
 allTopups:async()=>ok(await sb.from('topups').select('*').order('created_at',{ascending:false})).map(t=>({...t,date:t.created_at})),
 approveTopup:async id=>ok(await sb.rpc('approve_topup',{p_id:id})),
 rejectTopup:async id=>ok(await sb.rpc('reject_topup',{p_id:id})),
 adminCredit:async(email,amount,note)=>ok(await sb.rpc('admin_credit',{p_email:email,p_amount:amount,p_note:note||''})),
 addApp:async(app,docs,u)=>{const base=u.id+'/'+crypto.randomUUID()+'/',dd={};let n=0;
   for(const[k,v]of Object.entries(docs)){const blob=v.file||await(await fetch(v.data)).blob();const ext=((v.name.split('.').pop()||'jpg').replace(/[^a-z0-9]/gi,'').slice(0,5))||'bin';const path=base+(++n)+'.'+ext;
     ok(await sb.storage.from('documents').upload(path,blob,{contentType:blob.type||'application/octet-stream'}));dd[k]={type:v.type,name:v.name,path}}
   return ok(await sb.rpc('submit_application',{p_service:app.service,p_name:app.name,p_mobile:app.mobile,p_email:app.email,p_fields:app.fields,p_docs:dd}))},
 chargeCrop:async()=>ok(await sb.rpc('charge_photo_crop')),
 chargePan:async()=>ok(await sb.rpc('charge_pan_download')),
 setStatus:async(id,s)=>ok(await sb.rpc('set_app_status',{p_id:id,p_status:s})),
 addDocs:async()=>{throw new Error('Online backend me ye abhi set nahi hai')},deliver:async()=>{throw new Error('Online backend me ye abhi set nahi hai')},
 docUrl:async path=>ok(await sb.storage.from('documents').createSignedUrl(path,300)).signedUrl,
 track:async q=>ok(await sb.rpc('track_application',{p_q:String(q||'').replace(/\s/g,'')}))||[],
 appUpdate:async(id,p)=>ok(await sb.from('applications').update(p).eq('id',id)),
 appDelete:async id=>ok(await sb.from('applications').delete().eq('id',id)),
 userUpdate:async(id,p)=>ok(await sb.from('profiles').update(p).eq('id',id)),
 userCreate:async()=>{throw new Error('Online mode me naya user register page se banta hai (Supabase Auth).')},
 allTxns:async()=>ok(await sb.from('wallet_txns').select('*').order('created_at',{ascending:false}).limit(500)).map(t=>({...t,date:t.created_at})),
 setFee:async(svc,f)=>ok(await sb.from('service_fees').update({fee:f}).eq('service',svc))
}:null;
const A=CLOUD?cloud:local;
const logout=async()=>{await A.logout();location.href='login.html'};

/* ---------- Email OTP (demo mode) ---------- */
async function mailOtp(to,code){
  if(!EJ.serviceId||!EJ.templateId||!EJ.publicKey)throw new Error('NOCONF');
  const r=await fetch('https://api.emailjs.com/api/v1.0/email/send',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({service_id:EJ.serviceId,template_id:EJ.templateId,user_id:EJ.publicKey,template_params:{to_email:to,otp:code,app_name:'Digital PAN Seva'}})});
  if(!r.ok)throw new Error('mail');return 'sent'}

if(page==='register'){
  const PAY=window.DS_CONFIG.requirePayment===true;
  const FEES={customer:0,retailer:49,distributor:99,superdistributor:149};
  const PN={retailer:'Retailer',distributor:'Distributor',superdistributor:'Super Distributor'};
  const chkRef=async()=>{const c=$('#ref').value.trim().toUpperCase(),n=c?await A.refName(c):null;$('#refm').textContent=!c?'':n?'\u2713 Referred by '+n:'Ye code nahi mila. Khali chhod sakte hain.';$('#refm').className='hint '+(n?'okt':'')};
  $('#ref').oninput=chkRef;const ref=new URLSearchParams(location.search).get('ref');if(ref){$('#ref').value=ref;chkRef()}
  $('#eye').onclick=()=>{const p=$('#password');p.type=p.type==='password'?'text':'password'};
  const payUi=()=>{if(!PAY){$('#paybox').classList.add('hide');return}const r=$('#role').value,f=FEES[r],id=WC.upiId;$('#qr').innerHTML='';$('#payamt').textContent=f;
    if(!id){$('#upiinfo').textContent='Partner payment abhi available nahi hai (admin ne UPI ID set nahi ki). Tab tak registration band hai.';$('#upiapp').classList.add('hide');return}
    const link=`upi://pay?pa=${encodeURIComponent(id)}&pn=${encodeURIComponent(WC.payeeName||'Digital PAN Seva')}&am=${f}&cu=INR&tn=${encodeURIComponent('Partner '+PN[r])}`;
    $('#upiinfo').innerHTML=`UPI ID: <b>${esc(id)}</b><br>Amount: <b>\u20B9${f}</b>`;$('#upiapp').classList.remove('hide');$('#upiapp').href=link;if(window.QRCode)new QRCode($('#qr'),{text:link,width:150,height:150})};
let uidCur='';
  const genUid=()=>{const a=crypto.getRandomValues(new Uint8Array(9));return 'DSV'+[...a].map(x=>x%10).join('')};
  const uidRole=()=>PAY?$('#role').value:'customer';
  const uidFor=r=>{if(!uidCur)uidCur=genUid();return uidCur};
  function updUid(){const ok=/^\d{10}$/.test($('#mobile').value.trim()),b=$('#uidval');$('#uidcopy').classList.toggle('hide',!ok);
    if(ok){b.textContent=uidFor(uidRole());b.classList.remove('ph')}else{b.textContent='Mobile number likhte hi dikhegi';b.classList.add('ph')}}
  $('#mobile').addEventListener('input',updUid);$('#uidcopy').onclick=()=>{try{navigator.clipboard.writeText(uidCur)}catch(e){}$('#uidcopy').textContent='Copied'};
  let payStep=false;const btnTxt=()=>{if(PAY)$('#subl').textContent=payStep?'Submit registration':'Continue to payment'};
  const setRole=r=>{if(!PN[r])r='retailer';$('#role').value=r;document.querySelectorAll('.rcard').forEach(b=>b.classList.toggle('on',b.dataset.r===r));
    const f=FEES[r];$('#fee').textContent='\u20B9'+f+' one-time \u00B7 neeche pay karein';btnTxt();payUi();updUid()};
  $('#roles').onclick=e=>{const b=e.target.closest('.rcard');if(b)setRole(b.dataset.r)};
  setRole(new URLSearchParams(location.search).get('role')||'retailer');
  if(!PAY){$('#roles').classList.add('hide');const fe=document.querySelector('.fee');if(fe)fe.classList.add('hide');const sec=document.querySelector('.sec-title');if(sec)sec.classList.add('hide');const sub=document.querySelector('.logincard .sub');if(sub)sub.textContent='Apna free account banayein.';$('#subl').textContent='Create account'}
  const st0=()=>({code:null,email:'',exp:0,tries:0,last:0,ok:false});let st=st0(),cd=null;
  const em=()=>$('#email').value.trim().toLowerCase();
  const OTP=window.DS_CONFIG.emailOtp===true;
  const sb1=$('#sendotp'),vb=$('#verify');
  if(!OTP){sb1.classList.add('hide');const tr=document.querySelector('.trustrow span');if(tr)tr.innerHTML='<i class="fa-solid fa-shield-halved"></i> Secure signup'}
  const stopCd=()=>{if(cd){clearInterval(cd);cd=null}};
  const startCd=(sec=30)=>{stopCd();sb1.disabled=true;let s=sec;sb1.textContent='Resend ('+s+'s)';
    cd=setInterval(()=>{s--;if(s<=0){stopCd();sb1.disabled=false;sb1.textContent='Resend OTP'}else sb1.textContent='Resend ('+s+'s)'},1000)};
  $('#email').oninput=()=>{if(st.ok&&CLOUD)sb.auth.signOut();st=st0();stopCd();$('#otpbox').classList.add('hide');say($('#em2'),'');say($('#om'),'');sb1.textContent='Send OTP';sb1.disabled=false;sb1.classList.remove('done');vb.disabled=false;vb.textContent='Verify'};
  const nice=e=>{const t=(e&&e.message||'').toLowerCase();
    if(e&&e.message==='NOCONF')return'Email OTP service abhi set nahi hai. Admin ko js/config.js me Supabase (ya EmailJS) keys daalni hongi.';
    if(t.includes('rate limit')||t.includes('too many')||e.status===429)return'Email limit poori ho gayi. Thodi der (1 ghanta) baad try karein, ya admin se custom SMTP lagwayein.';
    if(t.includes('invalid')&&t.includes('email'))return'Ye email sahi nahi hai.';
    if(t.includes('sending')||t.includes('smtp')||e.status>=500)return'Email bhejne me dikkat aayi (server/SMTP). Admin ko Supabase me custom SMTP set karna hoga.';
    return'OTP email nahi ja saka. '+(e&&e.message?e.message:'Thodi der baad dobara try karein.')};
  sb1.onclick=async()=>{const em2=$('#em2');say(em2,'');
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em()))return say(em2,'Pehle sahi email likhein.');
    sb1.disabled=true;sb1.textContent='Bhej rahe hain...';
    try{if(await A.emailTaken(em())){sb1.disabled=false;sb1.textContent='Send OTP';return say(em2,'Ye email pehle se register hai. Login karein.')}
      let code='cloud';
      if(CLOUD)ok(await sb.auth.signInWithOtp({email:em(),options:{shouldCreateUser:true}}));
      else{code=String(crypto.getRandomValues(new Uint32Array(1))[0]%900000+100000);await mailOtp(em(),code)}
      st={code,email:em(),exp:Date.now()+(CLOUD?3600000:300000),tries:0,last:Date.now(),ok:false};
      $('#otpbox').classList.remove('hide');$('#otp').value='';$('#otp').focus();
      say($('#om'),'OTP '+em()+' par bhej diya gaya hai. Inbox ya Spam folder dekhein (1-2 minute lag sakte hain).',1);startCd(30)}
    catch(e){say(em2,nice(e));sb1.disabled=false;sb1.textContent=st.code?'Resend OTP':'Send OTP'}};
  $('#otp').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'')};
  $('#otp').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();vb.click()}};
  vb.onclick=async()=>{const om=$('#om'),code=$('#otp').value.replace(/\D/g,'');
    if(!st.code||st.email!==em())return say(om,'Pehle OTP mangayein.');
    if(code.length<6)return say(om,'Email me aaya poora OTP likhein.');
    if(Date.now()>st.exp)return say(om,'OTP expire ho gaya. Naya OTP mangayein.');
    if(st.tries>=5){st.code=null;return say(om,'Bahut galat koshish. Naya OTP mangayein.')}
    vb.disabled=true;vb.textContent='Check ho raha hai...';
    try{if(CLOUD){const r=await sb.auth.verifyOtp({email:em(),token:code,type:'email'});if(r.error)throw r.error}
      else if(code!==st.code)throw new Error('bad')}
    catch(e){st.tries++;vb.disabled=false;vb.textContent='Verify';return say(om,'OTP galat ya expire ho gaya. Dobara dekhein ya Resend karein.')}
    st.ok=true;st.code=null;stopCd();say(om,'\u2713 Email verify ho gaya.',1);vb.textContent='Verified \u2713';sb1.disabled=true;sb1.textContent='Verified \u2713';sb1.classList.add('done')};
  $('#f').onsubmit=async e=>{e.preventDefault();const m=$('#m'),v=id=>$('#'+id).value.trim(),role=$('#role').value,paid=PAY;
    if(!/^[6-9]\d{9}$/.test(v('mobile')))return say(m,'10 digit ka sahi mobile number likhein.');
    if(v('pin')&&!/^\d{6}$/.test(v('pin')))return say(m,'Pin code 6 digit ka hona chahiye.');
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em()))return say(m,'Sahi email likhein.');
    if(OTP&&!(st.ok&&st.email===em()))return say(m,'Pehle email OTP se verify karein.');
    if(!OTP&&await A.emailTaken(em()))return say(m,'Ye email pehle se register hai. Login karein.');
    if(v('password').length<6||!/[A-Za-z]/.test(v('password'))||!/\d/.test(v('password')))return say(m,'Password kam se kam 6 akshar ka ho, aur usme letter (A-Z) aur number (0-9) dono hon. Jaise: Rahul@123');
    if(paid&&!WC.upiId)return say(m,'Registration abhi band hai kyunki payment option set nahi hai. Admin se sampark karein.');
    if(!$('#terms').checked)return say(m,'Aage badhne ke liye terms accept karein.');
    if(await A.mobileTaken(v('mobile')))return say(m,'Ye mobile number (User ID) pehle se register hai. Login karein.');
    if(paid&&!payStep){payStep=true;$('#paybox').classList.remove('hide');btnTxt();say(m,'Sab details sahi hain. Ab neeche payment karke UTR likhein, phir Submit dabayein.',1);$('#paybox').scrollIntoView({behavior:'smooth',block:'center'});return}
    if(paid&&!/^[A-Z0-9]{10,22}$/.test(v('utr').toUpperCase()))return say(m,'Pehle \u20B9'+FEES[role]+' ka payment karein, phir sahi UTR / Transaction ID likhein.');
    const rc=v('ref').toUpperCase(),refUser=rc?await A.refName(rc):null;
    const mk=()=>({name:v('name'),email:em(),emailVerified:OTP,mobile:v('mobile'),pin:v('pin'),biz:v('biz'),password:v('password'),role:'customer',reqRole:paid?role:'',planUtr:paid?v('utr').toUpperCase():'',fee:FEES[role],code:uidFor(paid?role:'customer'),refBy:refUser?rc:''});
    $('#f button.full').disabled=true;
    try{if(CLOUD){if(OTP)ok(await sb.auth.updateUser({password:v('password')}));
        else{const r=await sb.auth.signUp({email:em(),password:v('password')});if(r.error)throw r.error;if(!r.data.session)throw new Error('Registration abhi setup me hai. Admin ko Supabase Auth me confirmation option band karna hoga.')}}
      for(let i=0;;i++){try{await A.register(mk());alert('Registration ho gaya.\nAapki User ID: '+uidCur+'\n(Aap apne mobile number '+v('mobile')+' se bhi login kar sakte hain.)\nIse note kar lein.');break}catch(err){if(CLOUD&&err.code==='23505'&&/code/.test(err.message||'')&&i<3){uidCur='';updUid();continue}throw err}}
      if(CLOUD)await sb.auth.signOut()}
    catch(err){$('#f button.full').disabled=false;const t=(err.message||'')+(err.code||'');return say(m,/UTR/i.test(t)?'Ye UTR pehle use ho chuka hai. Sahi UTR likhein.':/taken|23505|email/.test(t)?'Ye email pehle se register hai.':'Account nahi ban saka. '+(err.message||''))}
    say(m,paid?'Account ban gaya. Aapka User ID: '+uidCur+' (ya mobile '+v('mobile')+'). Payment verify hote hi aapki '+PN[role]+' ID active ho jayegi. Verify hone tak dashboard band rahega.':'Account ban gaya. Aapka User ID: '+uidCur+' (ya mobile '+v('mobile')+'). Login page par ja rahe hain...',1);setTimeout(()=>location.href='login.html',paid?2600:900)}}

if(page==='login'){
  const ADM=new URLSearchParams(location.search).get('admin')==='1';
  if(ADM){document.title='Admin Login | Digital PAN Seva';$('#lt').textContent='Admin login';$('#ls').textContent='Sirf admin ke liye. Apna admin email aur password likhein.';$('#lbadge').className='fa-solid fa-user-shield';document.querySelectorAll('.nonadm').forEach(e=>e.classList.add('hide'))}
  if(ADM){$('#elab').textContent='Admin email';$('#email').placeholder='admin email';$('#email').type='email'}
  if(!CLOUD)$('#forgot').classList.add('hide');
  $('#eye').onclick=()=>{const p=$('#password');p.type=p.type==='password'?'text':'password'};
  const lem=()=>$('#email').value.trim().toLowerCase();
  try{localStorage.removeItem('ds_lastid')}catch(e){}
  $('#f').onsubmit=async e=>{e.preventDefault();const b=$('#lgo');b.disabled=true;say($('#m'),'');
    try{const u=await A.login(lem(),$('#password').value);if(ADM&&u.role!=='admin'){await A.logout();throw new Error('notadmin')}location.href=u.role==='admin'?'admin.html':'dashboard.html'}
    catch(err){b.disabled=false;let t=((err&&err.message)||'').toLowerCase();if(!ADM&&!CLOUD&&(t.includes('invalid')||t.includes('credentials'))&&!DB.get('users').some(u=>u.role!=='admin'))t='nousers';
      say($('#m'),t==='nousers'?'Is browser me koi account nahi mila. Demo mode me data sirf usi browser/phone me rehta hai jisme account bana tha. Naya account banayein ya wahi browser use karein.':t.startsWith('sqlmissing')?'Server setup adhoora hai (login_email function nahi mila). Supabase SQL Editor me setup/ONLINE_MODE_ADDITIONS.sql chalayein.':t==='notadmin'?'Ye admin account nahi hai. Partner / customer login ke liye normal Login page use karein.':t==='blocked'?'Aapka account block hai. Support se sampark karein.':t==='noprofile'?'Aapka account adhoora bana hai (profile nahi bani). Register page par isi email se dobara register karein.'
       :t.includes('not confirmed')?'Email confirm nahi hua. Neeche "Password bhool gaye" se OTP mangakar password set karein.'
       :t.includes('invalid login')||t.includes('credentials')?'User ID ya password galat hai. Yaad na ho to neeche "Password bhool gaye" dabayein.'
       :t.includes('rate')||t.includes('too many')?'Bahut koshish ho gayi. Thodi der baad try karein.'
       :'Login nahi ho paya: '+(err&&err.message?err.message:'dobara try karein.'))}};
  const rem=()=>$('#remail').value.trim().toLowerCase(),rm=$('#rm');let rcd=null;
  const swap=r=>{$('#lgv').classList.toggle('hide',r);$('#rsv').classList.toggle('hide',!r);if(r){$('#remail').value=lem();say(rm,'')}};
  $('#forgot').onclick=e=>{e.preventDefault();swap(true)};
  $('#rback').onclick=e=>{e.preventDefault();clearInterval(rcd);swap(false)};
  $('#rsend').onclick=async()=>{const b=$('#rsend');
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rem()))return say(rm,'Sahi email likhein.');
    b.disabled=true;b.textContent='Bhej rahe hain...';say(rm,'');
    try{ok(await sb.auth.signInWithOtp({email:rem(),options:{shouldCreateUser:false}}));$('#rbox').classList.remove('hide');$('#rotp').focus();
      say(rm,'OTP '+rem()+' par bhej diya. Inbox ya Spam dekhein.',1);let s=30;b.textContent='Resend ('+s+'s)';clearInterval(rcd);
      rcd=setInterval(()=>{s--;if(s<=0){clearInterval(rcd);b.disabled=false;b.textContent='Resend OTP'}else b.textContent='Resend ('+s+'s)'},1000)}
    catch(err){b.disabled=false;b.textContent='Send OTP';const t=((err&&err.message)||'').toLowerCase();
      say(rm,t.includes('signups not allowed')||t.includes('not found')?'Is email se koi account nahi mila. Sahi email likhein ya Register karein.':t.includes('rate')||err.status===429?'Email limit poori ho gayi. Thodi der baad try karein (admin ko custom SMTP lagana hoga).':'OTP nahi ja saka. '+(err.message||''))}};
  $('#rotp').oninput=e=>{e.target.value=e.target.value.replace(/\D/g,'')};
  $('#rset').onclick=async()=>{const code=$('#rotp').value,pw=$('#rpw').value,b=$('#rset');
    if(code.length<6)return say(rm,'Email me aaya poora OTP likhein.');
    if(pw.length<6||!/[A-Za-z]/.test(pw)||!/\d/.test(pw))return say(rm,'Password kam se kam 6 akshar ka ho, aur usme letter aur number dono hon.');
    if(pw!==$('#rpw2').value)return say(rm,'Dono password same nahi hain.');
    b.disabled=true;b.textContent='Ho raha hai...';
    try{let r=await sb.auth.verifyOtp({email:rem(),token:code,type:'email'});if(r.error)r=await sb.auth.verifyOtp({email:rem(),token:code,type:'signup'});if(r.error)throw new Error('otp');
      const up=await sb.auth.updateUser({password:pw});if(up.error)throw up.error;await sb.auth.signOut();
      clearInterval(rcd);$('#email').value=rem();$('#password').value='';swap(false);$('#rbox').classList.add('hide');$('#rotp').value=$('#rpw').value=$('#rpw2').value='';$('#rsend').disabled=false;$('#rsend').textContent='Send OTP';
      say($('#m'),'\u2713 Password badal gaya. Ab naye password se login karein.',1)}
    catch(err){say(rm,err.message==='otp'?'OTP galat ya expire ho gaya. Resend karke naya OTP lein.':'Password nahi badla: '+(err.message||''))}
    b.disabled=false;b.textContent='Password badlein'}}

if(page==='track'){const go=async()=>{const q=$('#tq').value.trim(),m=$('#tm'),out=$('#tres');out.innerHTML='';
    if(q.replace(/\s/g,'').length<4)return say(m,'Acknowledgement number, Application ID ya Aadhaar number likhein.');
    const b=$('#tgo');b.disabled=true;say(m,'Dhundh rahe hain...',1);
    try{const r=await A.track(q);b.disabled=false;if(!r.length)return say(m,'Koi application nahi mili. Number dobara check karein.');say(m,'');out.innerHTML=r.map(trackHTML).join('')}
    catch(e){b.disabled=false;say(m,'Status nahi mil paya: '+(e.message||''))}};
  $('#tgo').onclick=go;$('#tq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}}}

/* ---------- Service wise forms ---------- */
const STATES=['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];
const F={
 ofn:['fname','First Name','text',0],omn:['mname_','Middle Name','text',0],oln:['lname','Last Name','text',1],oname:['name','Name as per Aadhaar','text',1],
 oaad:['aadhaar','Aadhaar Number','aad',1],ogen:['gender','Gender','sel',1,['Male','Female','Transgender']],odob:['dob','Date of Birth (As Per Aadhaar)','date',1],
 omob:['mobile','Mobile','tel',1],oem:['aemail','Email','email',1],
 ffn:['ffn',"Father's First Name",'text',0],fmn:['fmn',"Father's Middle Name",'text',0],fln:['fln',"Father's Last Name",'text',1],
 mfn:['mfn','Mother First Name','text',0],mmn:['mmn','Mother Middle Name','text',0],mln:['mln','Mother Last Name','text',1],
 flat:['flat','Flat No or C/O.','text',1],bldg:['bldg','Building/Village Name','text',1],road:['road','Road/Street/Lane/Post Office','text',1],area:['area','Area/Locality/Sub-Division','text',1],
 state:['state','State/Union Territory','state',1],city:['city','Town/City/District','text',1],opin:['pin','Pincode','pin',1],
 opoi:['poi','Proof of Identity','sel',1,['AADHAAR Card','Voter ID Card','Passport','Driving Licence','Ration Card with photo','Pensioner Card with photo','CGHS / ECHS Card']],
 opoa:['poa','Proof of Address','sel',1,['AADHAAR Card','Voter ID Card','Passport','Driving Licence','Electricity Bill','Telephone / Broadband Bill','Bank Account Statement / Passbook','Ration Card','Property Registration Document']],
 opod:['pod','Proof of DOB','sel',1,['Affidavit sworn before Magistrate stating Date of Birth (In Copy)','Birth Certificate issued by Municipal Authority or any office authorized to issue Birth & Death Certificate by Registrar of Birth and Deaths or the Indian Consulate (In Copy)','Central Govt Health Scheme Card or Ex serviceman Contributory Health Scheme photo card (In Copy)','Domicile certificate issued by Government (In Copy)','Driving License (In Copy)','Marriage Certificate issued by Registrar of Marriages (In Copy)','Matriculation certificate or mark sheet of recognised board (In Copy)','Passport (In Copy)','Pension payment order (In Copy)','Photo ID card issued by Central Govt or State Govt or a Public Sector undertaking or State Public sector undertaking (In Copy)','Voters ID card (In Copy)']],
 name:['name','Full name (as in Aadhaar)','text',1],
 father:['father',"Father's name",'text',1],
 mother:['mother',"Mother's name (optional)",'text',0],
 dob:['dob','Date of birth','date',1],
 gender:['gender','Gender','sel',1,['Male','Female','Transgender']],
 mobile:['mobile','Mobile number','tel',1],
 email:['aemail','Email ID','email',0],
 pan:['pan','Existing PAN number','pan',1],
 addr:['addr','Full address (house, area, city, state)','ta',1],
 pin:['pin','Pin code','pin',1],
 aadhaar:['aadhaar','Aadhaar number (12 digit)','aad',1],
 poi:['poi','Identity proof type','sel',1,['Aadhaar card','Voter ID','Passport','Driving licence']],
 poa:['poa','Address proof type','sel',1,['Aadhaar card','Voter ID','Passport','Driving licence','Electricity / water bill','Bank passbook']],
 pod:['pod','Date of birth proof type','sel',1,['Aadhaar card','Birth certificate','10th marksheet','Passport','Driving licence']],
 kfn:['kfn',"Minor's First Name",'text',0],kmn:['kmn',"Minor's Middle Name",'text',0],kln:['kln',"Minor's Last Name",'text',1],
 mname:['name',"Minor's full name",'text',1],
 mdob:['dob',"Minor's date of birth",'date',1],
 rname:['rname','Parent / guardian name (applicant on behalf)','text',1],
 rrel:['rrel','Relation with minor','sel',1,['Father','Mother','Legal guardian']],
 cname:['name','Name on current PAN','text',1],
 newv:['newv','Correct details (new name / DOB / address etc. likhein)','ta',1],
 reason:['reason','Reason for reprint','sel',1,['Card lost','Card damaged','Card not received','Other']],
 raddr:['addr','Delivery address (where card should come)','ta',1]
};
const CH={'Name':['Proof of name (Aadhaar / Gazette / Marriage certificate)','fa-signature'],"Father's name":["Proof of father's name (Aadhaar / 10th marksheet)",'fa-user'],'Date of birth':['DOB proof (Birth certificate / 10th marksheet)','fa-cake-candles'],'Address':['New address proof (Aadhaar / Voter ID / Bill)','fa-house'],'Photo':['New passport size photo','fa-camera'],'Signature':['New signature on white paper','fa-pen-nib'],'Gender':['Gender proof (Aadhaar)','fa-venus-mars'],'Mobile / Email':null};
const AADH='Aadhaar card (front & back)';
const PH={kb:50,w:213,h:213,m:'cover'},SG={kb:50,w:400,h:200,m:'contain'},DC={kb:2048};
const SEC_C=['#Customer Details','ofn','omn','oln','oname','oaad','ogen','odob','#Customer Contact Details','omob','oem','#Parent Details','ffn','fmn','fln','mfn','mmn','mln'];
const SEC_A=['#Address Details As Per Aadhaar Only','flat','bldg','road','area','state','city','opin'];
const SEC_D=['#Documents Type','opoi','opoa','opod'];
const DOCS_ADULT=()=>[['Aadhaar Card (front)','fa-id-card',1,'Image/PDF, Color Img',DC],['Aadhaar Back','fa-id-card',1,'Image/PDF, Color Img',DC],['DOB Proof','fa-cake-candles',1,'Image/PDF, Color Img (upar chune DOB proof type ka)',DC],['Photo (213x213px, 300 DPI)','fa-camera',1,'Color Photo JPG/PNG, auto 213x213 px',PH],['Signature (200x400, 600 DPI)','fa-pen-nib',1,'JPG/PNG, Thumb not allowed, auto 400x200 px',SG]];
const SV=[
 {i:'fa-id-card',c:'#16a34a',n:'PAN e-KYC Instant',t:'Instant e-PAN via Aadhaar OTP. Sirf unke liye jinke paas abhi PAN nahi hai.',
  f:[...SEC_C],ck:['Applicant ka mobile Aadhaar se linked hai (OTP usi par aayega)','Applicant ke paas pehle se PAN card nahi hai'],
  d:()=>[[AADH,'fa-id-card',1,'Dono side ki clear photo ya PDF',DC]]},
 {i:'fa-signature',c:'#16a34a',n:'PAN e-Sign',t:'Paperless PAN application with Aadhaar e-Sign. Photo aur signature upload honge.',
  f:[...SEC_C,...SEC_A,...SEC_D],ck:['Applicant ka mobile Aadhaar se linked hai (e-Sign OTP ke liye)'],
  d:DOCS_ADULT},
 {i:'fa-file-lines',c:'#ea580c',n:'Offline PAN New',t:'18+ ke liye physical form (49A) wala new PAN. 18 saal se kam ho to Minor PAN chunein.',
  f:[...SEC_C,...SEC_A,...SEC_D],ck:[],adult:1,d:DOCS_ADULT},
 {i:'fa-child',c:'#ea580c',n:'Minor PAN',t:'18 saal se kam ke bachhe ke liye. Application parent / guardian ki taraf se hoti hai.',
  f:['#Minor Details','kfn','kmn','kln','mdob','gender','#Parent Details','ffn','fmn','fln','mfn','mmn','mln','#Applicant (Parent / Guardian) Details','rname','rrel','mobile','email','#Address Details','flat','bldg','road','area','state','city','opin','#Documents Type','opod'],ck:['Main parent / legal guardian hoon aur bachhe ki taraf se apply kar raha hoon'],minor:1,
  d:()=>[["Minor's passport size photo",'fa-child',1,'Bachhe ki clear photo, auto 213x213 px',PH],['Date of birth proof','fa-cake-candles',1,'Birth certificate / school certificate / Aadhaar',DC],["Minor's Aadhaar (identity & address)",'fa-id-card',1,'Na ho to parent ka address proof dein',DC],["Parent / guardian identity proof",'fa-id-badge',1,'Aadhaar / Voter ID / Passport / DL',DC],["Parent / guardian signature",'fa-pen-nib',1,'White paper par, auto 400x200 px',SG]]},
 {i:'fa-pen-to-square',c:'#2563eb',n:'PAN Correction',t:'Existing PAN me name, DOB, address, photo ya signature sudhaarna. Jo badalna hai wahi chunein.',
  f:['#Existing PAN Details','pan','cname','dob','#Contact Details','mobile','email'],ck:[],chg:1,
  d:c=>[['Copy of existing PAN card','fa-credit-card',1,'Front side',DC],[AADH,'fa-id-card',1,'Dono side',DC],...c.filter(x=>CH[x]).map(x=>[CH[x][0],CH[x][1],1,'"'+x+'" badalne ke liye',x==='Photo'?PH:x==='Signature'?SG:DC])]},
 {i:'fa-print',c:'#2563eb',n:'PAN Reprint',t:'Lost, damaged ya na mile hue PAN card ka duplicate card mangwana.',
  f:['#PAN Details','pan','name','dob','#Contact Details','mobile','email','#Reprint & Delivery Address','reason','flat','bldg','road','area','state','city','opin'],ck:['Mobile number PAN / Aadhaar me registered hai (OTP ke liye)'],
  d:()=>[[AADH,'fa-id-card',1,'Verification ke liye',DC],['Copy of PAN / e-PAN (agar hai)','fa-credit-card',0,'Optional',DC],['Passport size photo','fa-camera',0,'Optional, sirf zarurat par',PH]]}
];
const fld=f=>{const[id,l,t,r,o]=f,a=`id="x_${id}" name="${id}"${r?' required':''}`;let x;
 if(t==='sel')x=`<select ${a}>${['poi','poa','pod'].includes(id)?'':'<option value="">Select '+(id==='gender'?'Gender':'')+'</option>'}${o.map(v=>`<option${id==='pod'&&v.startsWith('Birth Certificate')?' selected':''}>${esc(v)}</option>`).join('')}</select>`;
 else if(t==='state')x=`<select ${a}><option value="">Please Select</option>${STATES.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
 else if(t==='ta')x=`<textarea ${a} rows="2"></textarea>`;
 else x=`<input ${a} type="${t==='date'?'date':t==='email'?'email':'text'}"${t==='tel'?' inputmode="numeric" maxlength="10"':''}${t==='aad'?' inputmode="numeric" maxlength="12"':''}${t==='pin'?' inputmode="numeric" maxlength="6"':''}${t==='pan'?' maxlength="10" style="text-transform:uppercase" autocapitalize="characters"':''}>`;
 return `<div class="fld${t==='ta'?' wide':''}"><label for="x_${id}">${esc(l)}${r?' <em>*</em>':''}</label>${x}</div>`};
const fdraw=s=>{if(s.f[0][0]!=='#')return `<div class="sec-title">APPLICANT DETAILS</div><div class="grid2">${s.f.map(k=>fld(F[k])).join('')}</div>`;let n=0,h='';
 s.f.forEach(k=>{if(k[0]==='#'){if(n)h+='</div></div>';n++;h+=`<div class="fsec"><h4><i>${n}</i>${esc(k.slice(1))}</h4><div class="grid2 g4">`}else h+=fld(F[k])});return h+'</div></div>'};
const STEPS=['Submitted','In Review','Sent to Provider','Completed'];
const trackHTML=r=>{const rej=r.status==='Rejected',idx=Math.max(0,STEPS.indexOf(r.status));const masked=String(r.name||'').split(' ').map(w=>w?w[0]+'*'.repeat(Math.max(0,w.length-1)):'').join(' ');
 return `<div class="trk"><div class="trk-h"><div><b>${esc(r.service)}</b><small>Application ${esc(r.id)} \u00B7 ${esc(masked)}</small></div><span class="badge ${esc(String(r.status).replace(/\s/g,''))}">${esc(r.status)}</span></div>
 ${r.ack?`<p class="trk-ack">Acknowledgement No: <b>${esc(r.ack)}</b></p>`:''}
 ${rej?'<div class="trk-rej"><i class="fa-solid fa-circle-xmark"></i> Application reject ho gayi.</div>':`<ol class="trk-s">${STEPS.map((x,i)=>`<li class="${i<=idx&&r.status!=='Payment Check'&&r.status!=='Documents Pending'?'done':''}"><i>${i+1}</i><span>${x}</span></li>`).join('')}</ol>`}
 ${r.status==='Payment Check'?'<p class="trk-n">Payment verify ho raha hai.</p>':''}${r.status==='Documents Pending'?'<p class="trk-n">Kuch documents baaki hain. Dashboard se upload karein.</p>':''}
 ${r.remark?`<p class="trk-n"><b>Update:</b> ${esc(r.remark)}</p>`:''}<small>Date: ${dt(r.date)}</small></div>`};
const rd=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.onerror=()=>r(null);x.readAsDataURL(f)});
const shrink=src=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),w=Math.min(900,i.width);c.width=w;c.height=i.height*w/i.width;c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.72))};i.onerror=()=>r(null);i.src=src});

/* file fit: photo/signature auto size + KB limit, documents MB limit */
const kbTxt=kb=>kb>=1024?(kb/1024)+' MB':kb+' KB';
const blobURL=b=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.onerror=()=>r(null);x.readAsDataURL(b)});
async function procFile(f,d){const sp=d[4]||DC,lim=sp.kb*1024;
  if(!/^image\/(jpeg|png)$/.test(f.type)&&f.type!=='application/pdf')return{err:'Sirf JPG, PNG ya PDF file chunein.'};
  if(f.type==='application/pdf'){if(sp.w)return{err:'Is jagah sirf JPG / PNG photo chunein.'};if(f.size>lim)return{err:'PDF '+kbTxt(sp.kb)+' se chhoti honi chahiye.'};return{data:await rd(f),file:f,name:f.name,size:f.size}}
  if(f.size>15*1024*1024)return{err:'Photo bahut badi hai (15 MB se kam rakhein).'};
  const url=URL.createObjectURL(f);
  const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=url});URL.revokeObjectURL(url);
  if(!im)return{err:'Ye image khul nahi payi.'};
  const W=sp.w||Math.min(1000,im.width),H=sp.h||Math.round(im.height*W/im.width),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
  if(sp.m==='cover'){const k=Math.max(W/im.width,H/im.height),w=im.width*k,h=im.height*k;g.drawImage(im,(W-w)/2,(H-h)/2,w,h)}
  else{const k=Math.min(W/im.width,H/im.height),w=im.width*k,h=im.height*k;g.drawImage(im,(W-w)/2,(H-h)/2,w,h)}
  const q=v=>new Promise(r=>c.toBlob(r,'image/jpeg',v));let lo=.25,hi=.92,best=await q(lo);
  if(!best)return{err:'Image process nahi ho payi.'};
  if(best.size>lim)return{err:'Ye file '+kbTxt(sp.kb)+' se chhoti nahi ban pa rahi. Doosri photo lagayein.'};
  for(let i=0;i<7;i++){const m=(lo+hi)/2,b=await q(m);if(b&&b.size<=lim){best=b;lo=m}else hi=m}
  const nm=f.name.replace(/\.[^.]+$/,'')+'.jpg';
  return{data:await blobURL(best),file:new File([best],nm,{type:'image/jpeg'}),name:nm,size:best.size}}

(async()=>{if(page!=='dashboard')return;const u=await A.me();if(!u||u.role==='admin')location.href='login.html';else initDash(u)})();
async function initDash(u){
  const isP=u.role!=='customer';let fees=await A.fees(),balance=0,docs={},list=[],stream,scanI=0,cur=0,drawn=-1,amt=0;
  $('#who').textContent=u.name.split(' ')[0]+' \u00B7 '+ROLE[u.role];if(!isP)$('#pt').classList.add('hide');
  if(u.planStatus==='pending'||u.planStatus==='rejected'){const pb=$('#planbar'),pend=u.planStatus==='pending';pb.className='planbar '+(pend?'wait':'bad');
    document.querySelectorAll('#pills,#wchip,.notice,main>section').forEach(e=>e.classList.add('hide'));$('#out').onclick=logout;
    pb.innerHTML=pend?`<i class="fa-solid fa-hourglass-half"></i><div><b>${esc(ROLE[u.reqRole]||'Partner')} ID verification pending</b><small>Aapka payment (UTR ${esc(u.planUtr)}) admin check kar raha hai. Approve hote hi partner ID aur referral code active ho jayega.</small></div>`:`<i class="fa-solid fa-circle-exclamation"></i><div><b>Partner request approve nahi hui</b><small>Payment verify nahi ho paya. Support se sampark karein.</small></div>`;return}
  $('#service').innerHTML=SERVICES.map(s=>`<option>${s}</option>`).join('');
  const views=['home','apply','wallet','mine','team','crop','pan','track','hist','profile'];
  const show=v=>{views.forEach(x=>$('#v-'+x).classList.toggle('hide',x!==v));document.querySelectorAll('#pills button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));scrollTo(0,0);if(v==='apply')upd();if(v==='wallet')renderWallet();if(v==='pan'){$('#pfee').textContent=$('#pfee2').textContent=rs(pfee());setBal()}if(v==='crop'){$('#cfee').textContent=$('#cfee2').textContent=cfee()>0?rs(cfee()):'Free';setBal()}if(v==='profile')renderProfile()};
  $('#pills').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)};
  function renderProfile(){
    const uid=u.code||u.mobile||u.id||'';
    $('#prof-name').value=u.name||'';
    $('#prof-mobile').value=u.mobile||'';
    $('#prof-email').value=u.email||'';
    $('#prof-id').value=uid;
    $('#prof-role').value=ROLE[u.role]||u.role||'Customer';
    $('#prof-newpw').value='';$('#prof-confirmpw').value='';$('#prof-pwmsg').textContent='';
  }
  $('#prof-savepw').onclick=async()=>{
    const pw=$('#prof-newpw').value, confirmPw=$('#prof-confirmpw').value, msg=$('#prof-pwmsg');
    msg.className='msg';
    if(pw.length<6||!/[A-Za-z]/.test(pw)||!/[0-9]/.test(pw)){msg.textContent='Password kam se kam 6 characters ka ho aur letter + number dono hon.';return}
    if(pw!==confirmPw){msg.textContent='Dono password match nahi karte.';return}
    const btn=$('#prof-savepw');btn.disabled=true;
    try{if(CLOUD){const r=await sb.auth.updateUser({password:pw});if(r.error)throw r.error;}else{await A.userUpdate(u.id,{password:pw});u.password=pw;}
      msg.className='msg ok';msg.textContent='Password successfully update ho gaya.';$('#prof-newpw').value='';$('#prof-confirmpw').value='';
    }catch(err){msg.textContent='Password update nahi hua: '+(err.message||'Dobara try karein.')}finally{btn.disabled=false}
  };
  $('#cert-print').onclick=()=>{
    const uid=u.code||u.mobile||u.id||'';
    const w=window.open('','_blank');
    if(!w){alert('Certificate kholne ke liye pop-up allow karein.');return}
    const escCert=x=>String(x||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Digital PAN Seva Certificate</title><style>
      body{font-family:Arial,sans-serif;background:#f3f5fa;padding:24px;color:#172554}
      .cert{max-width:850px;margin:30px auto;background:#fff;border:10px solid #173b78;outline:2px solid #d7ad48;outline-offset:-18px;padding:55px 48px;text-align:center;min-height:480px;box-sizing:border-box}
      .brand{font-size:17px;letter-spacing:4px;color:#173b78;font-weight:bold}.seal{width:78px;height:78px;border:3px solid #c99b35;border-radius:50%;margin:24px auto;display:grid;place-items:center;font-size:30px;color:#c99b35}
      h1{font-family:Georgia,serif;font-size:36px;margin:12px 0;color:#173b78}h2{font-size:24px;margin:25px 0 8px}
      .name{font-size:30px;font-family:Georgia,serif;border-bottom:1px solid #c99b35;display:inline-block;padding:8px 35px}
      p{font-size:16px;line-height:1.7}.meta{display:flex;justify-content:space-between;margin-top:48px;font-size:13px;color:#334155}.disclaimer{font-size:11px;color:#64748b;margin-top:25px}
      @media print{body{background:#fff;padding:0}.cert{margin:0 auto;page-break-inside:avoid}}
    </style></head><body><div class="cert"><div class="brand">DIGITAL PAN SEVA</div><div class="seal">★</div><h1>PARTNER CERTIFICATE</h1><p>This certificate is presented to</p><div class="name">${escCert(u.name)}</div><p>for registration as a <b>${escCert(ROLE[u.role]||u.role)}</b> on Digital PAN Seva.</p><h2>USER ID: ${escCert(uid)}</h2><div class="meta"><span>Certificate: DPS-${escCert(uid)}</span><span>Issued: ${new Date().toLocaleDateString('en-IN')}</span></div><div class="disclaimer">Digital PAN Seva account/partner certificate only. Not a government certificate or authorization from Protean/NSDL/UTIITSL.</div></div><script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  };
  const today=new Date().toISOString().slice(0,10);$('#h1').value=$('#h2').value=today;
  $('#hgo').onclick=async()=>{const a=new Date($('#h1').value+'T00:00:00'),b=new Date($('#h2').value+'T23:59:59'),all=await A.myApps(u),r=all.filter(x=>{const d=new Date(x.date);return d>=a&&d<=b});
    $('#hbody').innerHTML=r.length?r.map(x=>`<tr><td>${esc(x.id)}<br><small>${dt(x.date)}</small></td><td>${esc(x.service)}</td><td>${esc(x.name)}</td><td>${esc(x.ack||'-')}</td><td>${rs(x.fee)}</td><td>${esc(x.remark||'-')}</td><td><span class="badge ${esc(String(x.status).replace(/\s/g,''))}">${esc(x.status)}</span></td></tr>`).join(''):'<tr><td colspan="7">No data available in table</td></tr>'};
  document.querySelectorAll('#wach').forEach(e=>{if(SUP.channel)e.href=SUP.channel});
  $('#wchip').onclick=()=>show('wallet');$('#addmoney').onclick=e=>{e.preventDefault();show('wallet')};
  const setBal=async()=>{balance=await A.balance(u);$('#wchipv').textContent=rs(balance);$('#wbal').textContent=rs(balance);chk()};
  const chk=()=>{const f=fees[$('#service').value]||0;$('#lowbal').classList.toggle('hide',balance>=f)};
  const payFlow=(fee,aid)=>new Promise(res=>{const id=WC.upiId;if(!id){alert('UPI ID set nahi hai.');return res(null)}
    const link=`upi://pay?pa=${encodeURIComponent(id)}&pn=${encodeURIComponent(WC.payeeName||'Digital PAN Seva')}&am=${fee}&cu=INR&tn=${encodeURIComponent('App '+aid)}`;
    $('#pamt').textContent=fee;$('#pqr').innerHTML='';if(window.QRCode)new QRCode($('#pqr'),{text:link,width:170,height:170});$('#pid').textContent=id;$('#pupia').href=link;$('#putr').value='';$('#pm2').textContent='';$('#pwal').classList.toggle('hide',balance<fee);$('#paym').classList.add('show');
    const done=v=>{$('#paym').classList.remove('show');res(v)};$('#pcan').onclick=()=>done(null);$('#pwal').onclick=()=>done({wallet:1});
    $('#pconf').onclick=()=>{const t=$('#putr').value.trim();if(!/^\d{12}$/.test(t))return say($('#pm2'),'12 digit UTR number likhein.');done({upi:1,utr:t})}});
  document.addEventListener('click',async e=>{const b=e.target.closest('button[data-up]');if(!b)return;const a=(await A.myApps(u)).find(x=>x.id===b.dataset.up);if(!a)return;const sv=SV.find(x=>x.n===a.service),miss=sv.d([]).filter(d=>d[2]&&!(a.docs||{})[d[0]]);
    $('#upl').innerHTML=miss.map(d=>`<label class="fld"><span>${esc(d[0])}</span><input type="file" accept=".jpg,.jpeg,.png,.pdf" data-k="${esc(d[0])}"></label>`).join('')||'<p>Sab documents aa chuke hain.</p>';$('#ups').dataset.id=a.id;$('#upmm').textContent='';$('#upm').classList.add('show')});
  $('#upc').onclick=()=>$('#upm').classList.remove('show');
  $('#ups').onclick=async()=>{const m=$('#upmm'),nd={},a0=(await A.myApps(u)).find(x=>x.id===$('#ups').dataset.id),sv0=SV.find(x=>x.n===(a0||{}).service)||{d:()=>[]},dl=sv0.d([]);for(const i of document.querySelectorAll('#upl input[type=file]')){const f=i.files[0];if(!f)continue;const d=dl.find(x=>x[0]===i.dataset.k)||[i.dataset.k];const r=await procFile(f,d);if(r.err)return say(m,d[0]+': '+r.err);nd[i.dataset.k]={type:'file',name:r.name,data:r.data,file:r.file}}
    if(!Object.keys(nd).length)return say(m,'Pehle file chunein.');try{await A.addDocs($('#ups').dataset.id,nd,u);$('#upm').classList.remove('show');await render()}catch(err){say(m,err.message||String(err))}};
  const changes=()=>[...document.querySelectorAll('.chgb:checked')].map(x=>x.value);
  function drawDocs(){list=SV[cur].d(changes());const need=list.filter(d=>d[2]),got=need.filter(d=>docs[d[0]]).length;
    $('#dprog').textContent=`${got}/${need.length} required added`;$('#dbar').style.width=(need.length?got/need.length*100:100)+'%';
    $('#docs').innerHTML=list.map((d,i)=>{const v=docs[d[0]],sp=d[4]||DC;return `<div class="dcell${v?' done':''}"><label class="dlab">${esc(d[0])}${d[2]?' <em>*</em>':' <span class="opt">(optional)</span>'}</label><div class="dpick"><label class="dbtn">Choose File<input type="file" hidden accept=".jpg,.jpeg,.png,.pdf" data-i="${i}"></label><span class="dname">${v?esc(v.name):'No file chosen'}</span>${v?`<button type="button" class="dx" data-rm="${i}" aria-label="Remove"><i class="fa-solid fa-xmark"></i></button>`:''}</div><div class="dmeta"><span>${esc(d[3]||'')}</span><span class="dlim">Max ${kbTxt(sp.kb)}${v&&v.size?' &middot; '+(v.size>=1048576?(v.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(v.size/1024))+' KB'):''}</span></div>${v&&v.data&&v.data.startsWith('data:image')?`<img class="dprev" src="${v.data}" alt="">`:''}</div>`}).join('')}
  function draw(){const s=SV[cur];docs={};drawn=cur;
    $('#dyn').innerHTML=`<div class="svc-info" style="--c:${s.c}"><i class="fa-solid ${s.i}"></i><div><b>${s.n}</b><p>${s.t}</p></div></div>
    ${fdraw(s)}
    ${s.chg?`<div class="sec-title">WHAT DO YOU WANT TO CORRECT? <em>*</em></div><div class="chgs">${Object.keys(CH).map(k=>`<label class="chgl"><input type="checkbox" class="chgb" value="${k}"><span>${k}</span></label>`).join('')}</div><div class="grid2"><div class="fld wide"><label for="x_newv">${F.newv[1]} <em>*</em></label><textarea id="x_newv" name="newv" rows="2"></textarea></div></div>`:''}
    ${s.ck.map(c=>`<label class="chk ckl"><input type="checkbox" class="ck"> ${esc(c)}</label>`).join('')}
    <div class="fsec"><h4><i>${s.f.filter(x=>x[0]==='#').length+1}</i>Documents Upload <span id="dprog"></span></h4><div class="dpad"><div class="dbar"><i id="dbar"></i></div><p class="hint">JPG, PNG ya PDF. Photo aur signature apne aap size / KB me set ho jayenge. Baaki documents max 2 MB.</p><div id="docs" class="dgrid"></div><label class="chk" style="margin-top:10px"><input type="checkbox" id="pdoc"> Abhi saare documents nahi hain, baad me upload karunga (Pending Documents)</label></div></div>`;
    drawDocs()}
  const upd=async()=>{cur=$('#service').selectedIndex;$('#appid').value=await A.nextId();const f=fees[$('#service').value];$('#charge').innerHTML=f?`<small>Total Payable</small><b>${rs(f)}</b><small>Wallet balance: ${rs(balance)}</small>`:'';$('#crumb').textContent=$('#service').value;chk();if(drawn!==cur)draw()};
  $('#service').onchange=upd;
  $('#dyn').addEventListener('change',async e=>{const t=e.target;
    if(t.classList.contains('chgb'))return drawDocs();
    if(t.type==='file'&&t.dataset.i!==undefined){const f=t.files[0],d=list[+t.dataset.i];if(!f)return;
      say($('#m'),'File process ho rahi hai...',1);const r=await procFile(f,d);t.value='';
      if(r.err)return say($('#m'),d[0]+': '+r.err);
      docs[d[0]]={type:'file',name:r.name,data:r.data,file:r.file,size:r.size};say($('#m'),'');drawDocs()}});
  $('#dyn').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.rm!==undefined){delete docs[list[+b.dataset.rm][0]];drawDocs()}});
  const T=[0,1,2,3,4,5].map(k=>[SV[k].i,SV[k].c,SV[k].c+'1a',k]);
  const SUB=['Instant e-PAN via Aadhaar','Paperless Aadhaar e-Sign','Physical PAN (49A)','Below 18 age','Update details','Reprint request'];
  function tiles(apps){const now=new Date();
    const td=apps.filter(a=>new Date(a.date).toDateString()===now.toDateString()).length,mo=apps.filter(a=>{const d=new Date(a.date);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()}).length;
    const stat=(n,v,i,c,t)=>`<div class="gt stat" style="--c:${c};--t:${t}"><i class="fa-solid ${i}"></i><span><b>${v}</b><small>${n}</small></span></div>`;
    const act=(n,s,i,c,t,a)=>`<button class="gt" data-a="${a}" style="--c:${c};--t:${t}"><i class="fa-solid ${i}"></i><span><b>${n}</b><small>${s}</small></span></button>`;
    const L=[['NSDL E-KYC','New & CR','fa-id-card','#16a34a','#eaf8ef','s0'],['NSDL E-Sign','New & CR','fa-signature','#16a34a','#eaf8ef','s1'],['Offline PAN New','Paperless','fa-file-lines','#ea580c','#fff1e6','s2'],['Offline PAN Minor','Below 18 age','fa-child','#ea580c','#fff1e6','s3'],['PAN Correction','Update details','fa-pen-to-square','#7c3aed','#f1eaff','s4'],['PAN Reprint','Reprint request','fa-print','#7c3aed','#f1eaff','s5'],['Add Money','QR Scan','fa-indian-rupee-sign','#dc2626','#fdecec','wallet'],['NSDL PAN Status','Protean site','fa-location-crosshairs','#dc2626','#fdecec','x_s'],['NSDL E-PAN','Download (Protean)','fa-download','#0e7490','#e0f4ff','x_n'],['UTI E PAN','Download (UTIITSL)','fa-download','#2563eb','#e8f0ff','x_u'],['Photo Sign Crop','Crop & Resize','fa-crop-simple','#dc2626','#fdecec','crop'],['Photo to PDF','Images to PDF','fa-file-pdf','#dc2626','#fdecec','pdf']];
    const cm=(window.DS_CONFIG&&DS_CONFIG.commission)??20,dn=apps.filter(a=>a.result||/complet|approv|done|success/i.test(a.status||'')),tdp=dn.filter(a=>new Date(a.date).toDateString()===now.toDateString()).length*cm,mop=dn.filter(a=>{const d=new Date(a.date);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()}).length*cm;
    $('#gt').innerHTML=L.map(x=>act(x[0],x[1],x[2],x[3],x[4],x[5])).join('')
     +stat('Today profits',tdp.toFixed(2),'fa-indian-rupee-sign','#2563eb','#e8f0ff')+stat('Month profits','\u20B9'+mop,'fa-indian-rupee-sign','#2563eb','#e8f0ff')
     +act('UTI Login','UTIITSL Login','fa-id-card','#2563eb','#e8f0ff','x_l')
      +act('NSDL PAN Status','Track Protean application','fa-magnifying-glass','#0f766e','#e6fffb','x_s')
      +act('NSDL e-PAN','Download Protean e-PAN','fa-file-arrow-down','#0f766e','#e6fffb','x_n')
      +act('UTI PAN Status','Track UTI application','fa-magnifying-glass','#2563eb','#e8f0ff','x_t')+act('UTI e-PAN','Download UTIITSL e-PAN','fa-file-arrow-down','#2563eb','#e8f0ff','x_u')
      +act('Find PAN Service','PAN services & tracking','fa-compass','#7c3aed','#f1eaff','x_find')}
  const PROTEAN='https://onlineservices.proteantech.in/paam/requestAndDownloadEPAN.html',NSDLST='https://tin.tin.proteantech.in/pantan/StatusTrack.html',UTIEP='https://www.pan.utiitsl.com/PAN_ONLINE/ePANCardHome',UTIST='https://www.trackpan.utiitsl.com/PANONLINE/forms/TrackPan/trackApp',UTILG='https://www.pan.utiitsl.com';
  $('#gt').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
    if(a==='x_n')window.open(PROTEAN,'_blank','noopener');else if(a==='x_u')window.open(UTIEP,'_blank','noopener');else if(a==='x_s')window.open(NSDLST,'_blank','noopener');else if(a==='x_l')window.open(UTILG,'_blank','noopener');else if(a==='x_t')window.open(UTIST,'_blank','noopener');else if(a==='x_find')show('pan');
    else if(a[0]==='s'&&a.length===2){$('#service').selectedIndex=+a[1];show('apply')}
    else if(a==='pdf'){show('crop');setPTab('pdf')}else if(a==='mail')location.href='mailto:'+(SUP.email||'digitalpanseva78@gmail.com');else show(a)};
  async function render(){await setBal();const apps=await A.myApps(u);
    $('#mine').innerHTML=apps.length?apps.map(a=>`<tr><td>${esc(a.id)}</td><td>${esc(a.service)}</td><td>${esc(a.name)}</td><td><span class="badge ${a.status}">${a.status}</span>${a.pend?'<br><small>Docs pending</small>':''}</td><td>${dt(a.date)}</td><td>${a.result?`<a class="btn sm pri" download="${esc(a.result.name)}" href="${a.result.data}">Download PAN</a>`:a.pend?`<button class="btn sm" data-up="${esc(a.id)}">Upload docs</button>`:'-'}</td></tr>`).join(''):'<tr><td colspan="6">Abhi koi application nahi. Dashboard se koi service chunein.</td></tr>';
    if(isP){const team=await A.team(u.code),lk=location.origin+location.pathname.replace('dashboard.html','register.html')+'?ref='+u.code;
      $('#rcode').textContent=u.code;$('#link').value=lk;$('#wa').href='https://wa.me/?text='+encodeURIComponent('Digital PAN Seva par register karein: '+lk);
      const cnt=r=>team.filter(x=>x.role===r).length;
      $('#rs').innerHTML=`<div><b>${team.length}</b><small>Total team</small></div><div><b>${cnt('customer')}</b><small>Customers</small></div><div><b>${cnt('retailer')}</b><small>Retailers</small></div><div><b>${cnt('distributor')+cnt('superdistributor')}</b><small>Distributors</small></div>`;
      $('#team').innerHTML=team.length?team.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(ROLE[x.role])}</td><td>${dt(x.date)}</td></tr>`).join(''):'<tr><td colspan="3">Abhi koi referral nahi. Apna link share karein.</td></tr>'}
    tiles(apps)}
  /* ---- wallet ---- */
  const upi=()=>{const a=parseInt($('#wamt').value,10)||0,id=WC.upiId;$('#qr').innerHTML='';
    if(!id){$('#upiinfo').textContent='Admin ne abhi UPI ID set nahi ki hai (config.js me wallet.upiId). Tab tak add money available nahi.';$('#upiapp').classList.add('hide');return}
    const link=`upi://pay?pa=${encodeURIComponent(id)}&pn=${encodeURIComponent(WC.payeeName||'Digital PAN Seva')}${a>0?'&am='+a:''}&cu=INR&tn=${encodeURIComponent('Wallet '+u.code)}`;
    $('#upiinfo').innerHTML=`UPI ID: <b>${esc(id)}</b><br>${a>0?'Amount: <b>'+rs(a)+'</b>':'Pehle amount chunein.'}`;
    $('#upiapp').classList.remove('hide');$('#upiapp').href=link;if(window.QRCode&&a>0)new QRCode($('#qr'),{text:link,width:150,height:150})};
  $('#amts').innerHTML=[100,200,500,1000,2000].map(x=>`<button type="button" data-a="${x}">${rs(x)}</button>`).join('');
  $('#amts').onclick=e=>{const b=e.target.closest('button');if(b){$('#wamt').value=b.dataset.a;sync()}};
  const sync=()=>{document.querySelectorAll('#amts button').forEach(b=>b.classList.toggle('on',b.dataset.a===$('#wamt').value));upi()};
  $('#wamt').oninput=()=>{$('#wamt').value=$('#wamt').value.replace(/\D/g,'');sync()};
  $('#wsub').onclick=async()=>{const m=$('#wm'),a=parseInt($('#wamt').value,10)||0,utr=$('#utr').value.trim().toUpperCase(),min=WC.minTopup||100;
    if(!WC.upiId)return say(m,'UPI ID set nahi hai. Admin se sampark karein.');
    if(a<min||a>50000)return say(m,`Amount ${rs(min)} se ${rs(50000)} ke beech rakhein.`);
    if(!/^[A-Z0-9]{10,22}$/.test(utr))return say(m,'Sahi UTR / Transaction ID likhein (12 digit).');
    try{await A.requestTopup(u,a,utr)}catch(e){return say(m,e.message==='dup'?'Ye UTR pehle use ho chuka hai.':'Request nahi gayi: '+(e.message||''))}
    $('#wamt').value='';$('#utr').value='';sync();say(m,'Request bhej di. Admin approve karte hi paisa wallet me aa jayega.',1);renderWallet()};
  async function renderWallet(){await setBal();const[req,tx]=await Promise.all([A.myTopups(u),A.txns(u)]);upi();
    $('#wreq').innerHTML=req.length?req.map(r=>`<tr><td>${dt(r.date)}</td><td>${rs(r.amount)}</td><td>${esc(r.utr)}</td><td><span class="badge ${r.status}">${r.status}</span></td></tr>`).join(''):'<tr><td colspan="4">Abhi koi request nahi.</td></tr>';
    $('#whist').innerHTML=tx.length?tx.map(t=>`<tr><td>${dt(t.date)}</td><td>${esc(t.note)}</td><td class="${t.type==='credit'?'amt-c':'amt-d'}">${t.type==='credit'?'+':'\u2212'}${rs(t.amount)}</td></tr>`).join(''):'<tr><td colspan="3">Abhi koi transaction nahi.</td></tr>'}
  $('#copy').onclick=()=>{$('#link').select();navigator.clipboard?.writeText($('#link').value)};
  $('#f').onsubmit=async e=>{e.preventDefault();const m=$('#m'),s=SV[cur],val=id=>($('#x_'+id)?.value||'').trim();
    for(const k of s.f){if(k[0]==='#')continue;const f=F[k];if(f[3]&&!val(f[0]))return say(m,f[1]+' bharein.')}
    if(!/^[6-9]\d{9}$/.test(val('mobile')))return say(m,'10 digit ka sahi mobile number likhein.');
    if(s.f.includes('pan')&&!/^[A-Za-z]{5}\d{4}[A-Za-z]$/.test(val('pan')))return say(m,'PAN number sahi format me likhein (jaise ABCDE1234F).');
    if(s.f.includes('oaad')&&!/^\d{12}$/.test(val('aadhaar')))return say(m,'Aadhaar number 12 digit ka hona chahiye.');
    if((s.f.includes('pin')||s.f.includes('opin'))&&!/^\d{6}$/.test(val('pin')))return say(m,'Pin code 6 digit ka hona chahiye.');
    if(s.adult){const d=new Date(val('dob')),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate()))a--;if(a<18)return say(m,'Ye 18+ ke liye hai. 18 se kam umar ke liye "Minor PAN" chunein.');if(!/^\d{12}$/.test(val('aadhaar')))return say(m,'Aadhaar number 12 digit ka hona chahiye.')}
    if(s.minor){const d=new Date(val('dob')),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate()))a--;if(a>=18)return say(m,'Minor PAN sirf 18 saal se kam umar ke liye hai.')}
    const ch=changes();if(s.chg&&!ch.length)return say(m,'Kam se kam ek cheez chunein jo correct karni hai.');
    if([...document.querySelectorAll('.ck')].some(x=>!x.checked))return say(m,'Zaruri confirmation tick karein.');
    const miss=list.find(d=>d[2]&&!docs[d[0]]),pend=!!miss;if(pend&&!$('#pdoc').checked)return say(m,'Document baaki hai: '+miss[0]+'. Ya neeche "baad me upload karunga" tick karein.');
    if(!$('#consent').checked)return say(m,'Aage badhne ke liye consent tick karein.');
    await setBal();const fee=fees[$('#service').value]||0;
    const fields={};s.f.forEach(k=>{if(k[0]==='#')return;const f=F[k];fields[f[1]]=f[0]==='pan'?val('pan').toUpperCase():val(f[0])});if(s.chg){fields['Correct']=ch.join(', ');fields[F.newv[1]]=val('newv')}
    const dd={};list.forEach(d=>{if(docs[d[0]])dd[d[0]]=docs[d[0]]});
    let pay=null;if(fee>0){pay=await payFlow(fee,$('#appid').value);if(!pay)return}
    const btn=$('#f button.full');btn.disabled=true;say(m,'Submit ho raha hai, documents upload ho rahe hain...',1);
    try{const id=await A.addApp({service:$('#service').value,aadhaar:val('aadhaar'),name:val('name')||[val('kfn'),val('kmn'),val('kln')].filter(Boolean).join(' '),mobile:val('mobile'),email:val('aemail'),fields,pay:pay&&pay.upi?{utr:pay.utr,amt:fee}:null,pend,status:pay&&pay.upi?'Payment Check':pend?'Documents Pending':'Submitted'},dd,u);
      drawn=-1;await render();await upd();say(m,`Application ${id} submit ho gayi. ${pay&&pay.upi?'UPI payment (UTR '+pay.utr+') admin check karega. ':fee?rs(fee)+' wallet se kat gaye. ':''}${pend?'Documents baaki hain, "My applications" se upload karein. ':''}"My applications" me status dekhein.`,1);scrollTo(0,document.body.scrollHeight)}
    catch(err){say(m,/INSUFFICIENT/.test(err.message||'')?'Wallet me balance kam hai. Pehle paisa add karein.':'Submit nahi hua: '+(err.message||'storage full ho sakta hai, chhoti photos lagayein.'))}
    btn.disabled=false};

  /* ---- Photo tools: crop (paid) + photo to PDF (free) ---- */
  const CS=[['NSDL Photo','PAN application photo',213,213,'fa-user',50],['NSDL Signature','PAN application signature',354,157,'fa-signature',50],['Passport photo','Passport size',413,531,'fa-id-badge',0],['PAN card photo','PAN card size',295,413,'fa-id-card',0],['Signature','Signature size',531,236,'fa-pen-nib',0],['ID / Aadhaar card','Card size',1011,638,'fa-address-card',0],['Square','1:1 ratio',500,500,'fa-square',0],['Custom','Apni size',0,0,'fa-sliders',0]];
  let cz=0,cimg=null,csrc=null,crot=0,ck=1,dw=0,dh=0,cr={x:0,y:0,w:0,h:0},curl=null,okA=false,lastCrop=null;
  const cfee=()=>fees['Photo Crop']??10,pfee=()=>fees['PAN Download']??5,cv=$('#ccv');
  const CM=118.11,kbT=k=>k?(k>=1024?(k/1024)+' MB':k+' KB'):'No limit';
  $('#csizes').innerHTML=CS.map((x,i)=>`<button type="button" data-i="${i}"${i===0?' class="on"':''}><i class="fa-solid ${x[4]}"></i><b>${x[0]}</b><span class="px">${x[2]?x[2]+' \u00D7 '+x[3]+' px':'Width \u00D7 Height'}</span><small>${x[2]?(x[2]/CM).toFixed(1)+' \u00D7 '+(x[3]/CM).toFixed(1)+' cm \u00B7 '+x[1]:x[1]}</small></button>`).join('');
  const cdim=()=>{const x=CS[cz];if(x[2])return[x[2],x[3]];const k=$('#cunit').value==='cm'?CM:1;return[Math.round((+$('#cw').value||0)*k),Math.round((+$('#ch').value||0)*k)]};
  const cok=()=>{const[w,h]=cdim();return w>=50&&h>=50&&w<=4000&&h<=4000};
  const cA=()=>{const[w,h]=cdim();return w/h};
  function cspecUpd(){const el=$('#cspec');if(!csrc){el.innerHTML='';return}
    if(!cok()){el.innerHTML='<span class="cs bad"><i class="fa-solid fa-circle-exclamation"></i> Width aur height 50 se 4000 px ke beech likhein</span>';return}
    const[w,h]=cdim(),sw=Math.round(cr.w/ck),sh=Math.round(cr.h/ck),mx=+$('#cmax').value;
    el.innerHTML=`<span class="cs"><small>Output</small><b>${w} \u00D7 ${h} px</b></span><span class="cs"><small>Size</small><b>${(w/CM).toFixed(1)} \u00D7 ${(h/CM).toFixed(1)} cm</b></span><span class="cs"><small>Selected area</small><b>${sw} \u00D7 ${sh} px</b></span><span class="cs"><small>File limit</small><b>${kbT(mx)}</b></span>`+(sw<w*.9?'<span class="cs warn"><i class="fa-solid fa-triangle-exclamation"></i> Chuna hua hissa chhota hai, photo thodi dhundhli ho sakti hai</span>':'')}
  function cinit(){if(!csrc)return;$('#cres').classList.add('hide');okA=cok();if(!okA){cdraw();return}
    const A=cA();let w=dw*.9,h=w/A;if(h>dh*.9){h=dh*.9;w=h*A}cr={x:(dw-w)/2,y:(dh-h)/2,w,h};cdraw()}
  function cbuild(){const k=Math.min(1,3000/Math.max(cimg.naturalWidth,cimg.naturalHeight)),sw=Math.round(cimg.naturalWidth*k),sh=Math.round(cimg.naturalHeight*k),r=crot%2,c=document.createElement('canvas');
    c.width=r?sh:sw;c.height=r?sw:sh;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.translate(c.width/2,c.height/2);g.rotate(crot*Math.PI/2);g.drawImage(cimg,-sw/2,-sh/2,sw,sh);csrc=c;
    const maxW=Math.min(620,($('.cframe').clientWidth||360)-28);ck=Math.min(maxW/c.width,460/c.height);dw=c.width*ck;dh=c.height*ck;const d=window.devicePixelRatio||1;cv.width=dw*d;cv.height=dh*d;cv.style.width=dw+'px';cv.style.height=dh+'px';cv._d=d;cinit()}
  const HS=12,corners=()=>[[cr.x,cr.y],[cr.x+cr.w,cr.y],[cr.x,cr.y+cr.h],[cr.x+cr.w,cr.y+cr.h]];
  function cdraw(){if(!csrc)return;cspecUpd();const g=cv.getContext('2d'),d=cv._d||1;g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,dw,dh);g.drawImage(csrc,0,0,dw,dh);if(!okA)return;
    g.fillStyle='rgba(8,14,40,.55)';g.fillRect(0,0,dw,cr.y);g.fillRect(0,cr.y+cr.h,dw,dh-cr.y-cr.h);g.fillRect(0,cr.y,cr.x,cr.h);g.fillRect(cr.x+cr.w,cr.y,dw-cr.x-cr.w,cr.h);
    g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();for(let i=1;i<3;i++){g.moveTo(cr.x+cr.w*i/3,cr.y);g.lineTo(cr.x+cr.w*i/3,cr.y+cr.h);g.moveTo(cr.x,cr.y+cr.h*i/3);g.lineTo(cr.x+cr.w,cr.y+cr.h*i/3)}g.stroke();
    g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(cr.x,cr.y,cr.w,cr.h);
    corners().forEach(([x,y])=>{g.beginPath();g.arc(x,y,7,0,7);g.fillStyle='#2563eb';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke()})}
  $('#csizes').onclick=e=>{const b=e.target.closest('button');if(!b)return;cz=+b.dataset.i;if(CS[cz][5])setMax(CS[cz][5]);document.querySelectorAll('#csizes button').forEach(x=>x.classList.toggle('on',x===b));$('#ccustom').classList.toggle('hide',CS[cz][2]>0);say($('#cm'),'');cinit()};
  ['cw','ch','cunit'].forEach(id=>$('#'+id).oninput=cinit);
  const dlBlob=(b,n)=>{const a=document.createElement('a'),url=URL.createObjectURL(b);a.href=url;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)};
  const dz=(el,fn)=>{['dragenter','dragover'].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();el.classList.add('over')}));['dragleave','drop'].forEach(ev=>el.addEventListener(ev,e=>{e.preventDefault();el.classList.remove('over')}));el.addEventListener('drop',e=>fn([...(e.dataTransfer?e.dataTransfer.files:[])]))};
  function cload(f){const m=$('#cm');if(!f)return;say(m,'');
    if(!f.type.startsWith('image/'))return say(m,'Sirf photo (JPG / PNG) chunein.');
    if(f.size>15*1024*1024)return say(m,'Photo 15 MB se chhoti honi chahiye.');
    const url=URL.createObjectURL(f),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);cimg=im;crot=0;$('#cdrop').classList.add('hide');$('#cwork').classList.remove('hide');$('#cres').classList.add('hide');cbuild()};
    im.onerror=()=>{URL.revokeObjectURL(url);say(m,'Ye photo khul nahi payi. JPG ya PNG try karein.')};im.src=url}
  $('#cfile').onchange=e=>{const f=e.target.files[0];e.target.value='';cload(f)};dz($('#cdrop'),fs=>cload(fs[0]));
  let dr=null;const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.onpointerdown=e=>{if(!csrc||!okA)return;const[px,py]=pt(e);let ci=-1;corners().forEach(([x,y],i)=>{if(Math.hypot(px-x,py-y)<=HS+8)ci=i});
    if(ci>=0){const o=corners()[3-ci];dr={t:'r',ci,ax:o[0],ay:o[1]}}
    else if(px>=cr.x&&px<=cr.x+cr.w&&py>=cr.y&&py<=cr.y+cr.h)dr={t:'m',dx:px-cr.x,dy:py-cr.y};else return;
    cv.setPointerCapture(e.pointerId)};
  cv.onpointermove=e=>{if(!dr){return}const[px,py]=pt(e);
    if(dr.t==='m'){cr.x=Math.min(dw-cr.w,Math.max(0,px-dr.dx));cr.y=Math.min(dh-cr.h,Math.max(0,py-dr.dy))}
    else{const sx=dr.ci%2?1:-1,sy=dr.ci<2?-1:1,A=cA(),mw=sx>0?dw-dr.ax:dr.ax,mh=sy>0?dh-dr.ay:dr.ay;
      let w=Math.min(mw,Math.max(40,(px-dr.ax)*sx)),h=w/A;if(h>mh){h=mh;w=h*A}if(h<40/A&&w>=40)h=w/A;
      cr={x:sx>0?dr.ax:dr.ax-w,y:sy>0?dr.ay:dr.ay-h,w,h}}
    cdraw()};
  cv.onpointerup=cv.onpointercancel=()=>{dr=null};
  $('#crot').onclick=()=>{if(cimg){crot=(crot+1)%4;cbuild()}};
  $('#creset').onclick=()=>{if(csrc)cinit()};
  async function cexport(){const[w,h]=cdim(),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
    g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(csrc,cr.x/ck,cr.y/ck,cr.w/ck,cr.h/ck,0,0,w,h);
    const blob=q=>new Promise(r=>c.toBlob(r,'image/jpeg',q)),max=(+$('#cmax').value||0)*1024;
    if(!max)return{blob:await blob(.92),w,h};
    for(let sc=1;sc>=.3;sc*=.85){if(cz<2&&sc<1)break;const cw=Math.round(w*sc),ch2=Math.round(h*sc),k=document.createElement('canvas');k.width=cw;k.height=ch2;const g2=k.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c,0,0,cw,ch2);
      const bl=q=>new Promise(r=>k.toBlob(r,'image/jpeg',q));let lo=.08,hi=.95,best=await bl(lo);if(!best||best.size>max)continue;
      for(let i=0;i<7;i++){const mid=(lo+hi)/2,b=await bl(mid);if(b&&b.size<=max){best=b;lo=mid}else hi=mid}return{blob:best,w:cw,h:ch2}}
    return{err:'Is limit me photo nahi ban pa rahi. Thodi badi limit chunein.'}}
  $('#cgo').onclick=async()=>{const m=$('#cm'),btn=$('#cgo');
    if(!cimg||!csrc)return say(m,'Pehle photo upload karein.');
    if(!okA)return say(m,'Size sahi likhein (width aur height, 50 se 4000 px ke beech).');
    await setBal();const fee=cfee();if(balance<fee)return say(m,`Wallet me ${rs(balance)} hai, crop ka charge ${rs(fee)} hai. Pehle Wallet me paisa add karein.`);
    btn.disabled=true;say(m,'Crop ho raha hai...',1);
    try{const r=await cexport();if(r.err||!r.blob){say(m,r.err||'Crop nahi ho paya. Dobara try karein.');btn.disabled=false;return}
      try{await A.chargeCrop(u)}catch(err){say(m,/INSUFFICIENT/.test(err.message||'')?'Wallet me balance kam hai. Pehle paisa add karein.':'Charge nahi kat paya: '+(err.message||''));btn.disabled=false;return}
      if(curl)URL.revokeObjectURL(curl);curl=URL.createObjectURL(r.blob);lastCrop=r;
      const nm='cropped_'+CS[cz][0].toLowerCase().replace(/[^a-z0-9]+/g,'_')+'.jpg';$('#cimg').src=curl;$('#cdl').href=curl;$('#cdl').download=nm;
      $('#cinfo').textContent=`${r.w} \u00D7 ${r.h} px \u00B7 ${Math.max(1,Math.round(r.blob.size/1024))} KB`;$('#cres').classList.remove('hide');
      await setBal();say(m,fee>0?`${rs(fee)} wallet se kat gaye.`:'',1)}
    catch{say(m,'Crop nahi ho paya. Dobara try karein.')}
    btn.disabled=false};
  $('#cdpdf').onclick=async()=>{if(!lastCrop)return;const bytes=new Uint8Array(await lastCrop.blob.arrayBuffer());dlBlob(mkPdf([{bytes,w:lastCrop.w,h:lastCrop.h}],'a4',36),'cropped_photo.pdf')};
  const MAXS=[[10,'10 KB'],[20,'20 KB'],[30,'30 KB'],[50,'50 KB'],[100,'100 KB'],[200,'200 KB'],[500,'500 KB'],[1024,'1 MB'],[2048,'2 MB'],[0,'No limit']];
  function setMax(v){$('#cmax').value=String(v);document.querySelectorAll('#cmaxs button').forEach(b=>b.classList.toggle('on',+b.dataset.v===+v));cspecUpd()}
  $('#cmaxs').innerHTML=MAXS.map(x=>`<button type="button" data-v="${x[0]}">${x[1]}</button>`).join('');$('#cmaxs').onclick=e=>{const b=e.target.closest('button');if(b)setMax(+b.dataset.v)};setMax(50);
  $('#cremove').onclick=()=>{cimg=null;csrc=null;crot=0;lastCrop=null;$('#cwork').classList.add('hide');$('#cdrop').classList.remove('hide');$('#cres').classList.add('hide');$('#cfile').value='';if(curl){URL.revokeObjectURL(curl);curl=null}$('#cimg').removeAttribute('src');say($('#cm'),'')};

  /* ---- PDF builder (no library): JPEG pages -> PDF ---- */
  function mkPdf(pgs,mode,mar){const enc=new TextEncoder(),parts=[],off=[];let len=0;
    const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
    const obj=(n,fn)=>{off[n]=len;push(n+' 0 obj\n');fn();push('\nendobj\n')};
    push(new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10]));
    obj(1,()=>push('<</Type/Catalog/Pages 2 0 R>>'));
    obj(2,()=>push('<</Type/Pages/Count '+pgs.length+'/Kids ['+pgs.map((_,i)=>(5+i*3)+' 0 R').join(' ')+']>>'));
    pgs.forEach((p,i)=>{const b=3+i*3;let pw,ph,x,y,iw,ih;
      if(mode==='fit'){iw=p.w*.75;ih=p.h*.75;pw=iw+2*mar;ph=ih+2*mar;x=mar;y=mar}
      else{pw=595.28;ph=841.89;if(p.w>p.h){[pw,ph]=[ph,pw]}const s=Math.min((pw-2*mar)/p.w,(ph-2*mar)/p.h);iw=p.w*s;ih=p.h*s;x=(pw-iw)/2;y=(ph-ih)/2}
      const f=n=>n.toFixed(2),cs=`q ${f(iw)} 0 0 ${f(ih)} ${f(x)} ${f(y)} cm /Im0 Do Q`;
      obj(b,()=>{push(`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.bytes.length}>>\nstream\n`);push(p.bytes);push('\nendstream')});
      obj(b+1,()=>push(`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`));
      obj(b+2,()=>push(`<</Type/Page/Parent 2 0 R/MediaBox [0 0 ${f(pw)} ${f(ph)}]/Resources<</XObject<</Im0 ${b} 0 R>>>>/Contents ${b+1} 0 R>>`))});
    const n=3+pgs.length*3,xo=len;push(`xref\n0 ${n}\n0000000000 65535 f \n`);for(let i=1;i<n;i++)push(String(off[i]).padStart(10,'0')+' 00000 n \n');
    push(`trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${xo}\n%%EOF`);return new Blob(parts,{type:'application/pdf'})}

  /* ---- Photo to PDF tab ---- */
  const PG=[],POPT={page:'a4',mar:18,max:0};
  const chipSet=(id,arr,key)=>{const el=$(id);el.innerHTML=arr.map(x=>`<button type="button" data-v="${x[0]}"${String(x[0])===String(POPT[key])?' class="on"':''}>${x[1]}</button>`).join('');el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.v;POPT[key]=/^\d+$/.test(v)?+v:v;[...el.children].forEach(x=>x.classList.toggle('on',x===b))}};
  chipSet('#ppage',[['a4','A4 page'],['fit','Photo size (fit)']],'page');chipSet('#pmar',[[0,'None'],[18,'Small'],[36,'Medium']],'mar');chipSet('#pmax',[[0,'Original quality'],[100,'100 KB'],[200,'200 KB'],[500,'500 KB'],[1024,'1 MB'],[2048,'2 MB']],'max');
  const sizeT=b=>b>=1048576?(b/1048576).toFixed(2)+' MB':Math.max(1,Math.round(b/1024))+' KB';
  function prender(){$('#xpres').classList.add('hide');$('#plist').innerHTML=PG.map((g,i)=>`<div class="pit"><span class="pg">${i+1}</span><img src="${g.url}" alt=""><div class="pn"><b>${esc(g.name)}</b><small>${g.w} \u00D7 ${g.h} px \u00B7 ${sizeT(g.size)}</small></div><button type="button" data-a="up" data-i="${i}" aria-label="Upar"${i?'':' disabled'}><i class="fa-solid fa-arrow-up"></i></button><button type="button" data-a="dn" data-i="${i}" aria-label="Neeche"${i<PG.length-1?'':' disabled'}><i class="fa-solid fa-arrow-down"></i></button><button type="button" class="rm" data-a="rm" data-i="${i}" aria-label="Hatayein"><i class="fa-solid fa-xmark"></i></button></div>`).join('')}
  $('#plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,a=b.dataset.a;
    if(a==='rm'){URL.revokeObjectURL(PG[i].url);PG.splice(i,1)}else if(a==='up'&&i>0)[PG[i-1],PG[i]]=[PG[i],PG[i-1]];else if(a==='dn'&&i<PG.length-1)[PG[i+1],PG[i]]=[PG[i],PG[i+1]];prender()};
  async function padd(files){const m=$('#xpm');say(m,'');
    for(const f of files){if(!f.type.startsWith('image/')){say(m,f.name+' photo nahi hai, skip hui.');continue}
      if(f.size>15*1024*1024){say(m,f.name+' 15 MB se badi hai, skip hui.');continue}
      if(PG.length>=30){say(m,'Ek baar me max 30 photos.');break}
      const url=URL.createObjectURL(f);try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});PG.push({name:f.name,img:im,url,w:im.naturalWidth,h:im.naturalHeight,size:f.size})}catch{URL.revokeObjectURL(url);say(m,f.name+' khul nahi payi.')}}
    prender()}
  $('#pfile').onchange=e=>{const fs=[...e.target.files];e.target.value='';padd(fs)};dz($('#pdrop'),padd);
  const pimg=(g,side,q)=>new Promise(res=>{const k=Math.min(1,side/Math.max(g.w,g.h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(g.w*k));c.height=Math.max(1,Math.round(g.h*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(g.img,0,0,c.width,c.height);c.toBlob(async b=>res({bytes:new Uint8Array(await b.arrayBuffer()),w:c.width,h:c.height}),'image/jpeg',q)});
  let purl=null;
  $('#xpgo').onclick=async()=>{const m=$('#xpm'),btn=$('#xpgo');if(!PG.length)return say(m,'Pehle kam se kam ek photo chunein.');
    btn.disabled=true;say(m,'PDF ban rahi hai...',1);
    try{const mx=POPT.max*1024,tries=mx?[[2000,.85],[1600,.7],[1300,.55],[1000,.45],[800,.35],[600,.3]]:[[3000,.92]];let out=null;
      for(const[side,q] of tries){const pgs=[];for(const g of PG)pgs.push(await pimg(g,side,q));out=mkPdf(pgs,POPT.page,POPT.mar);if(!mx||out.size<=mx)break}
      if(mx&&out.size>mx){say(m,'Itni choti limit me PDF nahi ban pa rahi. Badi limit chunein ya photos kam karein.');btn.disabled=false;return}
      if(purl)URL.revokeObjectURL(purl);purl=URL.createObjectURL(out);const nm=($('#pname').value.trim().replace(/[^\w\- ]+/g,'').replace(/\s+/g,'_')||'photos')+'.pdf';
      $('#pdl').href=purl;$('#pdl').download=nm;$('#pinfo').textContent=`${PG.length} page${PG.length>1?'s':''} \u00B7 ${sizeT(out.size)}`;$('#xpres').classList.remove('hide');say(m,'')}
    catch{say(m,'PDF nahi ban payi. Dobara try karein.')}
    btn.disabled=false};
  const setPTab=t=>{document.querySelectorAll('#ptabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$('#tab-crop').classList.toggle('hide',t!=='crop');$('#tab-pdf').classList.toggle('hide',t!=='pdf');if(t==='crop'&&csrc)cbuild()};
  $('#ptabs').onclick=e=>{const b=e.target.closest('button');if(b)setPTab(b.dataset.t)};
  /* ---- Track application ---- */
  const tgo=async()=>{const q=$('#tq').value.trim(),m=$('#tm');$('#tres').innerHTML='';if(q.length<4)return say(m,'Acknowledgement number, Application ID ya Aadhaar likhein.');say(m,'');
    const Q=q.replace(/\s/g,'').toUpperCase(),mine=await A.myApps(u),hit=mine.filter(a=>[a.id,a.ack,a.aadhaar,(a.fields||{})['Aadhaar Number'],(a.fields||{})['Aadhaar number (12 digit)']].some(v=>v&&String(v).toUpperCase()===Q));
    if(!hit.length)return say(m,'Is number se aapki koi application nahi mili.');$('#tres').innerHTML=hit.map(trackHTML).join('')};
  $('#tgo').onclick=tgo;$('#tq').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();tgo()}};
  /* ---- e-PAN download (paid, official Protean / UTI link) ---- */
  const epm=document.querySelector('#ep_m');epm&&(epm.innerHTML='<option value="">MM</option>'+Array.from({length:12},(_,i)=>`<option>${String(i+1).padStart(2,'0')}</option>`).join(''));
  $('#pgo').onclick=async()=>{const m=$('#pm'),btn=$('#pgo');
    const mode=document.querySelector('input[name=epmode]:checked').value,pn=$('#ep_pan').value.trim().toUpperCase(),ad=$('#ep_aad').value.trim(),mm=$('#ep_m').value,yy=$('#ep_y').value.trim();
    if(mode==='pan'&&!/^[A-Z]{5}\d{4}[A-Z]$/.test(pn))return say(m,'PAN number sahi format me likhein (jaise ABCDE1234F).');
    if(mode==='ack'&&!/^\d{10,15}$/.test(pn.replace(/\s/g,'')))return say(m,'Acknowledgement number likhein.');
    if(!/^\d{12}$/.test(ad))return say(m,'Aadhaar number 12 digit ka likhein.');
    if(!mm||!/^(19|20)\d{2}$/.test(yy))return say(m,'Janm ka mahina aur saal (YYYY) chunein.');
    if(!$('#ep_ok').checked)return say(m,'Consent tick karein.');
    await setBal();const fee=pfee();
    if(balance<fee)return say(m,`Wallet me ${rs(balance)} hai, charge ${rs(fee)} hai. Pehle Wallet me paisa add karein.`);
    btn.disabled=true;say(m,'');
    try{await A.chargePan(u);$('#pres').classList.remove('hide');$('#pres b').textContent=fee>0?`Ready! ${rs(fee)} kat gaye.`:'Ready! Ye service free hai.';$('#plink').href='https://www.onlineservices.nsdl.com/paam/requestAndDownloadEPAN.html';$('#eplist').innerHTML=`<li>${mode==='pan'?'PAN':'Acknowledgement No'}: <b>${esc(pn)}</b></li><li>Aadhaar: <b>${esc(ad)}</b></li><li>Birth: <b>${mm}/${esc(yy)}</b></li>`;await setBal();say(m,'')}
    catch(err){say(m,/INSUFFICIENT/.test(err.message||'')?'Wallet me balance kam hai. Pehle paisa add karein.':'Charge nahi kat paya: '+(err.message||''))}
    btn.disabled=false};
  $('#out').onclick=logout;await render();await upd()}
