/* ═══════════════════════════════════════════════════════════════════════════
   RESERVATION PAGE JS
═══════════════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  // Set minimum date to today
  const dateInput = document.getElementById('res-date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;

    // Default to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.value = tomorrow.toISOString().split('T')[0];
  }

  const form = document.getElementById('reservation-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = document.getElementById('reserve-submit-btn');
    submitBtn.textContent = '⏳ Processing...';
    submitBtn.disabled = true;

    const name      = document.getElementById('res-name').value.trim();
    const phone     = document.getElementById('res-phone').value.trim();
    const email     = document.getElementById('res-email').value.trim();
    const date      = document.getElementById('res-date').value;
    const time_slot = document.getElementById('res-time').value;
    const guests    = document.getElementById('res-guests').value;
    const seating   = document.querySelector('input[name="seating"]:checked')?.value || 'indoor';
    const occasion  = document.querySelector('input[name="occasion"]:checked')?.value || '';
    const note      = document.getElementById('res-note').value.trim();

    // Validation
    if (!name) { showToast('Please enter your name', 'error'); resetBtn(submitBtn); return; }
    if (!phone || phone.length < 10) { showToast('Enter a valid phone number', 'error'); resetBtn(submitBtn); return; }
    if (!date)  { showToast('Please select a date', 'error'); resetBtn(submitBtn); return; }
    if (!time_slot) { showToast('Please select a time slot', 'error'); resetBtn(submitBtn); return; }
    if (!guests)    { showToast('Please select number of guests', 'error'); resetBtn(submitBtn); return; }

    const payload = {
      name, phone, email, date, time_slot, guests: parseInt(guests),
      seating, occasion, special_request: note
    };

    const res = await apiPost('/api/reservations', payload);

    if (res.error) {
      showToast(res.error, 'error');
      resetBtn(submitBtn);
    } else {
      // Show success
      form.style.display = 'none';
      const successDiv = document.getElementById('reservation-success');
      successDiv.classList.add('show');
      document.getElementById('booking-id-display').textContent = '#' + String(res.reservation.id).padStart(4, '0');
      showToast('Reservation confirmed! 🎉', 'success');
    }
  });
});

function resetBtn(btn) {
  btn.textContent = '📅 Confirm Reservation';
  btn.disabled = false;
}
