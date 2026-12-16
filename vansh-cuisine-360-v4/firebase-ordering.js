import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, updateDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDG6W7eFg94f7kaN-WeJGYPKLsVUURgr-Y',
  authDomain: 'vansh-cuisine-360-v5.firebaseapp.com',
  projectId: 'vansh-cuisine-360-v5',
  storageBucket: 'vansh-cuisine-360-v5.firebasestorage.app',
  messagingSenderId: '310619990515',
  appId: '1:310619990515:web:adfcced8ed51652f398a86',
  measurementId: 'G-YMNHSXR2Q6'
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let stopOrders = null;
const $ = (s,r=document)=>r.querySelector(s);
const safe = v => String(v ?? '').slice(0,500);
function mountCustomerAuth(){
  const hub=$('#vcOrderingHub');
  if(!hub || $('#vcCustomerAuth')) return;
  const panel=document.createElement('section'); panel.id='vcCustomerAuth'; panel.className='vc-customer-auth';
  const title=document.createElement('h3'); title.textContent='Customer Account / ग्राहक खाता';
  const info=document.createElement('p'); info.id='vcCustomerAuthState'; info.className='muted'; info.textContent='Register or sign in to link orders to your account.';
  const form=document.createElement('form'); form.className='vc-cloud-login';
  const email=document.createElement('input'); email.type='email'; email.required=true; email.autocomplete='email'; email.placeholder='Email address';
  const password=document.createElement('input'); password.type='password'; password.required=true; password.minLength=6; password.autocomplete='current-password'; password.placeholder='Password (min 6 characters)';
  const login=document.createElement('button'); login.type='submit'; login.className='gold'; login.textContent='Sign in';
  const register=document.createElement('button'); register.type='button'; register.className='outline'; register.textContent='Create account';
  const logout=document.createElement('button'); logout.type='button'; logout.className='outline'; logout.textContent='Sign out';
  form.append(email,password,login,register,logout); panel.append(title,info,form); hub.append(panel);
  form.addEventListener('submit',async e=>{e.preventDefault();login.disabled=true;try{await signInWithEmailAndPassword(auth,email.value.trim(),password.value);info.textContent='Signed in. Orders will be linked to your account.';}catch(err){info.textContent='Sign-in failed: '+safe(err.message);}finally{login.disabled=false;}});
  register.addEventListener('click',async()=>{register.disabled=true;try{await createUserWithEmailAndPassword(auth,email.value.trim(),password.value);info.textContent='Account created. You can now place orders.';}catch(err){info.textContent='Registration failed: '+safe(err.message);}finally{register.disabled=false;}});
  logout.addEventListener('click',async()=>{await signOut(auth);info.textContent='Signed out. Guest checkout uses anonymous sign-in.';});
}
function cloudPanel(){
  const kitchen=document.querySelector('#view-kitchen .wrap');
  if(!kitchen || $('#vcCloudKds')) return;
  const panel=document.createElement('section');
  panel.id='vcCloudKds'; panel.className='panel vc-cloud-panel';
  const title=document.createElement('h2'); title.textContent='Cloud Kitchen & Staff Login';
  const info=document.createElement('p'); info.id='vcCloudAuthState'; info.className='muted'; info.textContent='Sign in with an authorized staff account to see shared orders.';
  const form=document.createElement('form'); form.id='vcCloudLogin'; form.className='vc-cloud-login';
  const email=document.createElement('input'); email.type='email'; email.required=true; email.autocomplete='username'; email.placeholder='Staff email';
  const password=document.createElement('input'); password.type='password'; password.required=true; password.autocomplete='current-password'; password.placeholder='Password';
  const login=document.createElement('button'); login.type='submit'; login.className='gold'; login.textContent='Staff sign in';
  const logout=document.createElement('button'); logout.type='button'; logout.className='outline'; logout.textContent='Sign out';
  form.append(email,password,login,logout);
  const status=document.createElement('p'); status.id='vcCloudRole'; status.className='muted small-note';
  const list=document.createElement('div'); list.id='vcCloudOrderList'; list.className='vc-cloud-orders';
  panel.append(title,info,form,status,list); kitchen.append(panel);
  form.addEventListener('submit',async e=>{
    e.preventDefault(); login.disabled=true;
    try { await signInWithEmailAndPassword(auth,email.value.trim(),password.value); status.textContent='Signed in. Checking staff role…'; }
    catch(err){ status.textContent='Sign-in failed: '+safe(err.message); }
    finally{login.disabled=false;}
  });
  logout.addEventListener('click',()=>signOut(auth));
}
function renderCloudOrders(rows){
  const list=$('#vcCloudOrderList'); if(!list)return;
  list.replaceChildren();
  if(!rows.length){const p=document.createElement('p');p.className='muted';p.textContent='No cloud orders yet.';list.append(p);return;}
  rows.forEach(order=>{
    const card=document.createElement('article');card.className='vc-cloud-order';
    const heading=document.createElement('strong');heading.textContent=(order.orderType==='Dine-in / Table Service'?'Table '+(order.tableNumber||'?'):order.orderType||'Order')+' · '+(order.status||'new').toUpperCase();
    const details=document.createElement('p');details.textContent=safe(order.customerName||'Guest')+' · '+safe(order.customerPhone||'')+' · '+(Array.isArray(order.items)?order.items.map(i=>(i.qty||1)+'× '+safe(i.name)).join(', '):'');
    const actions=document.createElement('div');actions.className='vc-cloud-actions';
    [['preparing','Start preparing'],['ready','Mark ready'],['completed','Complete']].forEach(([value,label])=>{const b=document.createElement('button');b.type='button';b.className='outline';b.textContent=label;b.addEventListener('click',async()=>{try{await updateDoc(doc(db,'orders',order.id),{status:value,updatedAt:serverTimestamp()});}catch(err){const s=$('#vcCloudRole');if(s)s.textContent='Update failed: '+safe(err.message);}});actions.append(b);});
    card.append(heading,details,actions);list.append(card);
  });
}
function watchCloudOrders(){
  if(stopOrders)stopOrders();
  const q=query(collection(db,'orders'),orderBy('createdAt','desc'));
  stopOrders=onSnapshot(q,snap=>renderCloudOrders(snap.docs.map(d=>({id:d.id,...d.data()}))),err=>{const s=$('#vcCloudRole');if(s)s.textContent='Cloud orders unavailable: '+safe(err.message);});
}
async function ensureCustomerAuth(){
  if(auth.currentUser)return auth.currentUser;
  const credential=await signInAnonymously(auth);
  return credential.user;
}
async function saveOrder(order){
  try{
    const user=await ensureCustomerAuth();
    const payload={
      customerId:user.uid,
      customerName:safe(order.customerName),
      customerPhone:safe(order.customerPhone),
      items:Array.isArray(order.items)?order.items.map(i=>({id:safe(i.id),name:safe(i.name),qty:Number(i.qty)||1,price:i.price===null?null:Number(i.price),priceType:safe(i.priceType),lineTotal:i.lineTotal===null?null:Number(i.lineTotal)})):[],
      subtotal:Number(order.subtotal)||0,
      orderType:safe(order.orderType),
      status:'new',
      createdAt:serverTimestamp(),
      updatedAt:serverTimestamp()
    };
    if(order.tableNumber)payload.tableNumber=Number(order.tableNumber);
    if(order.deliveryAddress)payload.deliveryAddress=safe(order.deliveryAddress);
    if(order.instructions)payload.instructions=safe(order.instructions);
    const ref=await addDoc(collection(db,'orders'),payload);
    return {ok:true,id:ref.id};
  }catch(err){return {ok:false,message:safe(err.message)};}
}
onAuthStateChanged(auth,async user=>{
  cloudPanel();
  mountCustomerAuth();
  const info=$('#vcCloudAuthState'),roleLine=$('#vcCloudRole');
  if(!user){if(stopOrders){stopOrders();stopOrders=null;}if(info)info.textContent='Signed out. Staff sign-in is required for shared kitchen tickets.';return;}
  if(user.isAnonymous){if(info)info.textContent='Guest ordering session active. Orders use a private anonymous customer identity.';const customer=$('#vcCustomerAuthState');if(customer)customer.textContent='Guest checkout active. Sign in or register to link orders to your account.';return;}
  try{
    const token=await user.getIdTokenResult(true),role=token.claims.role||'';
    if(info)info.textContent='Signed in: '+safe(user.email||'staff account'); const customer=$('#vcCustomerAuthState'); if(customer)customer.textContent='Signed in as '+safe(user.email||'customer')+'. Orders will be linked to this account.';
    if(roleLine)roleLine.textContent=role?'Verified staff role: '+role:'No staff role assigned. Owner must assign a secure custom claim.';
    if(['owner','manager','kitchen','waiter','delivery'].includes(role))watchCloudOrders();
    else if(stopOrders){stopOrders();stopOrders=null;}
  }catch(err){if(roleLine)roleLine.textContent='Could not verify staff role: '+safe(err.message);}
});
window.VC360Firebase={saveOrder,signOut:()=>signOut(auth)};
cloudPanel();
