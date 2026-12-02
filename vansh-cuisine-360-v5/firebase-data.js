import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getFirestore, collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';
function dbOrNull(){ if(!isFirebaseConfigured) return null; const app=getApps().length?getApp():initializeApp(firebaseConfig); return getFirestore(app); }
function clean(value,max=500){return String(value??'').replace(/[\\u0000-\\u001F\\u007F]/g,' ').trim().slice(0,max);}
export async function saveOrderRequest(payload){
 const db=dbOrNull(); if(!db) return {saved:false,reason:'firebase-not-configured'};
 const customer=payload?.customer||{};
 const cart=Array.isArray(payload?.cart)?payload.cart.slice(0,40).map(x=>({id:clean(x.id,40),qty:Math.max(1,Math.min(99,Number(x.qty)||1))})):[];
 if(!clean(customer.name,80)||!/^\\+?[0-9 -]{10,16}$/.test(clean(customer.phone,20))||!cart.length) throw new Error('Invalid order request');
 return addDoc(collection(db,'orderRequests'),{name:clean(customer.name,80),phone:clean(customer.phone,20),orderType:clean(customer.orderType,40),address:clean(customer.address,300),landmark:clean(customer.landmark,120),instructions:clean(customer.instructions,300),cart,message:clean(payload.message,4000),status:'new',createdAt:serverTimestamp()});
}
export async function savePartyEnquiry(payload){
 const db=dbOrNull(); if(!db) return {saved:false,reason:'firebase-not-configured'};
 const date=clean(payload?.date,10);
 if(!clean(payload?.name,80)||!/^\\+?[0-9 -]{10,16}$/.test(clean(payload?.phone,20))||!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) throw new Error('Invalid party enquiry');
 return addDoc(collection(db,'partyEnquiries'),{name:clean(payload.name,80),phone:clean(payload.phone,20),type:clean(payload.type,80),date,guests:clean(payload.guests,20),needs:clean(payload.needs,1000),message:clean(payload.message,4000),status:'new',createdAt:serverTimestamp()});
}
