/* ═══════════════════════════════════════════════════════════════════════════
   CONTACT PAGE JS
═══════════════════════════════════════════════════════════════════════════ */

// ─── FAQ Accordion ─────────────────────────────────────────────────────────

function toggleFaq(id) {
  const item = document.getElementById(id);
  if (!item) return;

  const isOpen = item.classList.contains('open');

  // Close all
  document.querySelectorAll('.faq-item').forEach(el => el.classList.remove('open'));

  // Open this one if it wasn't open
  if (!isOpen) {
    item.classList.add('open');
  }
}

// ─── Contact Form ──────────────────────────────────────────────────────────

function resetContactForm() {
  document.getElementById('contact-form').reset();
  document.getElementById('contact-success').style.display = 'none';
  document.getElementById('contact-form').style.display = 'block';
  document.getElementById('contact-submit-btn').style.display = 'block';
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const btn = document.getElementById('contact-submit-btn');
    btn.textContent = '⏳ Sending…';
    btn.disabled = true;

    const name      = document.getElementById('ct-name').value.trim();
    const phone     = document.getElementById('ct-phone').value.trim();
    const issue_type = document.querySelector('input[name="issue"]:checked')?.value || 'general';
    const message   = document.getElementById('ct-message').value.trim();

    if (!name) {
      showToast('Please enter your name', 'error');
      btn.textContent = '📩 Send Message';
      btn.disabled = false;
      return;
    }
    if (!message) {
      showToast('Please enter your message', 'error');
      btn.textContent = '📩 Send Message';
      btn.disabled = false;
      return;
    }

    const payload = {
      name,
      phone: phone.includes('@') ? '' : phone,
      email: phone.includes('@') ? phone : '',
      issue_type,
      message
    };

    const res = await apiPost('/api/contact', payload);

    if (res.error) {
      showToast(res.error, 'error');
      btn.textContent = '📩 Send Message';
      btn.disabled = false;
    } else {
      form.style.display = 'none';
      btn.style.display = 'none';
      document.getElementById('contact-success').style.display = 'block';
      showToast('Message sent successfully!', 'success');
    }
  });
});
