const API = '/api';
const TOKEN_KEY = 'legaldeck_token';
const USER_KEY = 'legaldeck_user';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

document.addEventListener('DOMContentLoaded', () => {
  initSmoothScroll();
  initAuth();
  initSearch();
  initBooking();
  initUpload();
  initComingSoon();
  renderAuth();
  if (store.get(TOKEN_KEY)) refreshLists();
});

/* ---------- API helper ---------- */
async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = store.get(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(API + path, {
    method,
    headers,
    body: form || (body ? JSON.stringify(body) : undefined),
  });

  if (res.status === 401 && token) logout(false);
  return res;
}

async function jsonOrError(res) {
  let data = {};
  try { data = await res.json(); } catch { /* no body */ }
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

/* ---------- Auth ---------- */
function isLoggedIn() { return !!store.get(TOKEN_KEY); }

function requireLogin() {
  if (isLoggedIn()) return true;
  showMessage('Please log in first.', 'error');
  document.getElementById('account').scrollIntoView({ behavior: 'smooth' });
  return false;
}

function renderAuth() {
  const loggedIn = isLoggedIn();
  document.getElementById('auth-out').classList.toggle('hidden', loggedIn);
  document.getElementById('auth-in').classList.toggle('hidden', !loggedIn);
  document.getElementById('whoami').textContent = store.get(USER_KEY) || '';
  if (!loggedIn) {
    renderList('booking-list', [], 'Log in to see your bookings.');
    renderList('upload-list', [], 'Log in to see your documents.');
  }
}

function saveSession({ token, username }) {
  store.set(TOKEN_KEY, token);
  store.set(USER_KEY, username);
  renderAuth();
  refreshLists();
}

function logout(announce = true) {
  store.del(TOKEN_KEY);
  store.del(USER_KEY);
  renderAuth();
  if (announce) showMessage('Logged out.', 'info');
}

function initAuth() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      document.getElementById('login-form').classList.toggle('hidden', tab.dataset.tab !== 'login');
      document.getElementById('register-form').classList.toggle('hidden', tab.dataset.tab !== 'register');
    });
  });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await jsonOrError(await api('/auth/login', {
        method: 'POST',
        body: {
          username: document.getElementById('login-user').value,
          password: document.getElementById('login-pass').value,
        },
      }));
      e.target.reset();
      saveSession(data);
      showMessage(`Welcome back, ${data.username}.`, 'success');
    } catch (err) { showMessage(err.message, 'error'); }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await jsonOrError(await api('/auth/register', {
        method: 'POST',
        body: {
          username: document.getElementById('reg-user').value,
          password: document.getElementById('reg-pass').value,
        },
      }));
      e.target.reset();
      saveSession(data);
      showMessage('Account created. You are logged in.', 'success');
    } catch (err) { showMessage(err.message, 'error'); }
  });

  document.getElementById('logout-btn').addEventListener('click', () => logout());
}

/* ---------- Lists ---------- */
function renderList(id, items, emptyText, buildItem) {
  const ul = document.getElementById(id);
  ul.textContent = '';
  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = emptyText;
    ul.appendChild(li);
    return;
  }
  items.forEach((item) => ul.appendChild(buildItem(item)));
}

function listItem(title, subtitle, actionLabel, onAction, danger) {
  const li = document.createElement('li');
  const span = document.createElement('span');
  span.textContent = title;
  const small = document.createElement('small');
  small.textContent = subtitle;
  span.appendChild(small);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = actionLabel;
  if (danger) btn.className = 'danger';
  btn.addEventListener('click', onAction);
  li.append(span, btn);
  return li;
}

async function refreshLists() {
  await Promise.all([loadBookings(), loadUploads()]);
}

async function loadBookings() {
  try {
    const bookings = await jsonOrError(await api('/bookings'));
    renderList('booking-list', bookings, 'No bookings yet.', (b) =>
      listItem(
        b.lawyer,
        `${new Date(b.date).toISOString().slice(0, 10)} at ${b.time}`,
        'Cancel',
        async () => {
          try {
            await jsonOrError(await api(`/bookings/${b._id}`, { method: 'DELETE' }));
            showMessage('Booking cancelled.', 'success');
            loadBookings();
          } catch (err) { showMessage(err.message, 'error'); }
        },
        true
      )
    );
  } catch (err) { if (isLoggedIn()) showMessage(err.message, 'error'); }
}

async function loadUploads() {
  try {
    const uploads = await jsonOrError(await api('/uploads'));
    renderList('upload-list', uploads, 'No documents uploaded yet.', (u) =>
      listItem(
        u.originalName,
        `${(u.size / 1024).toFixed(1)} KB${u.description ? ' · ' + u.description : ''}`,
        'Download',
        () => downloadUpload(u)
      )
    );
  } catch (err) { if (isLoggedIn()) showMessage(err.message, 'error'); }
}

async function downloadUpload(u) {
  try {
    const res = await api(`/uploads/${u._id}/download`);
    if (!res.ok) throw new Error('Could not download file');
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = u.originalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (err) { showMessage(err.message, 'error'); }
}

/* ---------- Find a lawyer ---------- */
function initSearch() {
  document.getElementById('find-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const expertise = document.getElementById('expertise').value;
    const location = document.getElementById('location').value.trim();
    const fee = document.getElementById('fee').value;
    if (expertise) params.set('expertise', expertise);
    if (location) params.set('location', location);
    if (fee) params.set('maxFee', fee);

    try {
      const lawyers = await jsonOrError(await api(`/lawyers?${params}`));
      renderList('lawyer-results', lawyers, 'No lawyers match. Try a different city or a higher fee.', (l) =>
        listItem(
          l.name,
          `${l.expertise} · ${l.location} · ${l.experience} yrs · ₹${l.fee}`,
          'Book',
          () => {
            document.getElementById('lawyer-name').value = l.name;
            document.getElementById('book').scrollIntoView({ behavior: 'smooth' });
            showMessage(`Pick a date and time to book ${l.name}.`, 'info');
          }
        )
      );
    } catch (err) { showMessage(err.message, 'error'); }
  });
}

/* ---------- Booking ---------- */
function initBooking() {
  document.getElementById('book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;

    const lawyer = document.getElementById('lawyer-name').value.trim();
    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;
    if (!lawyer || !date || !time) {
      return showMessage('Please fill in all booking details.', 'error');
    }

    try {
      await jsonOrError(await api('/bookings', { method: 'POST', body: { lawyer, date, time } }));
      showMessage(`Consultation booked with ${lawyer} on ${date} at ${time}.`, 'success');
      e.target.reset();
      loadBookings();
    } catch (err) { showMessage(err.message, 'error'); }
  });
}

/* ---------- Upload ---------- */
function initUpload() {
  const fileInput = document.getElementById('case-file');
  fileInput.addEventListener('change', () => {
    const f = fileInput.files[0];
    if (f) showMessage(`Selected file: ${f.name}`, 'info');
  });

  document.getElementById('upload-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireLogin()) return;

    const file = fileInput.files[0];
    if (!file) return showMessage('Please select a file to upload.', 'error');
    if (file.size > 5 * 1024 * 1024) return showMessage('File is larger than 5 MB.', 'error');

    const form = new FormData();
    form.append('description', document.getElementById('description').value);
    form.append('file', file); // file last so the description is available to the server

    try {
      await jsonOrError(await api('/uploads', { method: 'POST', form }));
      showMessage(`File "${file.name}" uploaded successfully.`, 'success');
      e.target.reset();
      loadUploads();
    } catch (err) { showMessage(err.message, 'error'); }
  });
}

/* ---------- Not built yet ---------- */
function initComingSoon() {
  document.querySelectorAll('form[data-soon]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      showMessage(`${form.dataset.soon} isn't available yet.`, 'info');
    });
  });
}

/* ---------- UI helpers ---------- */
function initSmoothScroll() {
  document.querySelectorAll('header nav a').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function showMessage(message, type = 'info') {
  const box = document.createElement('div');
  box.textContent = message;
  box.className = `alert ${type}`;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3500);
}
