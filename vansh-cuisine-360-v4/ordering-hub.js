'use strict';
/* VANSH CUISINE 360 — unified ordering hub. Uses the existing V4 menu/cart/checkout flow. */
(() => {
  const $ = (s, r=document) => r.querySelector(s);
  const create = (tag, cls, text) => { const el=document.createElement(tag); if(cls) el.className=cls; if(text!==undefined) el.textContent=text; return el; };
  function mount() {
    if ($('#vcOrderingHub')) return;
    const host=create('section','vc-ordering-hub panel');
    host.id='vcOrderingHub';
    const head=create('div','vc-ordering-head');
    const copy=create('div');
    copy.append(create('p','kicker','ORDER YOUR WAY · VANSH CUISINE 360'));
    copy.append(create('h2','','Table Ordering & Online Ordering'));
    copy.append(create('p','muted','Choose dine-in table service or place a takeaway / home-delivery order using the existing menu and checkout.'));
    head.append(copy);
    const cards=create('div','vc-ordering-cards');
    const table=create('article','vc-ordering-card');
    table.append(create('span','vc-ordering-icon','🍽️'));
    table.append(create('h3','','Order at your table'));
    table.append(create('p','muted','Scan your table QR or enter your table number, then add dishes to your cart.'));
    const tableForm=create('form','vc-ordering-form');
    const tableLabel=create('label','','Table number');
    tableLabel.htmlFor='vcHubTable';
    const tableSelect=create('select');
    tableSelect.id='vcHubTable';
    tableSelect.required=true;
    tableSelect.append(new Option('Select table',''));
    for(let n=1;n<=12;n++) tableSelect.append(new Option('Table '+n,String(n)));
    tableForm.append(tableLabel,tableSelect);
    const tableBtn=create('button','gold','Start table order');
    tableBtn.type='submit';
    tableForm.append(tableBtn);
    tableForm.addEventListener('submit',e=>{
      e.preventDefault();
      if(!tableSelect.value) return;
      const orderType=$('#orderType'), existing=$('#tableNumber');
      if(orderType) { orderType.value='Dine-in / Table Service'; orderType.dispatchEvent(new Event('change',{bubbles:true})); }
      if(existing) existing.value=tableSelect.value;
      const params=new URLSearchParams(location.search); params.set('table',tableSelect.value);
      history.replaceState({},'',location.pathname+'?'+params.toString()+location.hash);
      const menuNav=$('[data-view="menu"]'); if(menuNav) menuNav.click();
      else location.hash='menu';
      const note=$('#vcOrderingNotice'); if(note) note.textContent='Table '+tableSelect.value+' selected. Add dishes and continue to checkout.';
    });
    table.append(tableForm);
    const online=create('article','vc-ordering-card');
    online.append(create('span','vc-ordering-icon','🛵'));
    online.append(create('h3','','Online ordering'));
    online.append(create('p','muted','Browse all 181 menu items. Choose takeaway or home delivery in checkout and send your order to the restaurant.'));
    const onlineBtn=create('button','gold','Browse menu & order');
    onlineBtn.type='button';
    onlineBtn.addEventListener('click',()=>{const nav=$('[data-view="menu"]'); if(nav) nav.click();});
    online.append(onlineBtn);
    const cartBtn=create('button','outline','Go to checkout');
    cartBtn.type='button';
    cartBtn.addEventListener('click',()=>{const nav=$('[data-view="cart"]'); if(nav) nav.click();});
    online.append(cartBtn);
    cards.append(table,online);
    const notice=create('p','vc-ordering-notice muted','Orders continue through the existing V4 cart and WhatsApp checkout. Live multi-device order sync and payment processing require Firebase/backend setup.');
    notice.id='vcOrderingNotice';
    host.append(head,cards,notice);
    const home=$('#view-home');
    const hero=home && home.querySelector('.hero-stage');
    if(hero) hero.insertAdjacentElement('afterend',host);
    else if(home) home.prepend(host);
    else { const main=$('#main-content'); if(main) main.prepend(host); }
    const applyLanguage=()=>{
      const hi=document.documentElement.lang==='hi';
      const text={
        title:hi?'टेबल ऑर्डरिंग और ऑनलाइन ऑर्डरिंग':'Table Ordering & Online Ordering',
        intro:hi?'टेबल पर भोजन करें या टेकअवे / होम डिलीवरी ऑर्डर करें।':'Choose dine-in table service or place a takeaway / home-delivery order using the existing menu and checkout.',
        tableTitle:hi?'टेबल पर ऑर्डर करें':'Order at your table',
        tableDesc:hi?'टेबल QR स्कैन करें या टेबल नंबर चुनें, फिर मेन्यू से व्यंजन जोड़ें।':'Scan your table QR or enter your table number, then add dishes to your cart.',
        tableLabel:hi?'टेबल नंबर':'Table number',
        select:hi?'टेबल चुनें':'Select table',
        start:hi?'टेबल ऑर्डर शुरू करें':'Start table order',
        onlineTitle:hi?'ऑनलाइन ऑर्डर':'Online ordering',
        onlineDesc:hi?'181 व्यंजनों में से चुनें। चेकआउट में टेकअवे या होम डिलीवरी चुनें।':'Browse all 181 menu items. Choose takeaway or home delivery in checkout and send your order to the restaurant.',
        browse:hi?'मेन्यू देखें और ऑर्डर करें':'Browse menu & order',
        checkout:hi?'चेकआउट पर जाएँ':'Go to checkout',
        notice:hi?'ऑर्डर मौजूदा V4 कार्ट और WhatsApp चेकआउट से भेजे जाते हैं। लाइव मल्टी-डिवाइस ऑर्डर और भुगतान के लिए Firebase / Backend सेटअप जरूरी है।':'Orders continue through the existing V4 cart and WhatsApp checkout. Live multi-device order sync and payment processing require Firebase/backend setup.'
      };
      $('h2',host).textContent=text.title;
      $('p.muted',head).textContent=text.intro;
      const titles=host.querySelectorAll('h3');
      titles[0].textContent=text.tableTitle; titles[1].textContent=text.onlineTitle;
      const desc=host.querySelectorAll('.vc-ordering-card > p');
      desc[0].textContent=text.tableDesc; desc[1].textContent=text.onlineDesc;
      tableLabel.textContent=text.tableLabel;
      tableSelect.options[0].textContent=text.select;
      tableBtn.textContent=text.start; onlineBtn.textContent=text.browse; cartBtn.textContent=text.checkout;
      notice.textContent=text.notice;
    };
    applyLanguage();
    new MutationObserver(applyLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
