// Copy buttons + demo toggles. Core content works without this file.
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const v = btn.getAttribute('data-copy') || '';
    try {
      await navigator.clipboard.writeText(v);
      btn.textContent = 'Copiado';
    } catch {
      window.prompt('Copia la dirección:', v);
      return;
    }
    setTimeout(() => { btn.textContent = 'Copiar'; }, 1600);
  });
});

// Demo: show the honest empty state on index.html
const emptyToggle = document.querySelector('[data-toggle-empty]');
if (emptyToggle) {
  emptyToggle.addEventListener('click', () => {
    const grid = document.querySelector('[data-server-grid]');
    const empty = document.querySelector('[data-server-empty]');
    const showingEmpty = empty && !empty.hasAttribute('hidden');
    if (showingEmpty) {
      empty.setAttribute('hidden', '');
      if (grid) grid.removeAttribute('hidden');
      emptyToggle.textContent = 'Ver estado vacío';
    } else {
      if (grid) grid.setAttribute('hidden', '');
      if (empty) empty.removeAttribute('hidden');
      emptyToggle.textContent = 'Ver servidores';
    }
  });
}

// Demo: whitelist form validation in Spanish (mirrors the Astro backend rules)
const wlForm = document.querySelector('[data-whitelist-form]');
if (wlForm) {
  wlForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const get = (n) => wlForm.elements[n] ? String(wlForm.elements[n].value).trim() : '';
    const errors = {};
    if (!/^[A-Za-z0-9_]{3,16}$/.test(get('mc_username'))) errors.mc_username = 'Usa 3–16 letras, números o guion bajo, como en el juego.';
    if (get('real_name').length < 2) errors.real_name = 'Escribe tu nombre y apellidos.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(get('email'))) errors.email = 'Revisa el correo, le falta algo (ej. nombre@correo.es).';
    if (!/^[+\d][\d\s.\-]{5,}$/.test(get('phone'))) errors.phone = 'Escribe un teléfono válido con al menos 6 dígitos.';
    if (!get('region')) errors.region = 'Elige tu región de la lista.';
    if (!get('origin')) errors.origin = 'Cuéntanos cómo nos conociste.';
    if (get('message').length > 500) errors.message = 'El mensaje no puede pasar de 500 caracteres.';

    wlForm.querySelectorAll('[data-err]').forEach((p) => { p.textContent = ''; });
    wlForm.querySelectorAll('[aria-invalid]').forEach((el) => { el.removeAttribute('aria-invalid'); });
    const summary = wlForm.querySelector('[data-error-summary]');
    if (summary) summary.setAttribute('hidden', '');

    const keys = Object.keys(errors);
    if (keys.length > 0) {
      keys.forEach((k) => {
        const input = wlForm.elements[k];
        const p = wlForm.querySelector(`[data-err="${k}"]`);
        if (input) input.setAttribute('aria-invalid', 'true');
        if (p) p.textContent = errors[k];
      });
      if (summary) {
        summary.removeAttribute('hidden');
        summary.querySelector('[data-error-count]').textContent = String(keys.length);
      }
      const first = wlForm.elements[keys[0]];
      if (first) first.focus();
      return;
    }
    const name = get('mc_username');
    wlForm.setAttribute('hidden', '');
    const ok = document.querySelector('[data-whitelist-ok]');
    if (ok) {
      ok.removeAttribute('hidden');
      const who = ok.querySelector('[data-ok-name]');
      if (who) who.textContent = name;
    }
  });
}

// Demo: admin login + review actions (static preview only)
const adminLogin = document.querySelector('[data-admin-login-form]');
if (adminLogin) {
  adminLogin.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const card = document.querySelector('[data-admin-login]');
    if (card) card.setAttribute('hidden', '');
    const panel = document.querySelector('[data-admin-panel]');
    if (panel) panel.removeAttribute('hidden');
  });
}
document.querySelectorAll('[data-review]').forEach((form) => {
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const action = ev.submitter ? ev.submitter.value : 'approved';
    const row = form.closest('tr');
    const status = row ? row.querySelector('[data-row-status]') : null;
    if (status) status.textContent = action === 'approved' ? 'Aprobada (demo)' : 'Rechazada (demo)';
    form.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  });
});
