// Wash & Dip: shared code, customer pages and event handling. Team dashboards are in team.js.
// Data + sign-in: Supabase (supabase.sql, then supabase-update-1.sql). Connection and shop details: config.js.
const SVG = (size, body, cls = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide ${cls}" aria-hidden="true">${body}</svg>`;
const P = {
  house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  list: '<path d="M11 5h10"/><path d="M11 12h10"/><path d="M11 19h10"/><path d="M4 4h1v5"/><path d="M4 9h2"/><path d="M6.5 20H3.4c0-1 2.6-1.925 2.6-3.5a1.5 1.5 0 0 0-2.6-1.02"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  settings: '<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  car: '<path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8"/><path d="M7 14h.01"/><path d="M17 14h.01"/><rect width="18" height="8" x="3" y="10" rx="2"/><path d="M5 18v2"/><path d="M19 18v2"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
  drops: '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  message: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  gift: '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  stamp: '<path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-6 0c0 2 1 2 1 3.5V13"/><path d="M20 15.5a2.5 2.5 0 0 0-2.5-2.5h-11A2.5 2.5 0 0 0 4 15.5V17a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1z"/><path d="M5 22h14"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
};
const I = (k, s = 18) => SVG(s, P[k]);

const STATUS = { 'appointment-requested': 'Awaiting confirmation', 'appointment-confirmed': 'Appointment confirmed', waiting: 'Waiting', washing: 'In service', ready: 'Ready for pickup', collected: 'Collected', cancelled: 'Cancelled' };
const APPOINTMENT = ['appointment-requested', 'appointment-confirmed'], ACTIVE = ['waiting', 'washing', 'ready'];
const peso = n => '₱' + Number(n).toLocaleString('en-PH');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const no = n => 'WD-' + String(n).padStart(3, '0');
const when = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' });
const manila = t => `<strong>${when.format(new Date(t))}</strong> <small>Philippine time</small>`;
const attr = (name, on) => on ? ` ${name}` : '';
// Accepts 0917 123 4567, +63 917 123 4567, 639171234567 → 09171234567.
const normMobile = v => { const d = String(v || '').replace(/\D/g, ''); return /^639\d{9}$/.test(d) ? '0' + d.slice(2) : d; };

const cfg = window.WD_CONFIG || {}, SHOP = window.WD_SHOP || {};
const sb = cfg.url && !cfg.url.startsWith('YOUR_') ? supabase.createClient(cfg.url, cfg.anonKey) : null;
// ?page=live-queue (shop TV), ?page=shop (shop live view), ?page=team (team sign-in), ?page=home (customer page for team members).
const PAGE = new URLSearchParams(location.search).get('page');

let user = null, profile = null, role = null; // role: null = customer, or 'staff' | 'cashier' | 'admin'
const doesJobs = () => role === 'staff' || role === 'admin', takesPay = () => role === 'cashier' || role === 'admin', isAdmin = () => role === 'admin';
const needsProfile = () => !!user && !role && !(profile?.first_name && profile?.last_name && profile?.mobile);
// Everything loaded from the database. `null` queue = not loaded yet.
const D = { services: [], types: [], priceRows: [], queue: null, mine: [], stamps: [], chat: [], work: [], completed: [], archived: [], threads: [], threadTickets: [], people: [], customers: [], fresh: [], team: [], report: null, week: null };
const state = {
  view: PAGE === 'live-queue' ? 'display' : PAGE === 'shop' ? 'shop' : PAGE === 'team' ? 'signin' : 'overview',
  notice: sb ? null : { err: true, text: 'Supabase is not configured yet. Fill in config.js.' }, offline: null,
  typed: {}, open: {}, // what people typed in each form and which sections are open, so refreshing the page keeps them
  preview: null, editing: null, passwordFor: null, thread: null, person: null, search: '', customerSearch: '', reportDate: new Date(Date.now() + 288e5).toISOString().slice(0, 10), expense: null,
  authMode: 'signin', email: '', form: {},
};
const typed = (key, name, fallback = '') => state.typed[key]?.[name] ?? fallback;

// ---------- Loading ----------
const ask = async query => { const { data, error } = await query; if (error) throw error; return data; };
const tickets = () => sb.from('tickets').select('*');
let catalogAt = 0, loadNo = 0;
async function load() {
  const next = {}, jobs = [], v = state.view;
  const get = (name, query, shape = x => x) => jobs.push(ask(query).then(x => { next[name] = shape(x); }));
  get('queue', sb.rpc('public_queue'));
  // The price list rarely changes, so it isn't downloaded on every refresh.
  if (v !== 'display' && Date.now() - catalogAt > 12e4) {
    get('services', sb.from('services').select('*').order('position'));
    get('types', sb.from('vehicle_types').select('*').order('position'));
    get('priceRows', sb.from('service_prices').select('*'));
  }
  if (user && (v !== 'display' || PAGE !== 'live-queue')) { // the shop's queue screen only needs the queue
    if (!TEAM[v]) get('mine', tickets().eq('customer_id', user.id).order('ticket_no', { ascending: false }).limit(50));
    if (['overview', 'tickets'].includes(v)) get('stamps', sb.from('loyalty_log').select('*').order('id', { ascending: false }));
    get('threads', sb.rpc('chat_threads'));
    if (isAdmin() && (v === 'overview' || v === 'admin')) {
      const date = state.reportDate, from = new Date(date + 'T00:00:00+08:00');
      jobs.push(Promise.all([
        ask(sb.from('tickets').select('ticket_no,total,paid_via').eq('paid', true).gte('paid_at', from.toISOString()).lt('paid_at', new Date(+from + 864e5).toISOString()).order('paid_at')),
        ask(sb.from('expenses').select('*').eq('spent_on', date).order('created_at')),
      ]).then(([payments, expenses]) => { next.report = { date, payments, expenses }; }));
    }
    if (v === 'overview' && isAdmin()) {
      const from = manilaDay(Date.now() - 6 * 864e5);
      // shortcut: Supabase returns at most 1,000 rows, newest first. Add it up in the database if a week ever has more payments.
      jobs.push(Promise.all([
        ask(sb.from('tickets').select('total,paid_at,service_name').eq('paid', true).gte('paid_at', from + 'T00:00:00+08:00').order('paid_at', { ascending: false })),
        ask(sb.from('expenses').select('spent_on,amount').gte('spent_on', from)),
      ]).then(([payments, expenses]) => { next.week = { payments, expenses }; }));
    }
    if (v === 'customers') get('customers', sb.rpc('customer_list', { p_search: state.customerSearch }));
    if (role) get('work', tickets().in('status', [...APPOINTMENT, ...ACTIVE]).order('queued_at').order('ticket_no'));
    if (doesJobs()) get('fresh', sb.from('tickets').select('ticket_no,collected_at').eq('status', 'collected').eq('archived', false).gt('collected_at', seen().completed).limit(100));
    const thread = inInbox() ? state.thread : v === 'chat' ? user.id : null;
    if (thread) get('chat', sb.rpc('chat_messages', { p_customer: thread }), x => x.reverse());
    if (inInbox()) {
      if (isAdmin()) get('people', sb.rpc('chat_people', { p_search: state.search }));
      if (thread) get('threadTickets', tickets().eq('customer_id', thread).order('ticket_no', { ascending: false }).limit(10));
    }
    if (role && TEAM[v]) {
      if (['staff', 'completed'].includes(v)) get('completed', tickets().eq('status', 'collected').eq('archived', false).order('collected_at', { ascending: false }).limit(100));
      if (v === 'archived') get('archived', tickets().eq('archived', true).order('collected_at', { ascending: false }).limit(200));
      if (v === 'admin') get('team', sb.from('staff').select('*').order('email'));
    }
  }
  await Promise.all(jobs);
  if (next.services) catalogAt = Date.now();
  return next;
}
async function refresh() {
  if (!sb) return render();
  const n = ++loadNo;
  try {
    const next = await load();
    if (n !== loadNo) return; // a newer refresh is already on its way
    Object.assign(D, next);
    state.offline = null;
  } catch (e) {
    if (n !== loadNo) return;
    state.offline = ['PGRST202', 'PGRST205', '42703', '42P01'].includes(e.code)
      ? 'The database needs an update: run the newest supabase-update file in Supabase → SQL Editor.' : 'Connection problem. Retrying automatically.';
  }
  // Don't rebuild the page while someone is typing or choosing, and leave half-filled sign-in forms alone.
  if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !AUTH_VIEWS.includes(state.view)) render();
  else paintCounts();
}

// ---------- New-update numbers ----------
// What this person has already looked at.
// shortcut: remembered per browser, move it to the database if people switch devices a lot.
const seenBackup = {};
function seen() {
  const key = 'wd-seen:' + user.id;
  let s = seenBackup[key];
  try { s = JSON.parse(localStorage.getItem(key)) ?? s; } catch { /* storage is blocked */ }
  return s ?? saveSeen({ chats: {}, tickets: {}, completed: new Date().toISOString() });
}
function saveSeen(s) {
  const key = 'wd-seen:' + user.id;
  seenBackup[key] = s;
  try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* storage is blocked */ }
  return s;
}
function markSeen() {
  if (!user || document.hidden) return;
  const s = seen(), was = JSON.stringify(s), v = state.view, message = D.chat.at(-1);
  if (message && (v === 'chat' || v === 'messages')) s.chats[message.customer_id] = message.created_at;
  if (v === 'completed' && D.completed[0]?.collected_at > s.completed) s.completed = D.completed[0].collected_at;
  // Remember each new booking, so a later cancellation by the shop stands out from old cancelled ones.
  for (const t of D.mine) if (['waiting', 'appointment-requested'].includes(t.status)) s.tickets[t.ticket_no] ??= t.status;
  if (v === 'tickets' && D.mine.length) s.tickets = Object.fromEntries(D.mine.map(t => [t.ticket_no, t.status]));
  if (JSON.stringify(s) !== was) saveSeen(s);
}
// Unread = the other side wrote last, and it hasn't been opened here.
const unread = (x, s = seen()) => x.from_shop === (x.customer_id === user.id) && x.created_at > (s.chats[x.customer_id] ?? '');
function counts() {
  if (!user) return {};
  const s = seen(), chat = D.threads.filter(x => unread(x, s)).length;
  const n = { chat, messages: chat, tickets: D.mine.filter(t => (['appointment-confirmed', 'washing', 'ready'].includes(t.status) || (t.status === 'cancelled' && s.tickets[t.ticket_no])) && s.tickets[t.ticket_no] !== t.status).length };
  if (doesJobs()) {
    n.appointments = D.work.filter(t => t.status === 'appointment-requested').length; // stays until someone confirms or cancels it
    n.completed = D.fresh.filter(t => t.collected_at > s.completed).length;
  }
  if (takesPay()) n.cashier = D.work.filter(t => t.gcash_ref && !t.paid).length; // GCash payments to check, stays until handled
  n.shop = (n.appointments ?? 0) + (n.cashier ?? 0);
  n.team = (n.appointments ?? 0) + (n.completed ?? 0) + (n.cashier ?? 0) + (isAdmin() ? 0 : chat); // admins read messages under Chat, not in the Shop dashboard
  return n;
}
const countSpot = name => `<b class="count" data-count="${name}"></b>`;
// Fills the numbers in place, so they also update while someone is typing.
function paintCounts() {
  const n = counts();
  document.querySelectorAll('[data-count]').forEach(el => { const c = n[el.dataset.count]; el.innerHTML = c ? `${c > 99 ? '99+' : c}<span class="sr-only"> new</span>` : ''; });
  const total = role ? n.team + (isAdmin() ? n.chat : 0) : (n.chat ?? 0) + (n.tickets ?? 0);
  document.title = (total ? `(${total}) ` : '') + 'Wash & Dip Autodetailing';
}

const friendly = e => {
  const m = e.message || '';
  if (m.includes('one_active_per_plate')) return 'That plate number is already in the queue.';
  if (m.includes('plate_check') || (e.code === '23502' && m.includes('plate'))) return 'Enter a valid plate number, e.g. ABC 1234.';
  if (e.code === '23505') return m.includes('staff') ? 'That email is already on the team.' : 'That name is already in use.';
  if (/fetch|network/i.test(m)) return 'No connection. Nothing was saved, please try again.';
  return m || 'Please try again.';
};
let busy = false;
// Runs one change, shows the result and reloads. `key` = the form to clear when it worked.
async function run(task, okText, key) {
  if (busy || !sb) return false;
  busy = true;
  document.querySelectorAll('#root button').forEach(b => { b.disabled = true; });
  let error;
  try { ({ error } = await task()); } catch (e) { error = e; }
  busy = false;
  state.notice = error ? { err: true, text: friendly(error) } : okText ? { text: okText } : null;
  if (error) catalogAt = 0; // e.g. "the price has changed": fetch the new one
  else if (key) delete state.typed[key];
  render(true);
  await refresh();
  render();
  return !error;
}
const act = (id, action, p = {}, okText = 'Ticket updated.', key) => run(() => sb.rpc('ticket_action', { p_ticket: id, p_action: action, p }), okText, key);

// ---------- Building blocks ----------
const rowsOf = id => D.types.flatMap(v => { const r = D.priceRows.find(p => p.service_id === id && p.vehicle_type_id === v.id); return r ? [{ id: v.id, name: v.name, price: r.price }] : []; });
// Service + vehicle dropdowns for form `key`. `t` = the ticket being edited, if any.
function picker(key, t, allowed = () => true) {
  const list = D.services.filter(s => allowed(s) && rowsOf(s.id).length);
  const gone = t && !rowsOf(t.service_id).some(r => r.id === t.vehicle_type_id); // no longer on the price list: offer "keep as it is"
  const sid = typed(key, 'service', gone ? '' : t?.service_id);
  const s = list.find(x => x.id === sid) ?? (gone ? null : list[0]);
  const rows = s ? rowsOf(s.id) : [];
  const row = rows.find(r => r.id === typed(key, 'size', t?.vehicle_type_id)) ?? rows[0];
  const service = `<label class="service-field">Service<select name="service" data-redraw>${gone ? `<option value="">${esc(t.service_name)} · ${esc(t.size_label)}</option>` : ''}${list.map(x => `<option value="${x.id}"${attr('selected', x === s)}>${esc(x.name)}</option>`).join('')}</select></label>`;
  const size = rows.length ? `<label>${rows.length === 1 ? 'Rate' : 'Vehicle / size'}<select name="size" data-redraw>${rows.map(r => `<option value="${r.id}" data-price="${r.price}"${attr('selected', r === row)}>${esc(r.name)} · ${peso(r.price)}</option>`).join('')}</select></label>` : '';
  return { service, size, price: row?.price ?? 0 };
}
// The price sent along is the one on screen, so the database can refuse if it changed in the meantime.
const picked = f => f.size ? { service_id: f.service.value, type_id: f.size.value, price: +f.size.selectedOptions[0].dataset.price } : {};
const COLORS = ['White', 'Black', 'Silver', 'Gray', 'Red', 'Blue', 'Brown', 'Green', 'Yellow', 'Orange'];
const plateInput = (value = '') => `<label>Plate number<input name="plate" value="${esc(value)}" placeholder="ABC 1234" maxlength="15" pattern="[A-Za-z0-9][A-Za-z0-9 \\-]{1,14}" autocapitalize="characters" required></label>`;
const bookingFields = (key, mobile = '') => {
  const p = picker(key);
  return { price: p.price, html: `${p.service}<div class="fields">${p.size}<label>Vehicle color (optional)<input name="color" maxlength="40" list="colors" placeholder="Choose or type a color"></label></div>
  <datalist id="colors">${COLORS.map(c => `<option value="${c}">`).join('')}</datalist>
  <div class="fields">${plateInput()}<label>Mobile number<input name="mobile" type="tel" autocomplete="tel" value="${esc(mobile)}" placeholder="09XX XXX XXXX" maxlength="24" required><small class="field-hint">Only staff can see this number.</small></label></div>` };
};
const button = (t, action, label, o = {}) => `<button type="button" class="${o.cls || 'outline'}" data-job="${action}" data-id="${t.id}"${o.p ? ` data-p="${esc(JSON.stringify(o.p))}"` : ''}${o.ask ? ` data-ask="${esc(o.ask)}"` : ''}${o.ok ? ` data-ok="${esc(o.ok)}"` : ''}>${label}</button>`;
const manilaDay = t => new Date(+new Date(t) + 288e5).toISOString().slice(0, 10); // YYYY-MM-DD in Philippine time
const heading = (h, p = '') => `<div class="page-heading"><h1>${h}</h1>${p && `<p>${p}</p>`}</div>`;
const title = (icon, h, p) => `<div class="panel-title"><div class="section-icon">${I(icon, 20)}</div><div><h2>${h}</h2><p>${p}</p></div></div>`;
const empty = (icon, text, more = '') => `<div class="panel empty">${I(icon, 26)}<b>${text}</b>${more}</div>`;
const status = t => `<span class="status ${t.status}">${STATUS[t.status]}</span>`;
const grace = () => `<aside class="grace-period-note">${I('clock', 18)}<p><strong>5-minute grace period</strong><br>For appointments, check in within 5 minutes of your confirmed time. For live queue bookings, check in within 5 minutes after your ticket is called.</p></aside>`;
const paymentQr = () => `<div class="payment-qr"><div class="payment-qr-preview"><img src="gcash-qr.jpeg" width="1012" height="1584" loading="lazy" alt="Wash &amp; Dip InstaPay payment QR code"></div><a class="outline" href="gcash-qr.jpeg" download>Download payment QR</a></div>`;
const gcashField = (value = '') => `<label class="service-field">GCash reference<input name="ref" value="${esc(value)}" required minlength="6" maxlength="40" pattern="[A-Za-z0-9 \\-]{6,40}" autocomplete="off"></label>`;
const estimates = t => [
  t.status === 'waiting' && t.wait_minutes != null && `Est. wait ${t.wait_minutes} min`,
  ['waiting', 'washing'].includes(t.status) && t.service_minutes != null && `Est. service ${t.service_minutes} min`].filter(Boolean).join(' · ');
const finishAt = t => t.status === 'washing' && t.started_at && t.service_minutes != null ? +new Date(t.started_at) + t.service_minutes * 6e4 : null;

// Extra services on a ticket, with the form to add one. Customers and staff share it.
function addOns(t, staff) {
  const open = (['waiting', 'washing'].includes(t.status) || (staff && t.status === 'ready')) && !t.paid && !t.gcash_ref;
  const key = 'add:' + t.id, p = open && picker(key);
  return (t.addons.length ? `<div class="ticket-add-ons"><strong>Added services</strong><ul>${t.addons.map(a => `<li><span>${esc(a.name)} · ${esc(a.size)}</span><b>${peso(a.price)}</b>${open ? button(t, 'remove-service', 'Remove', { p: { addon: a.id }, ok: 'Extra service removed and total updated.' }) : ''}</li>`).join('')}</ul></div>` : '')
    + (open ? `<details class="ticket-add-ons" data-k="${key}"><summary>${staff ? 'Add services' : 'Add an extra service'}</summary>${staff && t.status === 'ready' ? '<p class="field-hint">Adding a service moves this vehicle back to Ongoing jobs.</p>' : ''}
      <form data-form="addon" data-key="${key}" data-id="${t.id}"><div class="fields">${p.service}${p.size}</div><button class="primary">Add service · ${peso(p.price)}</button></form></details>` : '');
}

// ---------- Customer pages ----------
function queuePanel(home) {
  const list = D.queue || [], count = s => D.queue ? list.filter(t => t.status === s).length : '–';
  return `<section class="panel queue-panel">${title('activity', 'Live queue', 'Updates every 10 seconds')}
  <div class="queue-stats"><div><span>${I('car', 15)} Waiting</span><strong>${count('waiting')}</strong></div><div><span>${I('drops', 15)} In service</span><strong>${count('washing')}</strong></div></div>
  ${(home ? list.slice(0, 3) : list).map(t => `<div class="queue-row"><b>${no(t.ticket_no)}</b>${status(t)}</div>`).join('') || `<div class="empty">${I('car', 24)}<b>${D.queue ? 'The queue is clear' : 'Connecting to the queue'}</b>${D.queue ? '<small>Join the queue to get a ticket.</small>' : ''}</div>`}
  ${home ? `<button class="outline full" data-go="queue">View full queue ${I('chev', 16)}</button>` : ''}
  <a class="outline full" href="?page=live-queue">Open queue display</a></section>`;
}
const stamp = on => `<span class="loyalty-stamp${on ? ' earned' : ''}">${on ? '<img class="loyalty-stamp-logo" src="wash-and-dip-logo.jpeg" alt="" width="1024" height="1024">' : I('stamp', 18)}</span>`;
const loyaltyPromo = () => `<section class="panel loyalty-card loyalty-promo"><div class="loyalty-promo-copy"><h2>5 stamps. <span>One wash on us.</span></h2>
  <p>Earn a stamp each time you collect a paid service ticket. Hit 5 and get a free car wash on your next visit.</p>
  <div class="loyalty-promo-actions"><button class="primary" data-go="tickets">View my loyalty card</button>${SHOP.facebook ? `<a class="outline" href="${esc(SHOP.facebook)}" target="_blank" rel="noopener noreferrer">Follow Wash &amp; Dip on Facebook</a>` : ''}</div></div>
  <div class="loyalty-promo-ticket" aria-hidden="true"><div class="loyalty-promo-stamps">${stamp(true).repeat(5)}</div><div class="loyalty-promo-gift">${I('gift', 30)}</div></div></section>`;
const rewards = () => Math.floor(D.stamps.reduce((n, s) => n + s.points, 0) / 5);
const stampRow = (earned, free) => `<div class="loyalty-stamps" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => stamp(i < (free ? 5 : earned % 5))).join('')}</div>`;
function loyaltyCard() {
  const earned = D.stamps.filter(s => s.points > 0), free = rewards(), left = 5 - earned.length % 5;
  return `<section class="panel loyalty-card"><div class="loyalty-card-header"><div class="section-icon">${I('stamp', 21)}</div><div class="loyalty-card-copy"><h2>Loyalty card</h2><p>Collect five stamps to earn a free car wash on your next visit.</p></div>
  <p class="loyalty-total"><strong>${earned.length}</strong> ${earned.length === 1 ? 'stamp' : 'stamps'}</p></div>
  <div class="loyalty-progress">${stampRow(earned.length, free)}
  <p>${free ? `<strong>${free === 1 ? 'Free car wash available' : free + ' free car washes available'}</strong><br>On your next visit, book a Car Wash and apply your reward to the ticket before paying. Add-ons are charged separately.` : `${left} ${left === 1 ? 'stamp' : 'stamps'} to your next free car wash.`}</p></div>
  ${earned.length ? `<details class="loyalty-history" data-k="stamps"><summary>Recent stamps</summary><ul>${earned.slice(0, 10).map(s => `<li><span>${no(s.ticket_no)}</span><time>${when.format(new Date(s.created_at))}</time></li>`).join('')}</ul></details>` : ''}</section>`;
}
const hero = btn => `<section class="hero"><div class="hero-copy"><span class="hero-label">${I('gauge', 16)} Wash &amp; Dip Autodetailing</span><h1>Book your<br><em>car wash.</em></h1><p>Choose a service, join the queue, and check when your vehicle is ready.</p>${btn}</div></section>`;

const publicOverview = () => hero(`<button class="primary" data-act="signin" data-mode="signup">${I('ticket')} Create an account to book</button>`) + loyaltyPromo();
function overview() {
  if (!user) return publicOverview();
  if (isAdmin()) return shopReport();
  const b = bookingFields('book', profile?.mobile || ''), later = typed('book', 'kind') === 'appointment';
  const kind = (value, icon, label) => `<label><input type="radio" name="kind" value="${value}" data-redraw${attr('checked', later === (value === 'appointment'))}>${I(icon)}<span>${label}</span></label>`;
  return hero(`<button class="primary" data-act="scroll">${I('ticket')} Get a queue ticket</button>`) + loyaltyPromo() + `<div class="dashboard"><section class="panel booking" id="booking">${title('car', 'Join the queue', 'Choose your service and enter your vehicle details.')}
  <form data-form="book" data-key="book"><fieldset class="booking-type"><legend>Booking type</legend><div class="booking-type-options">${kind('walk-in', 'list', 'Join the live queue')}${kind('appointment', 'calendar', 'Schedule an appointment')}</div></fieldset>
  ${later ? '<label class="service-field">Preferred appointment date and time<input name="at" type="datetime-local" required><small class="field-hint">Philippine time. Wait for confirmation in My tickets before heading to the shop.</small></label>' : ''}
  ${b.html}${grace()}<div class="checkout"><div><span>Total</span><strong>${peso(b.price)}</strong></div><button class="primary">${I('ticket')} ${later ? 'Request appointment' : 'Join queue'}</button></div>
  <p class="payment-note">${I('card', 16)} Pay at the shop or via GCash</p></form></section>
  <div class="right-column">${queuePanel(true)}<div class="panel note">${I('clock', 22)}<div><h3>Check before heading over</h3><p>See how many vehicles are waiting and follow your ticket from check-in to pickup.</p></div></div></div></div>`;
}
function myTicket(t) {
  const ahead = (D.queue || []).filter(x => x.status === 'waiting').findIndex(x => x.ticket_no === t.ticket_no), eta = t.finished_at ?? finishAt(t);
  const free = t.loyalty_reward && t.total === 0, owes = !t.paid && !free, live = ACTIVE.includes(t.status);
  return `<article class="panel ticket-card"><div class="ticket-head"><div class="section-icon">${I('ticket', 20)}</div><div><h2>${no(t.ticket_no)}</h2><p>${esc(t.service_name)} · ${esc(t.plate)}</p></div>${status(t)}</div>
  ${t.status === 'waiting' && ahead >= 0 ? `<p>${ahead === 0 ? 'Your vehicle is next in the waiting queue.' : ahead + ' waiting ahead of you.'}</p>` : ''}
  ${t.appointment_at ? `<p>Appointment ${manila(t.appointment_at)}</p>` : ''}
  <p>Assigned staff <strong>${esc(t.assigned_to || 'Not assigned yet')}</strong></p>
  ${estimates(t) ? `<p>${estimates(t)}</p>` : ''}${eta ? `<p>${t.finished_at ? 'Finished' : 'Estimated finish'} ${manila(eta)}</p>` : ''}
  ${addOns(t, false)}
  ${t.loyalty_reward && t.status !== 'cancelled' ? `<p class="loyalty-applied">${I('gift', 16)} Free car wash applied</p>` : ''}
  ${live && !t.paid && !t.gcash_ref && !t.loyalty_reward && rewards() > 0 && D.services.find(s => s.id === t.service_id)?.free_wash ? button(t, 'redeem', `${I('gift', 16)} Use free car wash`, { ok: 'Free car wash applied. Your ticket total has been updated.' }) : ''}
  ${owes && live ? `<details class="gcash-payment" data-k="gcash:${t.id}"><summary>${t.gcash_ref ? 'GCash payment details' : 'Pay via GCash'}</summary>
    ${t.gcash_ref ? '<p>Staff will verify your transfer. Update the reference below if you entered it incorrectly.</p>'
      : `<p>Pay <strong>${peso(t.total)}</strong> by scanning the QR or sending to <strong>${esc(SHOP.gcashNumber)}</strong> in GCash. Check the recipient in your payment app, then submit the receipt reference for staff verification.</p>${paymentQr()}`}
    <form class="staff-form" data-form="gcash" data-key="gcash:${t.id}" data-id="${t.id}" data-amount="${t.total}">${gcashField(t.gcash_ref || '')}<button class="outline">${t.gcash_ref ? 'Update reference' : 'Submit reference'}</button></form></details>` : ''}
  <div class="ticket-footer"><span><strong>${peso(t.total)}</strong> · ${t.paid ? (t.paid_via === 'gcash' ? 'Paid via GCash' : 'Paid at the shop') : t.status === 'cancelled' ? 'Cancelled' : t.gcash_ref ? 'GCash pending verification' : free ? 'No payment due' : 'Unpaid'}</span>
  ${(t.status === 'waiting' || APPOINTMENT.includes(t.status)) && !t.paid && !t.gcash_ref ? button(t, 'cancel', 'Cancel ticket', { ask: `Cancel ${no(t.ticket_no)}?`, ok: 'Ticket cancelled.' }) : ''}</div></article>`;
}
// Minutes left for cars due within 10 minutes.
const almostDone = () => role ? [] : D.mine.flatMap(t => { const left = finishAt(t) - Date.now(); return finishAt(t) && left > 0 && left <= 6e5 ? [{ no: t.ticket_no, min: Math.ceil(left / 6e4) }] : []; });
const reminders = () => almostDone().map(r => `<p class="message" role="status">${I('clock')} ${no(r.no)} is estimated to finish in ${r.min} min.</p>`).join('');
const reminderOptions = () => `<section class="panel reminder-options"><div><strong>Pickup reminders</strong><p>Keep this page open to receive a reminder about 10 minutes before the estimated finish.</p></div>
  ${'Notification' in window && Notification.permission === 'default' ? '<button class="outline" data-act="notify">Enable browser reminders</button>' : 'Notification' in window && Notification.permission === 'granted' ? '<small>Browser reminders are on.</small>' : '<small>In-app reminders are available on this page.</small>'}</section>`;
function notify() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  for (const r of almostDone()) {
    const key = 'wd-reminder-' + r.no;
    if (localStorage.getItem(key)) continue;
    localStorage.setItem(key, 'sent');
    try { new Notification('Wash & Dip pickup reminder', { body: `${no(r.no)} is estimated to finish in ${r.min} min.`, tag: key }); } catch { /* Android Chrome doesn't allow this; the in-app message still shows */ }
  }
}
// One conversation. `shop` = writing on behalf of the shop; otherwise it's the person's own conversation.
function chatBox(shop, head) {
  const key = 'chat:' + (shop ? state.thread : 'me');
  // The name may be missing: on older messages, or when someone has no name yet.
  const sender = m => !m.from_shop ? esc(m.sender_name || (shop ? chatWith().name || 'Customer' : 'You')) : m.team ? esc(m.sender_name || 'Admin') : (m.sender_name ? esc(m.sender_name) + ' · ' : '') + 'Wash &amp; Dip';
  return `<section class="panel shop-chat"><header class="chat-header">${head}</header><div class="chat-log" role="log" aria-label="Messages" tabindex="0">
  ${D.chat.map(m => `<article class="chat-bubble${m.from_shop === shop ? ' chat-own' : ''}"><small>${sender(m)} · ${when.format(new Date(m.created_at))}</small><p>${esc(m.body)}</p></article>`).join('') || '<p class="chat-empty-text">No messages yet.</p>'}</div>
  <form class="chat-compose" data-form="chat" data-key="${key}"><label>${shop ? 'Reply' : 'Message'}<textarea name="body" required maxlength="1000" rows="3" placeholder="${shop ? 'Write a reply' : 'Write your message'}"></textarea></label><button class="primary">${I('send', 16)} ${shop ? 'Send reply' : 'Send message'}</button></form></section>`;
}
function queueDisplay() {
  const col = (s, icon, label) => { const list = (D.queue || []).filter(t => t.status === s); return `<section class="panel display-column"><h2>${I(icon, 28)} ${label}</h2>${list.length ? `<ul>${list.map(t => `<li class="display-ticket ${s}">${no(t.ticket_no)}</li>`).join('')}</ul>` : '<p>No tickets</p>'}</section>`; };
  return `<main class="queue-display"><header class="display-header"><img src="wash-and-dip-logo.jpeg" alt="Wash &amp; Dip Autodetailing" width="1024" height="1024"><div class="display-title"><h1>Live queue</h1><p>${state.offline ? esc(state.offline) : 'Updates every 10 seconds'}</p></div><div class="display-actions"><a class="outline" href="?">Back to booking</a>${ready && !user ? '<a class="primary" href="?page=team">Sign in</a>' : ''}</div></header>
  <div class="display-columns">${col('waiting', 'car', 'Waiting')}${col('washing', 'drops', 'In service')}${col('ready', 'check', 'Ready for pickup')}</div></main>`;
}

// ---------- Sign-in ----------
const AUTH_VIEWS = ['signin', 'reset', 'profile'];
const authField = (label, name, type, auto, value = '', extra = '') => `<label class="service-field">${label}<input name="${name}" type="${type}" autocomplete="${auto}" value="${esc(value)}"${type === 'password' ? ' minlength="8"' : ''} ${extra}></label>`;
const nameAndMobile = (v = {}) => `<div class="fields">${authField('First name', 'first', 'text', 'given-name', v.first, 'maxlength="60"')}${authField('Last name', 'last', 'text', 'family-name', v.last, 'maxlength="60"')}</div>
  ${authField('Mobile number', 'mobile', 'tel', 'tel', v.mobile, 'placeholder="09XX XXX XXXX" inputmode="tel"')}`;
const GOOGLE = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const signinView = () => {
  const up = state.authMode === 'signup';
  return heading(up ? 'Create your account' : 'Sign in', up ? 'Book faster and follow your car from check-in to pickup.' : 'Sign in to book a wash and track your car.') + `<form class="panel staff-form" data-auth="${up ? 'signup' : 'signin'}">
  <button type="button" class="outline full" data-act="google">${GOOGLE} Continue with Google</button>
  <p class="payment-note" style="justify-content:center">or with your email</p>
  ${up ? nameAndMobile(state.form) : ''}
  ${authField('Email', 'email', 'email', 'username', state.email)}${authField(up ? 'Password (8+ characters)' : 'Password', 'password', 'password', up ? 'new-password' : 'current-password')}
  <div class="job-actions"><button class="primary full">${up ? 'Create account' : 'Sign in'}</button></div>
  <p class="payment-note">${up
    ? 'Already have an account? <a href="#" data-act="authmode" data-mode="signin">Sign in</a>'
    : 'New here? <a href="#" data-act="authmode" data-mode="signup">Create an account</a> · <a href="#" data-act="forgot">Forgot password?</a>'}</p></form>`;
};
const profileView = () => heading('Complete your profile', 'We need your name and mobile number so we can tell you when your car is ready.') + `<form class="panel staff-form" data-auth="profile">
  ${nameAndMobile(state.form.mobile !== undefined ? state.form : { first: profile?.first_name || '', last: profile?.last_name || '', mobile: profile?.mobile || '' })}
  <div class="job-actions"><button class="primary full">Save and continue</button></div></form>`;
const resetView = () => heading('Set a new password', 'Choose a new password for your account.') + `<form class="panel staff-form" data-auth="reset">
  ${authField('New password', 'password', 'password', 'new-password')}${authField('Repeat new password', 'confirm', 'password', 'new-password')}
  <div class="job-actions"><button class="primary">Save password</button></div></form>`;

// Remember what's typed in the sign-in forms so switching modes or showing an error doesn't wipe it.
function keepTyped() {
  const f = document.querySelector('form[data-auth]');
  if (!f) return;
  if (f.email) state.email = f.email.value.trim();
  if (f.mobile) state.form = { first: f.first.value.trim(), last: f.last.value.trim(), mobile: f.mobile.value.trim() };
}
async function authSubmit(f) {
  const say = (text, err = false) => { state.notice = { text, err }; render(); };
  keepTyped();
  if (!sb) return say('Supabase is not configured yet — fill in config.js.', true);
  const kind = f.dataset.auth, password = f.password?.value ?? '';
  if (kind === 'signup' || kind === 'profile') {
    if (!state.form.first || !state.form.last) return say('Please enter your first and last name.', true);
    if (!/^09\d{9}$/.test(normMobile(state.form.mobile))) return say('Enter a valid mobile number, e.g. 0917 123 4567.', true);
  }
  const details = { first_name: state.form.first, last_name: state.form.last, mobile: normMobile(state.form.mobile) };
  if (kind === 'profile') {
    const { error } = await sb.from('profiles').upsert({ id: user.id, ...details });
    if (error) return say(error.message, true);
    profile = details;
    state.view = 'overview';
    say('Thanks! You can book now.');
    return refresh();
  }
  if (kind === 'reset') {
    if (password.length < 8) return say('Password must be at least 8 characters.', true);
    if (password !== f.confirm.value) return say("The two passwords don't match.", true);
    const { error } = await sb.auth.updateUser({ password });
    if (error) return say(error.message, true);
    state.view = 'overview';
    return say("Password saved. You're signed in.");
  }
  const email = state.email;
  if (!email || !f.email.checkValidity()) return say('Enter a valid email address.', true);
  if (password.length < 8) return say('Password must be at least 8 characters.', true);
  const { data, error } = kind === 'signup'
    // The details ride along as account metadata; the database copies them into the profile (supabase.sql: handle_new_user).
    ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname, data: details } })
    : await sb.auth.signInWithPassword({ email, password });
  if (error) return say(error.message, true);
  if (data?.session) { state.form = {}; return say(kind === 'signup' ? "Account created. You're signed in." : 'Signed in.'); }
  state.authMode = 'signin';
  say(`Almost done: open the email we sent to ${email} to confirm your account, then sign in here.`);
}

// ---------- Page ----------
const VIEWS = {
  overview, signin: signinView, reset: resetView, profile: profileView, display: queueDisplay,
  queue: () => heading('Live queue', 'See which tickets are waiting, in service, or ready for pickup.') + queuePanel(false),
  tickets: () => reminderOptions() + heading('My tickets', 'Follow your vehicle’s progress and check your payment status.') + grace() + loyaltyCard()
    + (D.mine.length ? `<div class="ticket-list">${D.mine.map(myTicket).join('')}</div>` : empty('ticket', 'No tickets yet', '<button class="primary" data-go="overview">Book a wash</button>')),
  customers: () => customersPage(),
  more: () => morePage(),
  chat: () => isAdmin() ? inbox() : chatBox(false, '<div><h2>Message Wash &amp; Dip</h2></div>'),
};
// [view, label, icon, who sees it]
const NAV = [['overview', 'Home', 'house', () => !user], ['overview', 'Book a wash', 'house', () => user && !isAdmin()], ['overview', 'Dashboard report', 'gauge', isAdmin], ['queue', 'Live queue', 'list', () => true], ['tickets', 'My tickets', 'ticket', () => user && !isAdmin()], ['customers', 'Customers', 'user', isAdmin], ['chat', 'Chat', 'message', () => user],
  ['staff', 'Shop dashboard', 'car', isAdmin], ['admin', 'Settings', 'settings', isAdmin]];
const navButton = ([view, label, icon], on) => `<button class="nav${on ? ' active' : ''}" data-go="${view}"${attr('aria-current="page"', on)}>${I(icon, 19)}<span>${label}</span>${['chat', 'tickets'].includes(view) ? countSpot(view) : view === teamHome() && role && !on ? countSpot('team') : ''}</button>`;
// Phones only (style.css hides these on wider screens): the same top row and bottom menu for every account.
function phoneMenu() {
  const v = state.view, SHOP = ['staff', 'cashier', 'appointments'];
  if (isAdmin()) return [['overview', 'Report', 'gauge'], ['staff', 'Shop', 'car', 'shop', SHOP.includes(v)], ['customers', 'Customers', 'user'], ['chat', 'Chat', 'message', 'chat'], ['more', 'More', 'menu', 'completed', !['overview', 'customers', 'chat', ...SHOP].includes(v)]];
  if (role === 'staff') return [['staff', 'Jobs', 'car', '', v === 'staff' || v === 'shop'], ['appointments', 'Appointments', 'calendar', 'appointments'], ['messages', 'Messages', 'message', 'messages'], ['completed', 'Completed', 'check', 'completed']];
  if (role === 'cashier') return [['cashier', 'Payments', 'card', 'cashier'], ['messages', 'Messages', 'message', 'messages'], ['display', 'Queue display', 'list']];
  return NAV.filter(n => n[3]()).map(([view, label, icon]) => [view, label, icon, ['chat', 'tickets'].includes(view) ? view : '', view === v || view === 'queue' && v === 'display']);
}
const phoneBar = signOut => `<header class="phone-bar"><button class="brand" data-go="${role && !isAdmin() ? teamHome() : 'overview'}" aria-label="Wash &amp; Dip Autodetailing home"><img src="wash-and-dip-logo.jpeg" alt="" width="1024" height="1024"></button><strong>Wash &amp; Dip</strong>${signOut}</header>
  <nav class="phone-nav" aria-label="Main navigation">${phoneMenu().map(([view, label, icon, count, on = view === state.view]) => `<button data-go="${view}"${attr('aria-current="page"', on)}>${I(icon, 22)}<span>${label}</span>${count ? countSpot(count) : ''}</button>`).join('')}</nav>`;
const banner = m => m ? `<p class="message${m.err ? ' error' : ''}" data-notice role="${m.err ? 'alert' : 'status'}">${esc(m.text)}</p>` : '';
const teamHome = () => role === 'cashier' ? 'cashier' : PAGE === 'shop' ? 'shop' : 'staff';

// Where the person is allowed to be right now.
function checkView() {
  const v = state.view;
  if (v === 'display' || v === 'reset') return;
  if (role && !isAdmin()) { if (!TEAM[v]?.allowed()) state.view = teamHome(); } // staff and cashiers only ever see the Shop dashboard
  else if (needsProfile()) state.view = 'profile';
  else if (user && (v === 'signin' || v === 'profile')) state.view = role && PAGE !== 'home' ? teamHome() : 'overview';
  else if ((v === 'customers' || v === 'more') && !isAdmin()) state.view = user ? 'overview' : 'signin';
  else if (TEAM[v] ? !TEAM[v].allowed() : ['tickets', 'chat', 'profile'].includes(v) && !user) state.view = user ? (role ? teamHome() : 'overview') : 'signin';
}
let lastHtml = null;
let ready = !sb; // false until we know who is signed in, so a refresh doesn't flash the customer page at the team
function render(force) {
  if (!ready && state.view !== 'display') { document.getElementById('root').innerHTML = '<main class="dashboard-sign-in" role="status">Loading…</main>'; return; }
  checkView();
  markSeen();
  const v = state.view, team = !!TEAM[v];
  const messages = banner(state.offline && { err: true, text: state.offline }) + banner(state.notice);
  const signOut = user ? '<button class="outline" data-act="signout">Sign out</button>' : '<button class="primary" data-act="signin">Sign in</button>';
  let html;
  if (v === 'display') html = queueDisplay();
  else if (team) html = `<div class="shop-display-shell"><main>${teamBar(signOut)}<div class="content">${messages}${teamPage()}</div></main></div>`;
  else {
    const nav = NAV.filter(n => n[3]()), label = nav.find(n => n[0] === v)?.[1] ?? { tickets: 'My tickets', more: 'More', reset: 'New password', profile: 'Your profile' }[v] ?? 'Sign in';
    html = `<div class="shell"><aside class="sidebar"><button class="brand" data-go="overview" aria-label="Wash &amp; Dip Autodetailing home"><img src="wash-and-dip-logo.jpeg" alt="Wash &amp; Dip Autodetailing" width="1024" height="1024"></button>
    <nav aria-label="Main navigation">${nav.map(n => navButton(n, n[0] === v)).join('')}</nav></aside>
    <main><header class="topbar"><div class="breadcrumb">${I('layers', 16)}<span>Wash &amp; Dip</span>${I('chev', 14)}<strong>${label}</strong></div><div class="topbar-actions"><button class="live" data-go="queue"><i${attr('class="offline"', state.offline || !D.queue)}></i>${state.offline ? 'Reconnecting' : D.queue ? 'Queue live' : 'Connecting'}</button>${signOut}</div></header>
    <div class="content">${reminders()}${messages}${VIEWS[v]()}</div></main></div>`;
  }
  if (ready) html = phoneBar(signOut) + html;
  if (html === lastHtml && !force) return paintCounts();
  lastHtml = html;
  const root = document.getElementById('root'), was = document.activeElement, focus = was?.form?.dataset.key && was.name ? [was.form.dataset.key, was.name, was.value] : null;
  const log = root.querySelector('.chat-log'), readingOld = log && log.scrollHeight - log.scrollTop - log.clientHeight > 40 ? log.scrollTop : null;
  root.innerHTML = html;
  // Put back what was open, typed and focused before the redraw.
  root.querySelectorAll('details[data-k]').forEach(d => { d.open = !!state.open[d.dataset.k]; });
  root.querySelectorAll('form[data-key]').forEach(f => {
    for (const el of f.elements) {
      const value = state.typed[f.dataset.key]?.[el.name];
      if (value === undefined) continue;
      if (el.type === 'radio') el.checked = el.value === value;
      else if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === value)) el.value = value;
    }
    if (focus && f.dataset.key === focus[0]) [...f.elements].find(el => el.name === focus[1] && (el.type !== 'radio' || el.value === focus[2]))?.focus({ preventScroll: true });
  });
  root.querySelectorAll('form[data-form="pay"]').forEach(showChange);
  const newLog = root.querySelector('.chat-log');
  if (newLog) newLog.scrollTop = readingOld ?? newLog.scrollHeight;
  paintCounts();
}
function go(view) {
  if (PAGE === 'live-queue') history.replaceState(null, '', role ? '?page=team' : '?'); // so reloading doesn't jump back to the queue screen
  Object.assign(state, { view, notice: null, editing: null });
  if (view === 'admin') Object.assign(state, { reportDate: manilaDay(Date.now()), expense: null }); // so an expense isn't saved to an old report date by mistake
  if (view === 'chat' || view === 'messages') Object.assign(D, { chat: [], threadTickets: [] }), Object.assign(state, { search: '', person: null, thread: view === 'messages' && role === 'cashier' ? user.id : null });
  render(); scrollTo(0, 0); refresh();
}

// ---------- Events ----------
document.addEventListener('click', async e => {
  const nav = e.target.closest('[data-go]');
  if (nav) return go(nav.dataset.go);
  const jobButton = e.target.closest('[data-job]');
  if (jobButton) {
    const { id, job, p, ask: question, ok } = jobButton.dataset;
    if (!question || confirm(question)) act(id, job, p ? JSON.parse(p) : {}, ok);
    return;
  }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.tagName === 'A') e.preventDefault();
  const id = b.dataset.id, back = location.origin + location.pathname;
  if (TEAM_ACTS[b.dataset.act]) return TEAM_ACTS[b.dataset.act](b, id);
  switch (b.dataset.act) {
    case 'scroll': document.getElementById('booking').scrollIntoView({ behavior: 'smooth' }); break;
    case 'signin': state.authMode = b.dataset.mode ?? 'signin'; go('signin'); break;
    case 'authmode': keepTyped(); state.authMode = b.dataset.mode; state.notice = null; render(); break;
    case 'notify': await Notification.requestPermission(); render(); break;
    case 'signout': await sb?.auth.signOut(); break;
    case 'google': {
      if (!sb) break;
      // Leaves the site for Google and comes back signed in.
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } });
      if (error) { state.notice = { err: true, text: error.message }; render(); }
      break;
    }
    case 'forgot':
      keepTyped();
      if (!/^\S+@\S+\.\S+$/.test(state.email)) { state.notice = { err: true, text: 'Type your email above first, then tap Forgot password.' }; render(); break; }
      run(() => sb.auth.resetPasswordForEmail(state.email, { redirectTo: back }), `Check ${state.email} for a link to set a new password.`);
  }
});
// 'toggle' doesn't bubble, so listen in the capture phase.
document.addEventListener('toggle', e => { if (e.target.dataset?.k) state.open[e.target.dataset.k] = e.target.open; }, true);
document.addEventListener('input', e => {
  const el = e.target, key = el.form?.dataset.key;
  if (key && el.name) (state.typed[key] ??= {})[el.name] = el.value;
  if (el.form?.dataset.form === 'pay') showChange(el.form);
  if (el.name === 'inbox-search') searchInbox(el.value);
  if (el.name === 'customer-search') searchCustomers(el.value);
});
document.addEventListener('change', e => {
  if ('redraw' in e.target.dataset) render();
  if (TEAM_CHANGES[e.target.name]) TEAM_CHANGES[e.target.name](e.target);
});

const FORMS = {
  async book(f) {
    const p = picked(f), at = f.at?.value;
    const mobile = normMobile(f.mobile.value);
    let number;
    const ok = await run(async () => {
      const r = await sb.rpc('book_ticket', { p_service: p.service_id, p_type: p.type_id, p_price: p.price, p_plate: f.plate.value, p_color: f.color.value, p_mobile: mobile, p_appointment: at ? new Date(at + ':00+08:00').toISOString() : null });
      number = r.data;
      return r;
    }, null, 'book');
    if (!ok) return;
    go('tickets');
    state.notice = { text: at ? `Appointment requested. Check My tickets for confirmation. Your ticket is ${no(number)}.` : `You're in the queue. Your ticket is ${no(number)}.` };
    render();
  },
  addon: (f, id) => act(id, 'add-service', picked(f), 'Service added and total updated.', f.dataset.key),
  gcash: (f, id) => act(id, 'submit-gcash', { ref: f.ref.value.trim(), amount: +f.dataset.amount }, 'GCash reference submitted for staff verification.', f.dataset.key),
  chat: f => { const to = inInbox() ? state.thread : user.id; run(() => sb.from('messages').insert({ customer_id: to, from_shop: to !== user.id, body: f.body.value.trim() }), null, f.dataset.key); },
  ...TEAM_FORMS,
};
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.dataset.auth) return authSubmit(f);
  if (user && !busy) FORMS[f.dataset.form]?.(f, f.dataset.id);
});

if (sb) sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') { state.view = 'reset'; state.notice = null; }
  // Supabase calls back inside its auth lock; defer our own queries out of it.
  setTimeout(async () => {
    // Load everything first, then switch over at once, so a refresh in between never sees a half-loaded user.
    const u = session?.user || null;
    const found = u ? await sb.rpc('my_role') : { data: null };
    const r = found.error && u.id === user?.id ? role : found.data ?? null; // a dropped connection must not turn staff into a customer
    const prof = u ? (await sb.from('profiles').select('first_name,last_name,mobile').eq('id', u.id).maybeSingle()).data : null;
    if (u?.id !== user?.id) {
      // Nothing typed or loaded by one person carries over to the next.
      Object.assign(state, { form: {}, typed: {}, thread: null, person: null, search: '', customerSearch: '', editing: null, preview: null, expense: null, passwordFor: null });
      Object.assign(D, { mine: [], stamps: [], chat: [], work: [], completed: [], archived: [], threads: [], threadTickets: [], people: [], customers: [], fresh: [], team: [], report: null, week: null });
      if (u && r && PAGE !== 'home' && state.view === 'overview') state.view = teamHome();
    }
    [user, role, profile] = [u, r, prof];
    ready = true;
    render();
    refresh();
  });
});
// Hidden tabs stop asking for updates, except for the team (the number in the tab title) and when a pickup reminder may be due.
setInterval(async () => { if (!document.hidden || role || D.mine.some(finishAt)) { await refresh(); notify(); } }, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
render();
refresh();
