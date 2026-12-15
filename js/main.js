/**
 * main.js
 * Handles: FAQ accordion · Any additional page-level init
 *
 * Elite Care Ambulance — elite-ambulance.online
 */

'use strict';

/* ─────────────────────────────────────────────
   FAQ ACCORDION
   Accessible: aria-expanded, aria-controls, hidden attr
───────────────────────────────────────────── */
function initFAQ() {
  const buttons = document.querySelectorAll('.faq-btn');
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const item    = btn.closest('.faq-item');
      const bodyId  = btn.getAttribute('aria-controls');
      const body    = document.getElementById(bodyId);
      const isOpen  = !body.hidden;

      // Close all items first
      buttons.forEach((b) => {
        const i     = b.closest('.faq-item');
        const bBody = document.getElementById(b.getAttribute('aria-controls'));
        i.classList.remove('open');
        b.setAttribute('aria-expanded', 'false');
        bBody.hidden = true;
      });

      // If it was closed, open it
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        body.hidden = false;
      }
    });
  });
}

/* ─────────────────────────────────────────────
   MOBILE NAV TOGGLE
───────────────────────────────────────────── */
function initNav() {
  const toggle = document.getElementById('navToggle');
  const menu   = document.getElementById('navLinks');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });

  // Close menu when clicking a link
  menu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Close menu when clicking outside
  document.addEventListener('click', (e) => {
    if (!menu.contains(e.target) && !toggle.contains(e.target) && menu.classList.contains('open')) {
      menu.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ─────────────────────────────────────────────
   BOOKING FORM — submit via WhatsApp + Email
───────────────────────────────────────────── */
function submitBooking(event) {
  event.preventDefault();

  // --- Rate limiting (30s per session) ---
  const lastSubmit = sessionStorage.getItem('elitecare_last_booking');
  const now = Date.now();
  if (lastSubmit && now - parseInt(lastSubmit, 10) < 30000) {
    alert('⚠️ الرجاء الانتظار 30 ثانية قبل إرسال طلب آخر.');
    return false;
  }

  // --- Honeypot check (dynamic name field must be empty) ---
  const form = document.getElementById('bookingForm');
  const hpField = form ? form.querySelector('input[style*="display:none"]') : null;
  if (hpField && hpField.value !== '') {
    // Bot detected - silently fail but appear to succeed
    console.warn('[EliteCare] Honeypot triggered');
    return false;
  }

  const name    = document.getElementById('bName').value.trim();
  const phoneEl = document.getElementById('bPhone');
  const phone   = phoneEl.value.trim();
  const area    = document.getElementById('bArea').value.trim();
  const service = document.getElementById('bService').value;
  const date    = document.getElementById('bDate').value;
  const time    = document.getElementById('bTime').value;
  const msg     = document.getElementById('bMsg').value.trim();

  if (!name || !phone || !area || !service || !date || !time) return false;

  // Egyptian mobile: 11 digits starting 010/011/012/015.
  // Normalize common formats: spaces/dashes, +20/20 country code.
  const normPhone = phone.replace(/[\s-()]/g, '').replace(/^\+?20(?=1[0125])/, '0');
  const phoneRe = /^01[0125]\d{8}$/;

  if (!phoneRe.test(normPhone)) {
    phoneEl.classList.add('input-error');
    let hint = phoneEl.parentElement.querySelector('.field-error');
    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'field-error';
      phoneEl.parentElement.appendChild(hint);
    }
    hint.textContent = '⚠️ رقم غير صحيح — أدخل رقم موبايل مصري (مثال: 01xxxxxxxxx)';
    phoneEl.focus();
    return false;
  }
  // Clear error state on valid submission
  phoneEl.classList.remove('input-error');
  const oldHint = phoneEl.parentElement.querySelector('.field-error');
  if (oldHint) oldHint.remove();

  const callbackPhone = normPhone; // safe number for callbacks
  const text = `🔖 *حجز خدمة جديدة*
👤 الاسم: ${name}
📞 الهاتف: ${callbackPhone}
📍 المنطقة: ${area}
🛠️ الخدمة: ${service}
📅 التاريخ: ${date}
⏰ الوقت: ${time}
📝 ملاحظات: ${msg || '—'}`;

  const waUrl = `https://wa.me/201060349212?text=${encodeURIComponent(text)}`;

  // Send email via FormSubmit (free, no account needed)
  const formData = new FormData();
  formData.append('name', name);
  formData.append('phone', callbackPhone);
  formData.append('area', area);
  formData.append('service', service);
  formData.append('date', date);
  formData.append('time', time);
  formData.append('message', msg || '—');
  formData.append('_subject', `🔖 حجز جديد: ${service} - ${name}`);
  formData.append('_captcha', 'false');
  formData.append('_template', 'table');

  fetch('https://formsubmit.co/elite.care.ambulance1@gmail.com', {
    method: 'POST',
    body: formData
  }).catch(() => {
    console.error('[EliteCare] FormSubmit failed — user notified');
    alert('⚠️ تعذر إرسال الطلب عبر الموقع.\nاتصل فورًا: 01111456662 أو راسلنا واتساب');
  });

  if (typeof gtag === 'function') {
    gtag('event', 'booking_submit', {
      event_category: 'conversion',
      event_label: service,
      value: 1
    });
  }

  // Record successful submit for rate limiting
  sessionStorage.setItem('elitecare_last_booking', Date.now().toString());

  window.open(waUrl, '_blank', 'noopener,noreferrer');
  return false;
}

/* ─────────────────────────────────────────────
   INIT
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initFAQ();
  initNav();

  // Phone fields: clear validation error state while the user types
  document.querySelectorAll('#bPhone').forEach((el) => {
    el.addEventListener('input', () => {
      el.classList.remove('input-error');
      const hint = el.parentElement.querySelector('.field-error');
      if (hint) hint.remove();
    });
  });
});

// Google Ads conversions — the ClickBan script is placed statically in each
// page's <head> (inject-clickban.js), so no dynamic injection happens here.
(function () {
  if (typeof gtag === 'function') gtag('config', 'AW-18478345071');

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"], a[href*="wa.me"], a[href*="whatsapp"]');
    if (a && typeof gtag === 'function') {
      gtag('event', 'conversion', {
        send_to: 'AW-18478345071/WTeWCJ7yvK4dEO_WlOtE',
        value: 1.0,
        currency: 'EGP'
      });
    }
  });
})();