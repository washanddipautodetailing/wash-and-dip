// Wash & Dip team dashboards: staff (jobs), cashier (payments) and admin. Uses the helpers in app.js.
// The menus here only hide things; the database (supabase-update-1.sql) is what enforces who may do what.

const teamBar = signOut => state.view === 'shop' && PAGE === 'shop'
  ? `<header class="topbar"><div class="breadcrumb">${I('layers', 16)}<span>Wash &amp; Dip</span>${I('chev', 14)}<strong>Shop live view</strong></div><div class="topbar-actions"><a class="outline" href="?page=team">Team view</a>${signOut}</div></header>`
  : `<header class="topbar team-topbar"><img class="team-logo team-topbar-logo" src="wash-and-dip-logo.jpeg" alt="Wash &amp; Dip Autodetailing" width="1024" height="1024">
  ${isAdmin() ? `<nav class="team-topbar-nav" aria-label="Team navigation">${navButton([teamHome(), 'Shop dashboard', 'car'], state.view !== 'admin')}${navButton(['admin', 'Settings', 'settings'], state.view === 'admin')}</nav>` : ''}
  <div class="topbar-actions"><div class="team-session-actions">${isAdmin() ? `<a class="outline" href="?page=home">${I('house', 16)}Home page${countSpot('chat')}</a>` : ''}${signOut}</div></div></header>`;

// Admin on a phone: the pages that don't fit in the bottom menu.
function morePage() {
  const row = ([view, label, icon, count]) => `<button data-go="${view}">${I(icon, 20)}<span>${label}</span>${count ? countSpot(count) : ''}${I('chev', 18)}</button>`;
  return heading('More') + `<div class="panel more-list">${[['completed', 'Completed tickets', 'check', 'completed'], ['archived', 'Archived tickets', 'archive'], ['queue', 'Live queue', 'list']].map(row).join('')}
    <a href="?page=shop">${I('car', 20)}<span>Shop live view</span>${I('chev', 18)}</a>${row(['admin', 'Settings', 'settings'])}</div>`;
}

function teamPage() {
  const v = state.view, page = TEAM[v];
  if (v === 'shop' && PAGE === 'shop') return heading('Shop live view') + page.draw();
  if (v === 'admin') return heading('Settings', 'Record expenses and manage the team, services and prices.') + page.draw();
  const phoneTabs = isAdmin() && ['staff', 'cashier', 'appointments'].includes(v);
  const tab = ([view, label, icon]) => `<button type="button" class="${v === view ? 'primary' : 'outline'}${['completed', 'archived'].includes(view) ? ' wide-only' : ''}" aria-pressed="${v === view}" data-go="${view}">${I(icon)}${label}${['cashier', 'appointments', 'messages', 'completed'].includes(view) ? countSpot(view) : ''}</button>`;
  const tabs = [['staff', 'Jobs', 'car'], ['cashier', 'Payments', 'card'], ['appointments', 'Appointments', 'calendar'], ['messages', 'Messages', 'message'], ['completed', 'Completed tickets', 'check'], ['archived', 'Archived tickets', 'archive']];
  return heading(phoneTabs ? 'Shop dashboard' : `<span class="wide-only">Shop dashboard</span><span class="phone-only">${v === 'staff' ? 'Jobs' : tabs.find(t => t[0] === v)?.[1] ?? 'Shop dashboard'}</span>`, { staff: 'Manage the queue, assign staff, and update jobs.', cashier: 'Record in-person payments and verify GCash transfers.' }[v])
    + `<nav class="shop-dashboard-views ${phoneTabs ? 'phone-tabs' : 'wide-only'}" aria-label="Shop dashboard views">${tabs.filter(t => TEAM[t[0]].allowed()).map(tab).join('')}
    ${role !== 'staff' ? `<a class="outline wide-only" href="?page=live-queue" target="_blank" rel="noopener">${I('list')}Queue display</a>` : ''}${isAdmin() ? `<a class="outline wide-only" href="?page=shop" target="_blank" rel="noopener">${I('car')}Shop live view</a>` : ''}</nav>${page.draw()}`;
}

// ---------- Jobs ----------
const payState = t => t.paid ? ['paid', 'Paid'] : t.loyalty_reward && t.total === 0 ? ['none-due', 'No payment due'] : ['unpaid', 'Unpaid'];
const phone = t => t.customer_mobile ? `<a class="staff-phone" href="tel:${esc(t.customer_mobile)}">${esc(t.customer_mobile)}</a>` : '<strong>Not provided</strong>';
function editForm(t) {
  const key = 'edit:' + t.id, canSwap = t.status === 'waiting' && !t.paid && !t.gcash_ref, p = canSwap && picker(key, t, s => !t.loyalty_reward || s.free_wash);
  return `<form class="staff-form ticket-editor" data-form="edit" data-key="${key}" data-id="${t.id}"><div class="fields">${plateInput(t.plate)}<label>Vehicle color (optional)<input name="color" value="${esc(t.car_color || '')}" maxlength="40" placeholder="e.g. Pearl white"></label></div>
  ${canSwap ? `<div class="fields">${p.service}${p.size}</div>` : ''}<div class="job-actions"><button class="primary">Save ticket</button><button type="button" class="outline" data-act="edit" data-id="">Close editor</button></div></form>`;
}
function jobCard(t, open) {
  const [pay, label] = payState(t), names = SHOP.washers || [], list = t.assigned_to && !names.includes(t.assigned_to) ? [t.assigned_to, ...names] : names;
  const minutes = (name, text, value) => `<label>${text}<input name="${name}" type="number" min="0" max="1440" step="1" placeholder="Optional" value="${value ?? ''}"></label>`;
  return `<article class="panel ticket-card" data-job-payment="${pay}"><div class="ticket-head"><div class="section-icon">${I('car', 20)}</div><div><h2>${no(t.ticket_no)} · ${esc(t.plate)}</h2><p>${esc(t.service_name)} · ${esc(t.size_label)} · ${peso(t.total)}</p></div>${status(t)}</div>
  <strong class="job-payment-label">${label}</strong>${t.loyalty_reward ? `<p class="loyalty-applied">${I('gift', 16)} Free car wash applied</p>` : ''}
  <p class="assignment-status">${I('user', 17)}<span>Assigned staff <strong>${esc(t.assigned_to || 'Unassigned')}</strong></span></p>
  ${t.car_color ? `<p>Vehicle color <strong>${esc(t.car_color)}</strong></p>` : ''}<p>${esc(t.customer_name || 'Walk-in customer')} · ${phone(t)}</p>
  ${!t.paid && t.gcash_ref ? '<p>GCash pending verification in Payments.</p>' : ''}${addOns(t, true)}
  <details class="ticket-add-ons shop-job-details" data-k="job:${t.id}"><summary>Job details</summary>
    ${t.status !== 'ready' ? `<form data-form="estimates" data-key="est:${t.id}" data-id="${t.id}"><div class="fields">${t.status === 'waiting' ? minutes('wait', 'Estimated wait (minutes)', t.wait_minutes) : ''}${minutes('service', 'Estimated service time (minutes)', t.service_minutes)}</div><button class="outline">Save estimated times</button></form>` : ''}
    <form class="assignment" data-form="assign" data-key="who:${t.id}" data-id="${t.id}"><label class="service-field">Assign staff<select name="who"><option value="">Unassigned</option>${list.map(n => `<option${attr('selected', n === t.assigned_to)}>${esc(n)}</option>`).join('')}</select></label><button class="outline">Save assignment</button></form></details>
  ${state.editing === t.id ? editForm(t) : ''}
  <div class="job-actions">${{ waiting: button(t, 'start', 'Start service', { cls: 'primary' }), washing: button(t, 'ready', 'Mark ready', { cls: 'primary' }), ready: button(t, 'return', 'Return to service', { ok: 'Vehicle returned to service.' }) }[t.status]}
  ${t.status === 'ready' && (t.paid || t.total === 0) ? button(t, 'collect', 'Mark collected', { cls: 'primary', ok: `${no(t.ticket_no)} collected.` }) : ''}
  ${state.editing === t.id ? '' : `<button type="button" class="outline" data-act="edit" data-id="${t.id}">Edit ticket</button>`}
  ${!t.paid && !t.gcash_ref ? button(t, 'cancel', 'Remove from queue', { ask: `Remove ${no(t.ticket_no)} from the queue? The ticket will be cancelled.`, ok: 'Ticket cancelled.' }) : ''}</div></article>`;
}
function jobs() {
  const walkin = bookingFields('walkin');
  const column = (s, name, none) => {
    const list = D.work.filter(t => t.status === s), k = 'col:' + s;
    return `<div class="staff-job-column"><details class="staff-job-group" data-k="${k}"><summary class="staff-job-summary"><span>${name}</span><span class="staff-job-count">${list.length} ${list.length === 1 ? 'ticket' : 'tickets'}</span>${I('down')}</summary>
    ${list.length ? `<div class="ticket-list">${list.map(t => jobCard(t)).join('')}</div>` : `<div class="panel empty"><b>${none}</b>${s === 'waiting' ? '<small>New bookings appear here automatically.</small>' : ''}</div>`}</details>
    ${list.length ? `<ul class="staff-job-preview">${list.map(t => { const [pay, label] = payState(t), on = state.preview === t.id; return `<li data-job-payment="${pay}"><button type="button" class="staff-job-preview-button" aria-expanded="${on}" data-act="preview" data-id="${t.id}"><span class="staff-job-preview-id"><strong>${no(t.ticket_no)}</strong><span>${esc(t.plate)}</span></span><strong class="job-payment-label">${label}</strong>${I('down', 16)}</button>${on ? `<div class="staff-job-preview-detail">${jobCard(t)}</div>` : ''}</li>`; }).join('')}</ul>` : ''}</div>`;
  };
  const recent = D.completed.filter(t => t.assigned_to).slice(0, 10);
  return `<details class="panel walk-in-booking" data-k="walkin"><summary>${I('ticket', 20)} Add walk-in to queue</summary><form data-form="walkin" data-key="walkin">${walkin.html}<div class="checkout"><div><span>Total</span><strong>${peso(walkin.price)}</strong></div><button class="primary">Add to queue</button></div></form></details>
  <div class="staff-job-columns">${column('waiting', 'Waiting jobs', 'No jobs waiting')}${column('washing', 'Ongoing jobs', 'No jobs in service')}${column('ready', 'Ready for pickup', 'No tickets ready for pickup')}</div>
  ${recent.length ? `<section class="panel staff-history"><h2>Recent assignments</h2>${recent.map(t => `<div class="queue-row"><div><b>${no(t.ticket_no)} · ${esc(t.plate)}</b><small>${esc(t.service_name)} · ${STATUS[t.status]}</small></div><strong>${esc(t.assigned_to)}</strong></div>`).join('')}</section>` : ''}`;
}
function appointments() {
  const list = D.work.filter(t => APPOINTMENT.includes(t.status)).sort((a, b) => new Date(a.appointment_at) - new Date(b.appointment_at));
  return `<div class="page-heading"><h2>Appointments</h2><p>Confirm requests after checking availability. Check in confirmed appointments when the vehicle arrives.</p></div>` + (list.length ? `<div class="ticket-list">${list.map(t => `<article class="panel ticket-card"><div class="ticket-head"><div class="section-icon">${I('calendar', 20)}</div><div><h2>${no(t.ticket_no)} · ${esc(t.plate)}</h2><p>${esc(t.service_name)} · ${esc(t.size_label)} · ${peso(t.total)}</p></div>${status(t)}</div>
  <p>${manila(t.appointment_at)}</p><p>${esc(t.customer_name || 'Customer')} · ${phone(t)}</p><div class="job-actions">${t.status === 'appointment-requested' ? button(t, 'confirm', 'Confirm appointment', { cls: 'primary', ok: 'Appointment confirmed.' }) : button(t, 'check-in', 'Check in vehicle', { cls: 'primary', ok: 'Vehicle checked in to the live queue.' })}
  ${button(t, 'cancel', 'Cancel appointment', { ask: `Cancel appointment ${no(t.ticket_no)}?`, ok: 'Appointment cancelled.' })}</div></article>`).join('')}</div>` : empty('calendar', 'No appointments'));
}
const closed = (list, archived) => `<section class="panel closed-tickets">${list.map(t => `<div class="queue-row closed-ticket"><div><b>${no(t.ticket_no)} · ${esc(t.plate)}</b><small>${esc(t.service_name)} · ${peso(t.total)}${t.assigned_to ? ' · ' + esc(t.assigned_to) : ''}</small><small>${phone(t)}</small></div>
  <div class="job-actions closed-ticket-actions">${archived ? button(t, 'restore', 'Restore', { ok: 'Ticket restored to completed jobs.' }) + button(t, 'delete', 'Delete permanently', { cls: 'outline delete-ticket', ask: `Permanently delete ${no(t.ticket_no)}? Its payment also disappears from the daily report. This cannot be undone.`, ok: 'Archived ticket permanently deleted.' }) : button(t, 'archive', 'Archive', { ok: 'Completed ticket archived.' })}</div></div>`).join('')
  || `<p>${archived ? 'No archived tickets.' : 'No completed tickets. Tickets appear here after they’re marked collected.'}</p>`}</section>`;
const shopBoard = () => `<div class="shop-board">${ACTIVE.map(s => { const list = D.work.filter(t => t.status === s); return `<section><h2>${STATUS[s]} <small>· ${list.length}</small></h2>${list.length ? `<div class="ticket-list">${list.map(t => `<article class="panel shop-ticket"><p class="shop-ticket-number">${no(t.ticket_no)}</p><h3>${esc(t.plate)}</h3>
  <dl><dt>Vehicle color</dt><dd>${esc(t.car_color || 'Not provided')}</dd><dt>Assigned staff</dt><dd>${esc(t.assigned_to || 'Unassigned')}</dd></dl><strong>Services</strong><ul><li>${esc(t.service_name)} · ${esc(t.size_label)}</li>${t.addons.map(a => `<li>${esc(a.name)} · ${esc(a.size)}</li>`).join('')}</ul></article>`).join('')}</div>` : '<div class="panel empty">No tickets</div>'}</section>`; }).join('')}</div>`;

// ---------- Messages ----------
// Admins also get the inbox on the customer page's Chat, instead of a chat with themselves.
const inInbox = () => state.view === 'messages' || (state.view === 'chat' && isAdmin());
const ROLE_NAMES = { staff: 'Staff', cashier: 'Cashier', admin: 'Admin' };
const chatWith = () => D.threads.find(x => x.customer_id === state.thread) ?? state.person ?? {};
function inboxList() {
  const q = state.search.trim().toLowerCase(), has = (...words) => words.join(' ').toLowerCase().includes(q);
  const isNew = id => D.threads.some(x => x.customer_id === id && unread(x));
  const row = (id, name, tag, lines) => `<button type="button" class="chat-thread" aria-pressed="${id === state.thread}" data-act="thread" data-id="${id}"><span class="chat-thread-avatar">${I(tag ? 'user' : 'message')}</span><span class="chat-thread-info"><strong>${esc(name)}${tag ? ` <span class="status">${tag}</span>` : ''}${isNew(id) ? ' <b class="count">New</b>' : ''}</strong>${lines}</span></button>`;
  const last = x => x ? `<span class="chat-thread-preview">${x.from_shop === (x.customer_id !== user.id) ? 'You: ' : ''}${esc(x.body)}</span><small>${when.format(new Date(x.created_at))}</small>` : '<small>Private message to the admin</small>';
  // Your own conversation is the one with the admin. Staff and cashiers can always start it.
  const own = D.threads.find(x => x.customer_id === user.id);
  const mine = (own || !isAdmin()) && has('admin', own?.body ?? '') ? row(user.id, 'Admin', '', last(own)) : '';
  const found = id => state.found === state.search && D.people.some(p => p.id === id); // also matched by email, mobile or plate
  const threads = D.threads.filter(x => x.customer_id !== user.id && (found(x.customer_id) || has(x.name, x.plate, x.ticket_no && no(x.ticket_no), x.body)));
  const people = D.people.filter(p => !D.threads.some(x => x.customer_id === p.id) && (found(p.id) || has(p.name, p.email)));
  return mine + threads.map(x => row(x.customer_id, x.name || x.plate || 'Customer', ROLE_NAMES[x.role], (x.ticket_no && !x.role ? `<span class="chat-thread-ticket">${no(x.ticket_no)} · ${esc(x.plate)}</span>` : '') + last(x))).join('')
    + (people.length ? `<h3 class="chat-people">Start a new message</h3>${people.map(p => row(p.id, p.name, ROLE_NAMES[p.role] ?? '', p.email === p.name ? '' : `<small>${esc(p.email)}</small>`)).join('')}` : '')
    || `<p class="chat-empty-text">${q ? 'No one found. People appear here once they have an account.' : 'No conversations yet.'}</p>`;
}
function inbox() {
  const who = chatWith(), own = state.thread === user.id, latest = !who.role && !own && D.threadTickets[0];
  return `<div class="chat-inbox${state.thread ? ' chat-inbox-open' : ''}"><section class="panel chat-thread-list" aria-label="Conversations"><h2>Messages</h2>
  ${role === 'cashier' ? '' : `<label class="chat-search">${I('search', 17)}<input type="search" name="inbox-search" autocomplete="off" aria-label="${isAdmin() ? 'Find a customer or staff member' : 'Find a conversation'}" placeholder="${isAdmin() ? 'Search customer or staff name' : 'Search name, plate, ticket, or message'}" value="${esc(state.search)}"></label>`}
  <div class="chat-thread-scroll" id="inbox-list">${inboxList()}</div></section>
  ${state.thread ? chatBox(!own, `<button type="button" class="outline chat-back" data-act="thread" data-id="">Inbox</button><div><h2>${own ? 'Admin' : esc(who.name || who.plate || 'Customer')}</h2><p>${own ? 'Only you and the admins can read this.' : who.role ? `${ROLE_NAMES[who.role]} · Only this person and the admins can read this.` : latest ? `Latest ticket <strong>${no(latest.ticket_no)}</strong> · ${esc(latest.plate)}` : 'No tickets on this account.'}</p></div>`)
    : `<section class="panel empty chat-inbox-placeholder">${I('message', 28)}<h2>Select a conversation</h2><p>${isAdmin() ? 'Search for a customer or staff member, then write your message here.' : 'Read the message and reply here.'}</p></section>`}</div>`;
}
let searchTimer;
const drawInboxList = () => { const list = document.getElementById('inbox-list'); if (list) list.innerHTML = inboxList(); };
// Filters what's loaded right away, then asks the database for everyone else who matches.
function searchInbox(text) {
  state.search = text;
  drawInboxList();
  clearTimeout(searchTimer);
  if (isAdmin()) searchTimer = setTimeout(async () => {
    const { data } = await sb.rpc('chat_people', { p_search: text });
    if (data && state.search === text) { D.people = data; state.found = text; drawInboxList(); }
  }, 250);
}

// ---------- Dashboard report (the admins' home page) ----------
// Each row is a label, a bar and its number, so it reads as a table too.
const barList = rows => { const top = Math.max(1, ...rows.map(r => r.n)); return `<ul class="bars">${rows.map(r => `<li title="${esc(r.label)}: ${r.text}"><span>${esc(r.label)}</span><i><b style="width:${r.n / top * 100}%"></b></i><strong>${r.text}</strong></li>`).join('')}</ul>`; };
function shopReport() {
  const cash = n => n % 1 ? money(n) : peso(n); // centavos only when there are some
  const top = heading('Dashboard report', 'How the shop is doing today and over the last 7 days.');
  if (!D.week) return top + '<p class="panel">Loading report…</p>';
  const { payments, expenses } = D.week, c = counts();
  const days = [6, 5, 4, 3, 2, 1, 0].map(i => manilaDay(Date.now() - i * 864e5)), today = days[6];
  const paidOn = d => payments.filter(p => manilaDay(p.paid_at) === d), sales = days.map(d => sum(paidOn(d), p => p.total));
  const spent = sum(expenses.filter(x => x.spent_on.startsWith(today)), x => x.amount), gap = sales[6] - sales[5];
  const week = sum(payments, p => p.total), weekSpent = sum(expenses, x => x.amount);
  const jobs = {};
  for (const p of payments) jobs[p.service_name] = (jobs[p.service_name] ?? 0) + 1;
  const best = Object.entries(jobs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, n]) => ({ label, n, text: `${n} ${n === 1 ? 'job' : 'jobs'}` }));
  const tile = (k, value, note) => `<div><span>${k}</span><strong>${value}</strong><small>${note}</small></div>`;
  const todo = (view, label, n, alert = true) => `<button type="button" class="queue-row report-link" data-go="${view}"><span>${label}</span><strong${attr('class="due"', alert && n)}>${n}</strong></button>`;
  const status = s => D.work.filter(t => t.status === s).length;
  return top + `<section class="panel"><h2>Today</h2><div class="queue-stats report-tiles">
    ${tile('Sales', cash(sales[6]), gap ? `${cash(Math.abs(gap))} ${gap > 0 ? 'more' : 'less'} than all of yesterday` : 'Same as yesterday')}${tile('Expenses', cash(spent), 'Recorded today')}${tile('Left after expenses', (sales[6] < spent ? '−' : '') + cash(Math.abs(sales[6] - spent)), 'Sales minus expenses')}${tile('Paid jobs', paidOn(today).length, 'Cash and GCash')}</div></section>
  <div class="report-grid"><section class="panel"><h2>Needs your attention</h2>${todo('cashier', 'GCash payments to check', c.cashier)}${todo('appointments', 'Appointments to confirm', c.appointments)}${todo('chat', 'Unread messages', c.chat)}</section>
  <section class="panel"><h2>In the shop now</h2>${todo('staff', 'Waiting', status('waiting'), false)}${todo('staff', 'In service', status('washing'), false)}${todo('staff', 'Ready for pickup', status('ready'), false)}</section>
  <section class="panel"><h2>Sales, last 7 days</h2><p class="report-note">${cash(week)} in sales, ${cash(weekSpent)} in expenses</p>${barList(days.map((d, i) => ({ label: i === 6 ? 'Today' : new Date(d + 'T00:00:00Z').toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }), n: sales[i], text: cash(sales[i]) })))}</section>
  <section class="panel"><h2>Most booked services, last 7 days</h2><p class="report-note">Paid jobs by main service</p>${best.length ? barList(best) : '<p>No paid jobs yet.</p>'}</section></div>
  ${reportPanel()}<div class="job-actions report-more"><button type="button" class="outline" data-go="admin">Record an expense</button></div>`;
}

// ---------- Customers (admins) ----------
function customerList() {
  if (!D.customers.length) return `<p class="chat-empty-text">${state.customerSearch.trim() ? 'No customer found.' : 'No customers yet. People appear here once they create an account.'}</p>`;
  const total = D.customers[0].total, day = d => when.format(new Date(d));
  return `<p class="customer-count">${total > D.customers.length ? `Showing ${D.customers.length} of ${total} customers. Search to find the others.` : `${total} ${total === 1 ? 'customer' : 'customers'}`}</p>` + D.customers.map(c => {
    const free = Math.floor(c.points / 5), left = 5 - c.stamps % 5, k = 'customer:' + c.id;
    return `<details class="customer" data-k="${k}"${attr('open', state.open[k])}><summary><span><b>${esc(c.name)}</b><small>${esc(c.mobile || c.email)}</small></span><span class="status">${free ? `${I('gift', 14)} Free wash` : `${c.stamps % 5}/5 stamps`}</span></summary>
    <div class="customer-info"><dl><dt>Mobile</dt><dd>${phone({ customer_mobile: c.mobile })}</dd><dt>Email</dt><dd>${esc(c.email)}</dd><dt>Vehicles</dt><dd>${c.plates.map(esc).join(', ') || 'None yet'}</dd><dt>Visits</dt><dd>${c.visits}</dd><dt>Last visit</dt><dd>${c.last_visit ? day(c.last_visit) : 'None yet'}</dd><dt>Total paid</dt><dd>${peso(c.spent)}</dd><dt>Joined</dt><dd>${c.joined ? day(c.joined) : 'Not provided'}</dd></dl>
    <div class="loyalty-progress"><h3>Loyalty card</h3>${stampRow(c.stamps, free)}<p>${free ? `<strong>${free === 1 ? 'Free car wash available' : free + ' free car washes available'}</strong>` : `${left} ${left === 1 ? 'stamp' : 'stamps'} to the next free car wash.`}<br>${c.stamps} ${c.stamps === 1 ? 'stamp' : 'stamps'} earned in total</p></div></div>
    <button type="button" class="outline" data-act="write" data-id="${c.id}">${I('message', 16)} Message</button></details>`;
  }).join('');
}
const customersPage = () => heading('Customers', 'Contact details, visits and loyalty cards of everyone with an account.') + `<section class="panel">
  <label class="chat-search">${I('search', 17)}<input type="search" name="customer-search" autocomplete="off" aria-label="Find a customer" placeholder="Search name, email, mobile or plate" value="${esc(state.customerSearch)}"></label>
  <div id="customer-list">${customerList()}</div></section>`;
let customerTimer;
function searchCustomers(text) {
  state.customerSearch = text;
  clearTimeout(customerTimer);
  customerTimer = setTimeout(async () => {
    const { data } = await sb.rpc('customer_list', { p_search: text }), list = document.getElementById('customer-list');
    if (data && list && state.customerSearch === text) { D.customers = data; list.innerHTML = customerList(); }
  }, 250);
}

// ---------- Payments ----------
const money = n => '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cashOf = f => { const v = f.cash.value.trim().replace(/,/g, ''); return v === '' ? null : /^\d{1,7}(\.\d{1,2})?$/.test(v) ? +v : NaN; };
// Live "change due" next to the cash field.
function showChange(f) {
  const cash = cashOf(f), diff = cash - f.dataset.amount, bad = Number.isNaN(cash) || (cash !== null && diff < 0);
  f.querySelector('.cash-calculator-balance').innerHTML = cash === null ? '' : Number.isNaN(cash) ? '<span>Enter an amount with up to two decimal places.</span>' : `<span>${diff < 0 ? 'Amount short' : 'Change due'}</span><strong>${money(Math.abs(diff))}</strong>`;
  f.querySelector('button').disabled = bad;
}
function payments() {
  const list = D.work.filter(t => ACTIVE.includes(t.status) && !t.paid && t.total > 0).sort((a, b) => !!b.gcash_ref - !!a.gcash_ref);
  return '<div class="staff-jobs-header"><h2>Unpaid tickets</h2></div>' + (list.length ? `<div class="ticket-list">${list.map(t => `<article class="panel ticket-card"><div class="ticket-head"><div class="section-icon">${I('card', 20)}</div><div><h2>${no(t.ticket_no)} · ${esc(t.plate)}</h2><p>${esc(t.service_name)}${t.addons.length ? ` + ${t.addons.length} extra` : ''} · ${peso(t.total)}</p></div>${status(t)}</div>
  ${t.gcash_ref ? `<div class="gcash-payment"><p><strong>GCash reference</strong> ${esc(t.gcash_ref)} · Pending verification</p><div class="job-actions">${button(t, 'verify-gcash', 'Confirm GCash payment', { cls: 'primary', p: { ref: t.gcash_ref }, ask: `Confirm you've received ${peso(t.total)} in GCash for this reference?`, ok: 'GCash payment confirmed.' })}${button(t, 'reject-gcash', 'Clear reference', { p: { ref: t.gcash_ref }, ask: 'Clear this unverified GCash reference? The ticket will remain unpaid.', ok: 'GCash reference cleared. The ticket is still unpaid.' })}</div></div>`
    : `<form class="cash-calculator" data-form="pay" data-key="pay:${t.id}" data-id="${t.id}" data-amount="${t.total}"><div class="cash-calculator-fields"><label class="service-field">Cash received (₱)<input name="cash" inputmode="decimal" autocomplete="off" placeholder="0.00" maxlength="13"></label><div class="cash-calculator-balance" role="status"></div></div><button class="primary">Record in-person payment</button></form>
    <details class="gcash-payment" data-k="rec:${t.id}"><summary>Record GCash payment</summary><p>Show the QR to the customer. Check that <strong>${peso(t.total)}</strong> was received in GCash on <strong>${esc(SHOP.gcashNumber)}</strong>, then enter the transfer reference.</p>${paymentQr()}
    <form class="staff-form" data-form="recordGcash" data-key="rec:${t.id}" data-id="${t.id}" data-amount="${t.total}">${gcashField()}<button class="primary">Confirm GCash payment</button></form></details>`}</article>`).join('')}</div>` : empty('check', 'No unpaid tickets'));
}

// ---------- Admin ----------
const CATEGORIES = ['Supplies', 'Payroll', 'Utilities', 'Equipment', 'Rent', 'Other'];
const sum = (list, f) => list.reduce((n, x) => n + Number(f(x)), 0);
const totals = r => {
  const cash = sum(r.payments.filter(p => p.paid_via !== 'gcash'), p => p.total), gcash = sum(r.payments.filter(p => p.paid_via === 'gcash'), p => p.total), spent = sum(r.expenses, x => x.amount);
  return [['Recorded sales', cash + gcash], ['In person', cash], ['GCash', gcash], ['Expenses', spent], ['Sales less expenses', cash + gcash - spent]];
};
const via = p => p.paid_via === 'gcash' ? 'GCash' : 'In person';
function reportPanel() {
  const r = D.report?.date === state.reportDate ? D.report : null;
  return `<div class="report-header"><h2>Report by date</h2><div class="report-header-actions"><label class="service-field">Report date · Philippine time<input type="date" name="report-date" value="${state.reportDate}" required></label>${r ? `<button type="button" class="outline" data-act="csv">${I('download', 17)} Download CSV</button>` : ''}</div></div>
  ${r ? `<section class="panel admin-totals"><div class="queue-stats">${totals(r).map(([k, n]) => `<div><span>${k}</span><strong>${money(n)}</strong></div>`).join('')}</div><details data-k="payments"><summary>${r.payments.length} recorded ${r.payments.length === 1 ? 'payment' : 'payments'}</summary>${r.payments.map(p => `<div class="queue-row"><span>${no(p.ticket_no)} · ${via(p)}</span><strong>${money(p.total)}</strong></div>`).join('')}</details><small>Permanently deleted tickets are not included.</small></section>` : '<p class="panel">Loading daily report…</p>'}`;
}
function expensesPanel() {
  const r = D.report?.date === state.reportDate ? D.report : null;
  return `<section class="panel report-expenses"><div class="report-header"><h2>Expenses</h2><label class="service-field">Expense date · Philippine time<input type="date" name="report-date" value="${state.reportDate}" required></label></div><form class="staff-form" data-form="expense" data-key="expense"><div class="fields"><label>Category<select name="category">${CATEGORIES.map(c => `<option>${c}</option>`).join('')}</select></label><label>Amount (₱)<input name="amount" type="number" inputmode="decimal" min="0.01" max="999999.99" step="0.01" placeholder="0.00" required></label></div>
  <label class="service-field">Description<input name="description" placeholder="e.g. Car shampoo refill" maxlength="160" required></label><div class="job-actions"><button class="primary">${state.expense ? 'Save changes' : 'Record expense'}</button>${state.expense ? '<button type="button" class="outline" data-act="expense" data-id="">Cancel edit</button>' : ''}</div></form>
  ${r ? r.expenses.map(x => `<div class="queue-row report-expense-row"><div><strong>${esc(x.description)}</strong><small>${x.category}</small></div><strong>${money(x.amount)}</strong><button type="button" class="outline" data-act="expense" data-id="${x.id}" aria-label="Edit ${esc(x.description)}">Edit</button></div>`).join('') || '<p>No expenses recorded for this date.</p>' : ''}</section>`;
}
const ROLES = { staff: 'Staff (jobs, appointments, messages)', cashier: 'Cashier (payments only)', admin: 'Admin (everything)' };
const roleOptions = now => Object.entries(ROLES).map(([k, label]) => `<option value="${k}"${attr('selected', k === now)}>${label}</option>`).join('');
// Shown as plain text on purpose: the admin has to pass it on to the person.
const teamName = m => `<form class="assignment team-name" data-form="teamname" data-key="teamname:${esc(m.email)}" data-id="${esc(m.email)}">${nameField('Name shown in messages', m.name ?? '', 60)}<button class="outline">Save name</button></form>`;
const passwordField = (label, required) => `<label class="service-field">${label}<input name="password" minlength="8" maxlength="72" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="8 or more characters"${attr('required', required)}></label>`;
function teamRow(m) {
  if (m.email.toLowerCase() === user.email?.toLowerCase()) return `<div class="queue-row team-row"><b>${esc(m.email)}</b><span class="status">You · Admin</span></div>${teamName(m)}`;
  const open = state.passwordFor === m.email;
  return `<div class="queue-row team-row"><b>${esc(m.email)}</b><div class="job-actions"><select name="team-role" data-email="${esc(m.email)}" aria-label="Role of ${esc(m.email)}">${roleOptions(m.role)}</select>
  <button type="button" class="outline" data-act="password" data-id="${open ? '' : esc(m.email)}" aria-expanded="${open}">${open ? 'Close' : 'Set password'}</button><button type="button" class="outline delete-ticket" data-act="offteam" data-id="${esc(m.email)}">Remove</button></div></div>${teamName(m)}
  ${open ? `<form class="assignment ticket-editor" data-form="password" data-key="password" data-id="${esc(m.email)}">${passwordField('New password for ' + esc(m.email), true)}<button class="primary">Save password</button><p class="payment-note">If they already have an account, this replaces their old password.</p></form>` : ''}`;
}
const teamPanel = () => `<details class="panel staff-prices" data-k="team"><summary>Team</summary><p class="payment-note">They sign in with this exact email address, then see their dashboard. You can't change your own role here.</p>
  ${D.team.map(teamRow).join('')}
  <form class="assignment" data-form="teamadd" data-key="teamadd">${nameField('Name', '', 60)}<label class="service-field">Email<input name="email" type="email" maxlength="200" autocomplete="off" required></label>${passwordField('Password (optional)', false)}<label class="service-field">Role<select name="role">${roleOptions('staff')}</select></label><button class="primary">Add to team</button></form>
  <p class="payment-note">Set a password and they can sign in right away. Leave it empty and they create their own account with this email.</p></details>`;

const nameField = (label, value, max) => `<label class="service-field">${label}<input name="name" value="${esc(value)}" maxlength="${max}" required></label>`;
const moveButtons = (table, id) => [[-1, '↑', 'up'], [1, '↓', 'down']].map(([dir, icon, word]) => `<button type="button" class="outline" data-act="move" data-table="${table}" data-id="${id}" data-dir="${dir}" aria-label="Move ${word}">${icon}</button>`).join('');
const removeButton = (table, id) => `<button type="button" class="outline delete-ticket" data-act="unlist" data-table="${table}" data-id="${id}">Remove</button>`;
const priceEditor = () => `<details class="panel staff-prices" data-k="prices"><summary>Services and prices</summary>
  <p class="payment-note">${I('card', 16)} Changes show up for customers within 2 minutes. Tickets already booked keep their old price.</p>
  <h3>Vehicle types</h3><p class="payment-note">One list for all services. The order here is the order customers see.</p>
  <div class="ticket-editor">${D.types.map(v => `<form class="assignment" data-form="rename" data-key="type:${v.id}" data-id="${v.id}">${nameField('Name', v.name, 40)}<button class="primary">Save</button>${moveButtons('vehicle_types', v.id)}${removeButton('vehicle_types', v.id)}</form>`).join('')}
    <form class="assignment" data-form="addtype" data-key="addtype">${nameField('New vehicle type', '', 40)}<button class="outline">Add type</button></form></div>
  <h3>Services</h3><p class="payment-note">Leave a price empty if the service isn't offered for that vehicle type.</p>
  <div class="ticket-list">${D.services.map(s => `<div class="ticket-editor"><form data-form="service" data-key="service:${s.id}" data-id="${s.id}"><div class="assignment">${nameField('Service', s.name, 60)}${moveButtons('services', s.id)}${removeButton('services', s.id)}</div>
    <div class="assignment price-grid">${D.types.map(v => `<label class="service-field">${esc(v.name)} (₱)<input name="p:${v.id}" type="number" min="0" max="100000" step="1" placeholder="—" value="${D.priceRows.find(p => p.service_id === s.id && p.vehicle_type_id === v.id)?.price ?? ''}"></label>`).join('')}</div><button class="primary">Save ${esc(s.name)}</button></form></div>`).join('')}
  <div class="ticket-editor"><form class="assignment" data-form="addservice" data-key="addservice">${nameField('New service', '', 60)}<button class="primary">Add service</button></form></div></div></details>`;

// Price list and team changes must show at once, so drop the cached price list first.
const edit = (task, okText, key) => run(() => { catalogAt = 0; return task(); }, okText, key);
const listOf = table => table === 'services' ? D.services : D.types;
const nextPosition = table => listOf(table).reduce((n, x) => Math.max(n, x.position), 0) + 1;
// Swap with the neighbour, then renumber 1..n so positions stay unique.
async function move(table, id, dir) {
  const list = listOf(table).slice(), i = list.findIndex(x => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return { error: null };
  [list[i], list[j]] = [list[j], list[i]];
  const results = await Promise.all(list.map((x, k) => x.position === k + 1 ? { error: null } : sb.from(table).update({ position: k + 1 }).eq('id', x.id)));
  return results.find(r => r.error) || { error: null };
}
// Service name + every price: filled-in prices are saved, emptied ones are removed.
async function saveService(f, id) {
  const v = new FormData(f), upserts = [], clears = [];
  let r = await sb.from('services').update({ name: v.get('name').trim() }).eq('id', id);
  if (r.error) return r;
  for (const t of D.types) {
    const raw = v.get('p:' + t.id);
    if (raw === null) continue;
    if (raw === '') clears.push(t.id); else upserts.push({ service_id: id, vehicle_type_id: t.id, price: Math.round(+raw) });
  }
  if (upserts.length) { r = await sb.from('service_prices').upsert(upserts); if (r.error) return r; }
  if (clears.length) r = await sb.from('service_prices').delete().eq('service_id', id).in('vehicle_type_id', clears);
  return r;
}
function downloadCsv() {
  const r = D.report;
  // A leading = + - @ would run as a formula in Excel, so it gets an apostrophe in front.
  const cell = v => `"${String(v).replace(/^(?=[=+\-@\t\r])/, typeof v === 'number' ? '' : "'").replace(/"/g, '""')}"`;
  const rows = [['Wash & Dip daily report', r.date], [], ...totals(r), [], ['Ticket', 'Paid via', 'Amount'], ...r.payments.map(p => [no(p.ticket_no), via(p), p.total]), [], ['Expense', 'Category', 'Amount'], ...r.expenses.map(x => [x.description, x.category, Number(x.amount)])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(x => x.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = `wash-and-dip-${r.date}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Setting someone else's password needs the secret key, so it happens in a Supabase function (code: supabase-function-team-password.js, deployed as swift-responder).
async function setPassword(email, password) {
  const { error } = await sb.functions.invoke('swift-responder', { body: { email, password } });
  if (!error) return { error: null };
  const answer = await error.context?.json?.().catch(() => null);
  return { error: { message: answer?.error ?? 'The password function did not answer. Check that swift-responder is deployed in Supabase → Edge Functions.' } };
}

// ---------- Wiring (used by app.js) ----------
const TEAM = {
  staff: { allowed: () => doesJobs(), draw: jobs },
  cashier: { allowed: () => takesPay(), draw: payments },
  appointments: { allowed: () => doesJobs(), draw: appointments },
  messages: { allowed: () => !!role && !isAdmin(), draw: inbox }, // admins use Chat on the customer page
  completed: { allowed: () => doesJobs(), draw: () => closed(D.completed, false) },
  archived: { allowed: () => isAdmin(), draw: () => closed(D.archived, true) },
  shop: { allowed: () => doesJobs(), draw: shopBoard },
  admin: { allowed: () => isAdmin(), draw: () => expensesPanel() + teamPanel() + priceEditor() },
};
const TEAM_ACTS = {
  preview: (b, id) => { state.preview = state.preview === id ? null : id; render(); },
  edit: (b, id) => { delete state.typed['edit:' + (id || state.editing)]; state.editing = id || null; render(); },
  thread: (b, id) => {
    state.person = D.people.find(p => p.id === id) ?? null;
    state.thread = id || null; D.chat = []; D.threadTickets = []; render(); refresh();
  },
  write: (b, id) => { const person = D.customers.find(c => c.id === id); go('chat'); Object.assign(state, { person, thread: id }); render(); refresh(); },
  csv: downloadCsv,
  expense: (b, id) => {
    const x = D.report?.expenses.find(e => e.id === id);
    state.expense = x ? id : null;
    if (x) state.typed.expense = { category: x.category, amount: String(x.amount), description: x.description }; else delete state.typed.expense;
    render(true);
  },
  password: (b, email) => { delete state.typed.password; state.passwordFor = email || null; render(); },
  offteam: (b, email) => { if (confirm(`Remove ${email} from the team? They can still sign in as a customer.`)) run(() => sb.from('staff').delete().eq('email', email), 'Removed from the team.'); },
  move: (b, id) => edit(() => move(b.dataset.table, id, +b.dataset.dir)),
  unlist: (b, id) => { const { table } = b.dataset; if (confirm(table === 'services' ? 'Remove this service and all its prices? Existing tickets keep it.' : 'Remove this vehicle type? Its prices in every service are removed too.')) edit(() => sb.from(table).delete().eq('id', id), 'Removed from the price list.'); },
};
const TEAM_CHANGES = {
  'report-date': el => { if (!el.value) return; Object.assign(state, { reportDate: el.value, expense: null }); el.blur(); render(); refresh(); },
  'team-role': el => { const { email } = el.dataset; el.blur(); run(() => sb.from('staff').update({ role: el.value }).eq('email', email), `${email} is now ${el.value}.`); },
};
const number = v => v === undefined || v === '' ? null : +v;
const TEAM_FORMS = {
  walkin: f => {
    const p = picked(f);
    run(() => sb.rpc('book_ticket', { p_service: p.service_id, p_type: p.type_id, p_price: p.price, p_plate: f.plate.value, p_color: f.color.value, p_mobile: normMobile(f.mobile.value), p_walk_in: true }), 'Walk-in added to the queue.', 'walkin');
  },
  edit: async (f, id) => { if (await act(id, 'edit', { plate: f.plate.value, color: f.color.value, ...picked(f) }, 'Ticket updated.', f.dataset.key)) { state.editing = null; render(); } },
  estimates: (f, id) => act(id, 'estimates', { wait: f.wait ? number(f.wait.value) : D.work.find(t => t.id === id)?.wait_minutes ?? null, service: number(f.service.value) }, 'Queue estimates updated.', f.dataset.key),
  assign: (f, id) => act(id, 'assign', { name: f.who.value }, f.who.value ? 'Staff assignment saved.' : 'Staff assignment cleared.', f.dataset.key),
  pay: (f, id) => {
    const due = +f.dataset.amount, cash = cashOf(f);
    if (confirm(cash === null ? `Record ${money(due)} received in person?` : `Record ${money(due)} paid in person? Cash received: ${money(cash)}. Change due: ${money(cash - due)}.`)) act(id, 'pay', { amount: due }, 'Payment recorded.', f.dataset.key);
  },
  recordGcash: (f, id) => { if (confirm(`Confirm you received ${peso(f.dataset.amount)} in GCash for this ticket?`)) act(id, 'record-gcash', { ref: f.ref.value.trim(), amount: +f.dataset.amount }, 'GCash payment confirmed.', f.dataset.key); },
  expense: async f => {
    const row = { category: f.category.value, amount: +f.amount.value, description: f.description.value.trim() }, id = state.expense;
    if (await run(() => id ? sb.from('expenses').update(row).eq('id', id) : sb.from('expenses').insert({ ...row, spent_on: state.reportDate }), id ? 'Expense updated.' : 'Expense recorded.', 'expense')) { state.expense = null; render(); }
  },
  teamadd: f => {
    const email = f.email.value.trim().toLowerCase(), password = f.password.value, role = f.role.value;
    return run(async () => {
      const added = await sb.from('staff').insert({ email, role, name: f.elements.name.value.trim() });
      if (added.error || !password) return added;
      const { error } = await setPassword(email, password);
      return { error: error && { message: `${email} is on the team, but the password was not set. ${error.message}` } };
    }, password ? `${email} can now sign in with the password you set.` : 'Added to the team.', 'teamadd');
  },
  teamname: (f, email) => run(() => sb.rpc('set_team_name', { p_email: email, p_name: f.elements.name.value.trim() }), 'Name saved. Messages now show it.', f.dataset.key),
  password: async (f, email) => { if (await run(() => setPassword(email, f.password.value), `Password saved. ${email} can now sign in with it.`, 'password')) { state.passwordFor = null; render(); } },
  rename: (f, id) => edit(() => sb.from('vehicle_types').update({ name: f.elements.name.value.trim() }).eq('id', id), 'Vehicle type saved.', f.dataset.key),
  addtype: f => edit(() => sb.from('vehicle_types').insert({ name: f.elements.name.value.trim(), position: nextPosition('vehicle_types') }), 'Vehicle type added. Set its prices under each service.', 'addtype'),
  service: (f, id) => edit(() => saveService(f, id), 'Prices saved.', f.dataset.key),
  addservice: f => edit(() => sb.from('services').insert({ name: f.elements.name.value.trim(), position: nextPosition('services') }), 'Service added. Set its prices below.', 'addservice'),
};
