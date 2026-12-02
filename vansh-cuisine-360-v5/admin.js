import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, collection, getDocs, query, orderBy, limit, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
const $=id=>document.getElementById(id);
let auth=null,db=null;
function el(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;}
function status(message){$('dashboardStatus').textContent=message;}
function recordCard(title,fields,collectionName,id,statusValue){
 const card=el('article',undefined,'admin-record');card.append(el('h3',title));
 for(const [label,value] of fields) card.append(el('p',label+': '+(value||'—')));
 const row=el('div');const select=el('select');select.setAttribute('aria-label','Update request status');
 for(const value of ['new','contacted','confirmed','completed','cancelled']){const option=el('option',value);option.value=value;if(value===statusValue)option.selected=true;select.append(option);}
 const button=el('button','Save status','admin-button secondary');button.type='button';
 button.addEventListener('click',async()=>{try{await updateDoc(doc(db,collectionName,id),{status:select.value});status('Status updated.');}catch(e){status('Update failed: '+e.message);}});
 row.append(select,button);card.append(row);return card;
}
async function loadCollection(name,target,kind){
 const snap=await getDocs(query(collection(db,name),orderBy('createdAt','desc'),limit(100)));
 $(target).replaceChildren();
 snap.forEach(item=>{const d=item.data();let fields;
 if(kind==='order') fields=[['Phone',d.phone],['Order type',d.orderType],['Address',d.address],['Items',Array.isArray(d.cart)?d.cart.map(x=>x.id+' × '+x.qty).join(', '):''],['Request',d.message],['Created',d.createdAt?.toDate?.().toLocaleString()]];
 else fields=[['Phone',d.phone],['Event type',d.type],['Date',d.date],['Guests',d.guests],['Needs',d.needs],['Created',d.createdAt?.toDate?.().toLocaleString()]];
 $(target).append(recordCard(d.name||'Customer',fields,name,item.id,d.status||'new'));
 });
 return snap.size;
}
async function refresh(){
 try{const [orders,parties]=await Promise.all([loadCollection('orderRequests','ordersList','order'),loadCollection('partyEnquiries','partiesList','party')]);$('orderCount').textContent=orders;$('partyCount').textContent=parties;status('Showing latest '+orders+' orders and '+parties+' party enquiries.');}
 catch(e){status('Could not load dashboard data. Check Firestore rules and admin access. '+e.message);}
}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();$('loginStatus').textContent='Signing in…';try{await signInWithEmailAndPassword(auth,$('email').value,$('password').value);$('loginStatus').textContent='';}catch(err){$('loginStatus').textContent='Sign in failed: '+err.message;}});
$('logoutBtn').addEventListener('click',()=>signOut(auth));
if(!isFirebaseConfigured){$('configNotice').hidden=false;$('loginPanel').hidden=true;}
else{
 const app=getApps().length?getApp():initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);
 onAuthStateChanged(auth,async user=>{if(!user){$('dashboard').hidden=true;$('loginPanel').hidden=false;return;}try{const token=await user.getIdTokenResult(true);if(token.claims.admin!==true){await signOut(auth);$('loginStatus').textContent='This account is not authorized as an administrator.';return;}$('loginPanel').hidden=true;$('dashboard').hidden=false;$('signedInAs').textContent='Signed in: '+(user.email||'admin');await refresh();}catch(e){$('loginStatus').textContent='Access check failed: '+e.message;await signOut(auth);}});
}
