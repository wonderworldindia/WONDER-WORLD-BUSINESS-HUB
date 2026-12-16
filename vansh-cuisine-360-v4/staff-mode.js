/* VANSH CUISINE 360 — discreet Hotel Staff Quick Panel
 * Convenience gate only: browser-only PIN is not a secure authorization system.
 */
(() => {
  'use strict';
  const STORE = 'vc360_staff_pin_hash_v1';
  const SESSION = 'vc360_hotel_mode_v1';
  const $ = (id) => document.getElementById(id);
  const hash = async (value) => {
    const bytes = new TextEncoder().encode(String(value));
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  };
  // Staff-panel styles are loaded from the local stylesheet to comply with the page CSP.

  const gate = document.createElement('div');
  gate.id = 'vcStaffGate';
  gate.hidden = true;
  gate.innerHTML = `
    <div class="vc-gate-card" role="dialog" aria-modal="true" aria-labelledby="vcStaffGateTitle">
      <span class="vc-staff-tag">HOTEL STAFF ACCESS</span>
      <h2 id="vcStaffGateTitle">Hotel Mode / होटल मोड</h2>
      <p id="vcStaffGateHelp">Enter a convenience PIN to show staff shortcuts. This PIN is stored only on this device and is NOT secure staff authorization.</p>
      <label for="vcStaffPin">Staff PIN (4–8 digits)</label>
      <input id="vcStaffPin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" autocomplete="off" placeholder="••••">
      <div class="vc-gate-actions"><button id="vcStaffEnter" type="button">Continue</button><button id="vcStaffCancel" type="button">Cancel</button></div>
      <div id="vcStaffError" role="status" aria-live="polite"></div>
    </div>`;
  document.body.append(gate);

  const panel = document.createElement('aside');
  panel.id = 'vcStaffPanel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Hotel staff quick access');
  panel.innerHTML = `
    <span class="vc-staff-tag">HOTEL MODE ACTIVE</span>
    <h2>Hotel Staff Quick Access</h2>
    <p>ये डिवाइस-आधारित शॉर्टकट हैं; ग्राहक डेटा या भुगतान की सुरक्षा के लिए नहीं।</p>
    <div class="vc-staff-grid">
      <button type="button" data-staff-view="menu">🍽️ Open Menu</button>
      <button type="button" data-staff-view="party">🎉 Party Enquiries</button>\n      <button type="button" data-staff-view="kitchen">👨‍🍳 Kitchen Tickets</button>\n      <button type="button" data-staff-view="kitchen" data-staff-delivery>🛵 Delivery Queue</button>
      <button type="button" data-staff-highlight>✨ Highlights</button>
      <button type="button" data-staff-call>📞 Call Restaurant</button>
      <button type="button" data-staff-wa>💬 WhatsApp</button>
    </div>
    <button class="vc-staff-lock" type="button" id="vcStaffLock">🔒 Lock Hotel Mode</button>`;
  document.body.append(panel);

  let taps = 0;
  let tapTimer;
  const brand = document.querySelector('.brand');
  if (brand) {
    brand.addEventListener('click', (event) => {
      taps += 1;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => { taps = 0; }, 1300);
      if (taps >= 5) {
        taps = 0;
        event.preventDefault();
        gate.hidden = false;
        $('vcStaffPin').value = '';
        $('vcStaffError').textContent = '';
        $('vcStaffPin').focus();
      }
    });
    brand.setAttribute('title', 'Hotel staff: tap logo 5 times for staff access');
  }

  const closeGate = () => { gate.hidden = true; };
  $('vcStaffCancel').addEventListener('click', closeGate);
  gate.addEventListener('click', e => { if (e.target === gate) closeGate(); });
  $('vcStaffEnter').addEventListener('click', async () => {
    const pin = $('vcStaffPin').value.trim();
    if (!/^\d{4,8}$/.test(pin)) {
      $('vcStaffError').textContent = 'कृपया 4 से 8 अंकों का PIN दर्ज करें।';
      return;
    }
    try {
      const saved = localStorage.getItem(STORE);
      const candidate = await hash(pin);
      if (!saved) {
        localStorage.setItem(STORE, candidate);
        sessionStorage.setItem(SESSION, '1');
        openStaffPanel();
        closeGate();
        return;
      }
      if (candidate !== saved) {
        $('vcStaffError').textContent = 'गलत PIN। फिर से प्रयास करें।';
        $('vcStaffPin').select();
        return;
      }
      sessionStorage.setItem(SESSION, '1');
      openStaffPanel();
      closeGate();
    } catch {
      $('vcStaffError').textContent = 'इस ब्राउज़र में PIN सुविधा उपलब्ध नहीं है।';
    }
  });
  $('vcStaffPin').addEventListener('keydown', e => { if (e.key === 'Enter') $('vcStaffEnter').click(); });
  function openStaffPanel() { panel.hidden = false; }
  function lockStaffPanel() { sessionStorage.removeItem(SESSION); panel.hidden = true; }
  $('vcStaffLock').addEventListener('click', lockStaffPanel);
  panel.querySelectorAll('[data-staff-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nav = document.querySelector('[data-view="' + btn.dataset.staffView + '"]');
      if (nav) nav.click();
      panel.hidden = true;
    });
  });
  panel.querySelector('[data-staff-delivery]').addEventListener('click', () => {
    const nav = document.querySelector('[data-view="kitchen"]');
    if (nav) nav.click();
    panel.hidden = true;
    window.setTimeout(() => {
      const tickets = document.getElementById('vcKdsGrid');
      if (tickets) tickets.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  });
  panel.querySelector('[data-staff-highlight]').addEventListener('click', () => {
    const home = document.querySelector('[data-view="home"]');
    if (home) home.click();
    panel.hidden = true;
    window.setTimeout(() => {
      const highlights = document.getElementById('specials-heading') || document.getElementById('specialsGrid');
      if (highlights) highlights.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
  });
  panel.querySelector('[data-staff-call]').addEventListener('click', () => { location.href = 'tel:8104689152'; });
  panel.querySelector('[data-staff-wa]').addEventListener('click', () => { window.open('https://wa.me/9368576483', '_blank', 'noopener'); });
  if (sessionStorage.getItem(SESSION) === '1') openStaffPanel();
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGate(); });
})();
