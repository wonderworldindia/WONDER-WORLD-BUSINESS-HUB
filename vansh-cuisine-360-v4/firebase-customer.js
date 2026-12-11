import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getFirestore,collection,addDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
// Paste the apiKey from Firebase Console Web App config into this value before publishing.
const cfg={apiKey:'PASTE_API_KEY',authDomain:'vansh-cuisine-360-v5.firebaseapp.com',projectId:'vansh-cuisine-360-v5',storageBucket:'vansh-cuisine-360-v5.firebasestorage.app',messagingSenderId:'310619990515',appId:'1:310619990515:web:adfcced8ed51652f398a86'};
const app=initializeApp(cfg),db=getFirestore(app);
const clean=(d,kind)=>kind==='order'?{name:d.name,phone:d.phone,orderType:d.orderType,address:d.address,landmark:d.landmark,instructions:d.instructions,cart:d.cart,message:d.message,status:'new',createdAt:serverTimestamp()}:{name:d.name,phone:d.phone,type:d.type,date:d.date,guests:d.guests,needs:d.needs,message:d.message,status:'new',createdAt:serverTimestamp()};
document.getElementById('checkoutForm')?.addEventListener('submit',async()=>{
  await new Promise(resolve=>setTimeout(resolve,0));
  try{const d=window.VC360GetOrderPayload?.();if(!d||!d.name||!d.cart?.length)return;await addDoc(collection(db,'orderRequests'),clean(d,'order'));}
  catch(e){const t=document.getElementById('toast');if(t){t.textContent='Order could not sync to the owner dashboard. Please contact the restaurant on WhatsApp.';t.classList.add('show');}}
});
document.getElementById('partyForm')?.addEventListener('submit',async()=>{
  await new Promise(resolve=>setTimeout(resolve,0));
  try{const d=window.VC360GetPartyPayload?.();if(!d||!d.name)return;await addDoc(collection(db,'partyEnquiries'),clean(d,'party'));}
  catch(e){const t=document.getElementById('toast');if(t){t.textContent='Enquiry could not sync. Please contact the restaurant on WhatsApp.';t.classList.add('show');}}
});
