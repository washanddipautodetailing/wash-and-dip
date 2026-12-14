// Checks the database rules without touching Supabase: npm i @electric-sql/pglite, then: node supabase.test.mjs
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = process.env.SQL_DIR || '.';
const db = new PGlite();
// Minimal stand-in for what Supabase provides.
await db.exec(`create role anon; create role authenticated; create schema auth;
  grant usage on schema auth, public to anon, authenticated;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;`);
await db.exec(readFileSync(`${dir}/supabase.sql`, 'utf8'));
const ids = { ana: 1, ben: 2, staff: 3, cash: 4, owner: 5 }, uid = n => `00000000-0000-0000-0000-00000000000${ids[n]}`;
for (const n in ids) await db.query('insert into auth.users values ($1,$2,$3)', [uid(n), `${n}@x.com`, { first_name: n, last_name: 'Cruz', mobile: '09171234567' }]);
const as = async (who, sql, args = []) => db.transaction(async tx => {
  await tx.query(`select set_config('test.jwt', $1, true)`, [who ? JSON.stringify({ sub: uid(who), email: `${who}@x.com` }) : '']);
  await tx.exec(`set local role ${who ? 'authenticated' : 'anon'}`);
  return (await tx.query(sql, args)).rows;
});
const denied = (p, re) => assert.rejects(p, re);
// Data from before the update.
await db.exec(`insert into public.staff (email, admin) values ('Owner@x.com', true), ('staff@x.com', false)`);
await as('ana', `insert into public.tickets (plate, service_id, vehicle_type_id) select 'OLD 1', service_id, vehicle_type_id from public.service_prices p join public.services s on s.id = p.service_id where s.name = 'Car Wash' limit 1`);
await db.exec(`update public.tickets set paid = true, status = 'collected'`);
await db.exec(readFileSync(`${dir}/supabase-update-1.sql`, 'utf8'));

const one = async (sql, args) => (await db.query(sql, args)).rows[0];
const price = (s, v) => one(`select p.service_id s, p.vehicle_type_id v, p.price from public.service_prices p join public.services s on s.id = p.service_id join public.vehicle_types v on v.id = p.vehicle_type_id where s.name = $1 and v.name like $2`, [s, v]);
const wash = await price('Car Wash', 'Small%'), wax = await price('Hand Wax', 'Small%');
assert.equal((await price('Premium Wash', 'XXLarge%')).price, 2500);
const old = await one(`select * from public.tickets`);
assert.ok(old.paid && old.total === 160 && old.paid_via === 'cash', 'old ticket kept');
assert.equal((await one(`select role from public.staff where email = 'Owner@x.com'`)).role, 'admin');

const book = async (who, plate, o = {}) => {
  const p = o.p || wash;
  const [{ book_ticket: n }] = await as(who, 'select public.book_ticket($1,$2,$3,$4,$5,$6,$7,$8)', [p.s, p.v, o.price ?? p.price, plate, 'Red', o.mobile ?? '09171234567', o.at ?? null, !!o.walkIn]);
  return (await one('select id from public.tickets where ticket_no = $1', [n])).id;
};
const act = (who, id, action, p = {}) => as(who, 'select public.ticket_action($1,$2,$3)', [id, action, p]);
const t = id => one('select * from public.tickets where id = $1', [id]);

// Team list: only admins, and never their own row.
assert.equal((await as('staff', 'select * from public.staff')).length, 0);
await denied(as('ana', `insert into public.staff (email, role) values ('ana@x.com', 'admin')`), /row-level security/);
await denied(as('staff', `insert into public.staff (email, role) values ('ana@x.com', 'admin')`), /row-level security/);
await as('staff', `update public.staff set role = 'admin'`);
await as('owner', `update public.staff set role = 'staff'`);
await as('owner', `delete from public.staff where email = 'Owner@x.com'`);
assert.deepEqual((await db.query('select role from public.staff order by role')).rows.map(r => r.role), ['admin', 'staff']);
await as('owner', `insert into public.staff (email, role) values ('cash@x.com', 'cashier')`);

// Booking.
await denied(book(null, 'AAA 1'), /permission denied/);
await denied(as('ana', `insert into public.tickets (plate) values ('X 1')`), /permission denied/);
await denied(as('ana', `update public.tickets set paid = true`), /permission denied/);
await denied(book('ana', 'AAA 1', { price: 1 }), /price has changed/);
await denied(book('ana', 'AAA 1', { mobile: '123' }), /valid mobile/);
await denied(book('ana', 'AAA 1', { walkIn: true }), /Only staff/);
await denied(book('ana', 'AAA 1', { at: '2020-01-01' }), /90 days/);
const a = await book('ana', ' aaa  1 ');
assert.equal((await t(a)).plate, 'AAA 1');
await denied(book('ben', 'AAA 1'), /one_active_per_plate/);
assert.equal((await as('ben', 'select * from public.tickets')).length, 0, 'no peeking at other customers');
assert.deepEqual(Object.keys((await as(null, 'select * from public.public_queue()'))[0]), ['ticket_no', 'status']);
await denied(as(null, 'select * from public.tickets'), /permission denied/);
await denied(as('ana', 'select * from public.price_row($1,$2,1)', [wash.s, wash.v]), /permission denied/);

// Roles on one ticket.
for (const x of ['start', 'pay', 'assign', 'edit', 'delete', 'verify-gcash', 'nonsense']) await denied(act('ana', a, x, { amount: 160 }), /permission/);
await denied(act('ben', a, 'cancel'), /not found/);
await denied(act('cash', a, 'start'), /permission/);
await denied(act('staff', a, 'pay', { amount: 160 }), /permission/);
await denied(act('staff', a, 'ready'), /just updated/);
await act('staff', a, 'start');
await denied(act('ana', a, 'cancel'), /just updated/);
await act('staff', a, 'assign', { name: 'LEO' });
await act('staff', a, 'estimates', { wait: null, service: 30 });
await act('ana', a, 'add-service', { service_id: wax.s, type_id: wax.v, price: 400 });
assert.equal((await t(a)).total, 560);
await act('staff', a, 'ready');
await denied(act('staff', a, 'collect'), /payment first/);
await denied(act('ana', a, 'remove-service', { addon: (await t(a)).addons[0].id }), /just updated/);
await act('staff', a, 'add-service', { service_id: wax.s, type_id: wax.v, price: 400 });
assert.equal((await t(a)).status, 'washing', 'extra work sends it back');
await act('staff', a, 'remove-service', { addon: (await t(a)).addons[1].id });
await act('staff', a, 'ready');
// GCash.
await denied(act('ana', a, 'submit-gcash', { ref: '123', amount: 560 }), /reference/);
await denied(act('ana', a, 'submit-gcash', { ref: 'REF123456', amount: 1 }), /total is now/);
await act('ana', a, 'submit-gcash', { ref: 'REF123456', amount: 560 });
await denied(act('ana', a, 'add-service', { service_id: wax.s, type_id: wax.v, price: 400 }), /just updated|GCash/);
await denied(act('cash', a, 'pay', { amount: 560 }), /GCash/);
await denied(act('cash', a, 'verify-gcash', { ref: 'OTHER1' }), /was changed/);
await act('cash', a, 'reject-gcash', { ref: 'REF123456' });
await act('ana', a, 'submit-gcash', { ref: 'REF999999', amount: 560 });
await act('cash', a, 'verify-gcash', { ref: 'REF999999' });
await denied(act('cash', a, 'pay', { amount: 560 }), /paid/);
await act('staff', a, 'collect');
const stamps = async who => +(await as(who, 'select coalesce(sum(points),0) n from public.loyalty_log'))[0].n;
assert.equal(await stamps('ana'), 2, 'old ticket + this one');
assert.equal(await stamps('ben'), 0);
// Archive and delete keep the stamp.
await act('staff', a, 'archive');
await denied(act('staff', a, 'delete'), /permission/);
await act('owner', a, 'delete');
assert.equal(await stamps('ana'), 2);
// Free wash.
let id = await book('ana', 'FREE 1');
await denied(act('ana', id, 'redeem'), /5 stamps/);
await act('ana', id, 'cancel');
for (let i = 0; i < 3; i++) { const x = await book('ana', `LOY ${i}`); await act('owner', x, 'pay', { amount: 160 }); await act('staff', x, 'start'); await act('staff', x, 'ready'); await act('staff', x, 'collect'); }
id = await book('ana', 'FREE 1');
await act('ana', id, 'redeem');
assert.equal((await t(id)).total, 0);
const second = await book('ana', 'FREE 2');
await denied(act('ana', second, 'redeem'), /5 stamps/);
await denied(act('staff', id, 'edit', { plate: 'FREE 1', color: '', service_id: wax.s, type_id: wax.v, price: 400 }), /stay a car wash/);
await act('ana', id, 'cancel');
await act('ana', second, 'redeem');
await act('staff', second, 'start'); await act('staff', second, 'ready'); await act('staff', second, 'collect');
assert.equal(await stamps('ana'), 0);
// Appointments and walk-ins.
const ap = await book('ben', 'APT 1', { at: new Date(Date.now() + 864e5).toISOString() });
assert.ok(!(await as(null, 'select * from public.public_queue()')).length, 'appointments stay out of the queue');
await denied(act('staff', ap, 'check-in'), /just updated/);
await act('staff', ap, 'confirm'); await act('staff', ap, 'check-in');
const w = await book('staff', 'WALK 1', { walkIn: true });
assert.equal((await t(w)).customer_id, null);
await act('staff', w, 'edit', { plate: 'walk 2', color: 'Blue', service_id: wax.s, type_id: wax.v, price: 400 });
assert.deepEqual([(await t(w)).plate, (await t(w)).total], ['WALK 2', 400]);
// Chat and expenses.
await as('ben', `insert into public.messages (customer_id, body) values ($1, 'Hi')`, [uid('ben')]);
await denied(as('ana', `insert into public.messages (customer_id, body) values ($1, 'fake')`, [uid('ben')]), /row-level/);
await denied(as('ben', `insert into public.messages (customer_id, body, from_shop) values ($1, 'fake', true)`, [uid('ben')]), /row-level/);
await as('staff', `insert into public.messages (customer_id, body, from_shop) values ($1, 'Hello', true)`, [uid('ben')]);
assert.equal((await as('ana', 'select * from public.messages')).length, 0);
assert.equal((await as('ana', 'select * from public.chat_threads()')).length, 0);
assert.equal((await as('cash', 'select * from public.chat_threads()')).length, 0);
assert.equal((await as('staff', 'select * from public.chat_threads()'))[0].name, 'ben Cruz');
await denied(as('staff', `insert into public.expenses (spent_on, category, description, amount) values ('2026-01-01','Rent','x',1)`), /row-level/);
await as('owner', `insert into public.expenses (spent_on, category, description, amount) values ('2026-01-01','Rent','x',1.5)`);
assert.equal((await as('cash', 'select * from public.expenses')).length, 0);
// Update 2: people search and private team messages.
await db.exec(readFileSync(`${dir}/supabase-update-2.sql`, 'utf8'));
const say = (who, to, body, shop = true) => as(who, 'insert into public.messages (customer_id, body, from_shop) values ($1, $2, $3)', [uid(to), body, shop]);
const inbox = async who => (await as(who, 'select * from public.chat_threads()')).map(x => x.name).sort();
assert.equal((await as('ben', 'select * from public.messages')).length, 2, 'old messages kept');
await say('owner', 'staff', 'private note');
await say('owner', 'cash', 'for the cashier');
await say('owner', 'ana', 'hello ana');
await say('staff', 'staff', 'reply to admin', false);
await say('staff', 'ana', 'from staff');
await denied(say('staff', 'cash', 'x'), /row-level/);
await denied(say('cash', 'ana', 'x'), /row-level/);
await denied(say('ana', 'ben', 'x'), /row-level/);
await denied(say('staff', 'staff', 'posing as admin'), /row-level/);
await denied(as('owner', 'insert into public.messages (customer_id, body, from_shop, team) values ($1, $2, true, false)', [uid('staff'), 'x']), /permission denied/);
assert.deepEqual(await inbox('owner'), ['ana Cruz', 'ben Cruz', 'cash Cruz', 'staff Cruz']);
assert.deepEqual(await inbox('staff'), ['ana Cruz', 'ben Cruz', 'staff Cruz'], 'staff do not see the cashier chat');
assert.deepEqual(await inbox('cash'), ['cash Cruz']);
assert.deepEqual(await inbox('ana'), ['ana Cruz']);
assert.equal((await as('cash', 'select * from public.messages')).length, 1);
const find = async (who, q) => (await as(who, 'select * from public.chat_people($1)', [q])).map(x => x.name);
assert.deepEqual(await find('owner', ''), ['cash Cruz', 'staff Cruz', 'ana Cruz', 'ben Cruz'], 'team first');
assert.deepEqual(await find('owner', ' BEN '), ['ben Cruz']);
assert.deepEqual(await find('owner', 'apt 1'), ['ben Cruz'], 'by plate');
assert.deepEqual(await find('owner', '%'), []);
for (const x of ['staff', 'cash', 'ana']) assert.deepEqual(await find(x, ''), []);
await denied(as(null, 'select * from public.chat_people()'), /permission denied/);
await denied(as('ana', 'select public.on_team($1)', [uid('staff')]), /permission denied/);
await as('owner', "delete from public.staff where email = 'cash@x.com'");
assert.ok(!(await inbox('staff')).includes('cash Cruz'), 'still private after leaving the team');
// Update 3: the Customers page.
await db.exec(readFileSync(`${dir}/supabase-update-3.sql`, 'utf8'));
const customers = async (who, q = '') => as(who, 'select * from public.customer_list($1)', [q]);
const all = await customers('owner'), log = (await db.query('select customer_id, points from public.loyalty_log')).rows;
assert.ok(all.some(x => x.name === 'ana Cruz') && !all.some(x => x.name === 'staff Cruz'), 'customers, not the team');
for (const c of all) {
  const own = log.filter(l => l.customer_id === c.id), paid = (await db.query('select coalesce(sum(total), 0)::int n from public.tickets where customer_id = $1 and paid', [c.id])).rows[0].n;
  assert.deepEqual([Number(c.stamps), Number(c.points), Number(c.spent), Number(c.total)], [own.filter(l => l.points > 0).length, own.reduce((n, l) => n + l.points, 0), paid, all.length]);
}
assert.ok(all.find(x => x.name === 'ana Cruz').stamps > 0);
assert.deepEqual((await customers('owner', ' BEN ')).map(x => x.name), ['ben Cruz']);
assert.deepEqual((await customers('owner', 'apt 1')).map(x => x.name), ['ben Cruz'], 'by plate');
for (const x of ['staff', 'ana', 'cash']) assert.deepEqual(await customers(x), [], x + ' sees no customers');
await denied(as(null, 'select * from public.customer_list()'), /permission denied/);
// Deleting an account keeps its sales.
await db.query('delete from auth.users where id = $1', [uid('ana')]);
assert.equal(+(await one('select count(*) n from public.tickets where paid')).n, 4);
console.log('All database checks passed');
