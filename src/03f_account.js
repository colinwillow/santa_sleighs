// ---------------------------------------------------------------- ACCOUNTS (COSMETICS step 5, build 967, docs/COSMETICS.md + docs/SUPABASE.md; the tables: supabase/schema.sql).
// GUEST FIRST: the game never waits on this. A few seconds after load, in the background, she signs in to Colin's Supabase project as an ANONYMOUS guest
// (auth /signup, no email); the session (access + refresh token) is kept in localStorage 'santa.sb.sess' and refreshed before it runs out, so the same
// guest comes back every launch. Then: her PROFILE (name, scrap), her INVENTORY (what she owns) and her LOADOUT (one row per slot) are read.
// LOCAL IS THE TRUTH ON SCREEN: the game always draws the local loadout ('santa.cos', 03e) -- offline, slow, or signed out it just keeps working.
//   * SYNC: every ACCT.every s, if the local loadout changed since the last push, its slots go up (an upsert of loadout rows). The server only takes
//     a STOCK item or one she OWNS (row-level security, schema.sql); a slot holding something she doesn't own on the server yet (everything is
//     unlocked locally until crates, step 7) stays local and is not sent. On sign-in, a server loadout NEWER than the local one (another device,
//     step 6) is pulled down first ('santa.cos.t' = when the local loadout last changed).
//   * Any failure (no network, a timeout, the project asleep) = status OFFLINE, retried later. Nothing here can block a frame or a menu.
// Only the PUBLIC project URL + publishable key are in the client (both public by design). NO secret key, ever.
// Off under automation (navigator.webdriver) and with ?noacct (no junk guests from test runs). Perf panel ONLINE: ACCOUNT status + SYNC NOW.
// Debug: window.JAX.acct (ACCT, sync(), signOut()).
const ACCT = { url: 'https://tarsgyqrwssqkiwobapb.supabase.co', key: 'sb_publishable_YSEeqQhRV7cL95KC6BiwNA_lXARCbf5', skey: 'santa.sb.sess',
  st: 'off', sess: null, uid: null, profile: null, owned: new Set(), server: {}, pushed: null, every: 6, retry: 60, timeout: 8000, lastErr: '', busy: false, lbl: null };
try { ACCT.sess = JSON.parse(localStorage.getItem(ACCT.skey) || 'null'); } catch (e) {}
// (981) STEP 7 -- BLUEPRINTS (docs/COSMETICS.md section 3; the server side: supabase/schema.sql cos_earn / cos_open / cos_build, one transaction each).
// OWNERSHIP: an item is wearable if it is STOCK, or in her server INVENTORY (cached in 'santa.sb.inv' so it holds offline), or DEV UNLOCK ALL is on
// (perf COSMETICS, 'santa.cosdev', for testing). A saved pick she doesn't own falls back to stock (cosEnforce; never during the locker's preview).
// EARNED CRATES: the first sign-in of the day ('daily') and every 10 minutes actually playing ('session') ask the server; it checks the cooldown +
// daily cap and grants a crate (+ SCRAP). The locker's CRATES tab opens them (cos_open: a BLUEPRINT, or SCRAP for a duplicate) and builds them (cos_build).
ACCT.mods = {}; try { ACCT.mods = JSON.parse(localStorage.getItem('santa.sb.mods') || '{}'); } catch (e) {} /* (1003) modifiers per owned item, cached for offline */
function acctModsSet(inv) { const M = {}; for (const r of inv || []) if (r.mods && r.mods.length) M[r.item_id] = r.mods; const ch = JSON.stringify(M) !== JSON.stringify(ACCT.mods); ACCT.mods = M;
  try { localStorage.setItem('santa.sb.mods', JSON.stringify(M)); } catch (e) {} if (ch) { for (const s of COS.slots) cosApply(s); if (typeof ACCS !== 'undefined' && ACCS.me) ACCS.me.eq = {}; if (typeof ACCS !== 'undefined') ACCS.wpnId = null; } } /* a change re-dresses her */
ACCT.crates = []; ACCT.bps = []; ACCT.odds = []; ACCT.costs = {}; ACCT.shop = null; /* (983) the item shop's rotation (cos_shop) */ ACCT.play = 0; ACCT.playEvery = 600;
try { for (const id of JSON.parse(localStorage.getItem('santa.sb.inv') || '[]')) ACCT.owned.add(id); } catch (e) {}
COS.dev = false; try { COS.dev = localStorage.getItem('santa.cosdev') === '1'; } catch (e) {}
function cosOwned(id) { const it = cosItem(id); return !!it && (it.rarity === 'stock' || COS.dev || ACCT.owned.has(id)); }
function cosDefault(s) { return cosItem(s + '_stock') ? s + '_stock' : s + '_none'; }
function cosEnforce() { if (typeof LOCK !== 'undefined' && LOCK.open) return; let saved = {}; try { saved = JSON.parse(localStorage.getItem(COS.key) || '{}'); } catch (e) {} let ch = false;
  for (const s of [...COS.slots, ...COS.accSlots]) { if (COS.eq[s] && !cosOwned(COS.eq[s])) { COS.eq[s] = cosDefault(s); cosApply(s); ch = true; } if (saved[s] && !cosOwned(saved[s])) { saved[s] = cosDefault(s); ch = true; } }
  if (ch) try { localStorage.setItem(COS.key, JSON.stringify(Object.assign(saved, COS.eq))); } catch (e) {} }
setTimeout(cosEnforce, 0);
async function acctRpc(fn, args) { return acctFetch('/rest/v1/rpc/' + fn, { method: 'POST', body: args || {} }); }
async function acctEco() { const u = encodeURIComponent(ACCT.uid); /* crates + blueprints + the odds + the costs (+ her SCRAP) */
  const [cr, bp, od, rv, pr] = await Promise.all([acctFetch('/rest/v1/crates_owned?select=id,series,source,earned_at&opened_at=is.null&user_id=eq.' + u + '&order=id'),
    acctFetch('/rest/v1/blueprints?select=id,item_id,created_at&built_at=is.null&user_id=eq.' + u + '&order=id'), acctFetch('/rest/v1/crate_odds?select=series,rarity,sort,chance&order=series,sort'),
    acctFetch('/rest/v1/rarity_values?select=rarity,build_cost,dup_scrap'), acctFetch('/rest/v1/profiles?select=name,scrap,tag&id=eq.' + u)]);
  try { ACCT.shop = await acctRpc('cos_shop', {}); } catch (e) {} /* (983) today's rotation */
  ACCT.crates = cr || []; ACCT.bps = bp || []; ACCT.odds = od || []; ACCT.costs = {}; for (const r of rv || []) ACCT.costs[r.rarity] = r; if (pr && pr[0]) ACCT.profile = pr[0];
  if (typeof lkRefresh === 'function') lkRefresh(); }
function acctToast(t) { try { if (typeof selecting !== 'undefined' && selecting && typeof mmToast === 'function') mmToast(t); else if (typeof lootToast === 'function') lootToast(t, 0xff3ad2); } catch (e) {} }
async function acctEarn(reason) { if (ACCT.st !== 'in') return null; try { const r = await acctRpc('cos_earn', { p_reason: reason });
    if (r && r.granted) { const sr = r.series || ''; acctToast('CRATE EARNED · ' + sr.toUpperCase() + ' SERIES · +' + r.scrap + ' SCRAP'); await acctEco(); } return r; }
  catch (e) { return null; } }
ACCT.on = !navigator.webdriver && !/[?&]noacct\b/.test(location.search);
// ---------------------------------------------------------------- (998) STEP 6 -- ACCOUNT LINKING (docs/COSMETICS.md 1; Colin's switches: docs/SUPABASE.md "Step 6").
// SAVE YOUR STUFF: the guest becomes a real account and KEEPS THE SAME PLAYER (same id: every item, crate, SCRAP, the tag):
//   * EMAIL: PUT /auth/v1/user {email} on the guest -> Supabase emails a confirm link -> tapping it opens the game with the session in the URL hash.
//   * GOOGLE / APPLE: /auth/v1/user/identities/authorize on the guest ("Allow manual linking" must be ON) -> the provider -> back to the game.
// SIGN IN on another device (an account that's already saved): an email link (/auth/v1/otp, create_user false) or Google / Apple (/auth/v1/authorize).
// That REPLACES this device's guest (its items stay with that guest), so the panel says so first; the account's own loadout wins (santa.cos.t = 0).
// Which buttons show comes from /auth/v1/settings (external.email / google / apple), so APPLE appears by itself once Colin enables it.
// Every failure is shown in words (the hash's error_description, or acctWhy); "identity already exists" offers SIGN IN with that account instead.
ACCT.providers = null; ACCT.user = null; ACCT.note = '';
ACCT.back = location.origin + location.pathname;     /* where the links come back to (Colin adds it to Authentication > URL Configuration > Redirect URLs) */
function acctJwtSub(t) { try { const p = JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return p.sub || null; } catch (e) { return null; } }
(function acctReturn() { /* coming back from an email link / Google / Apple: the session (or the error) is in the URL hash or query */
  let h = ''; try { h = location.hash.replace(/^#/, ''); } catch (e) {} const q = new URLSearchParams(h), q2 = new URLSearchParams(location.search);
  const err = q.get('error_description') || q2.get('error_description'), code = q.get('error_code') || q2.get('error_code') || q.get('error') || q2.get('error');
  if (!q.get('access_token') && !err) return;
  let mode = ''; try { mode = localStorage.getItem('santa.sb.mode') || ''; localStorage.removeItem('santa.sb.mode'); } catch (e) {}
  if (q.get('access_token')) { acctKeep({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: q.get('expires_in'), expires_at: q.get('expires_at') });
    if (mode === 'signin') { try { localStorage.setItem('santa.cos.t', '0'); localStorage.removeItem('santa.sb.inv'); } catch (e) {} ACCT.owned = new Set(); } /* another account: its loadout + inventory win */
    ACCT.note = mode === 'signin' ? 'SIGNED IN' : 'ACCOUNT SAVED · your stuff is safe'; }
  else { const dup = /identity_already_exists|already linked|already registered|email_exists/i.test((code || '') + ' ' + err);
    ACCT.note = dup ? 'THAT ACCOUNT IS ALREADY SAVED · use SIGN IN instead (LOCKER > SAVE)' : 'COULD NOT SAVE: ' + String(err).replace(/\+/g, ' ').slice(0, 90); ACCT.linkErr = ACCT.note; }
  try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&](error|error_code|error_description)=[^&]*/g, '').replace(/^&/, '?')); } catch (e) {}
  setTimeout(() => acctToast(ACCT.note), 4500); })();
async function acctSettings() { try { const r = await acctFetch('/auth/v1/settings', { noAuth: true }); ACCT.providers = (r && r.external) || {}; } catch (e) {} }
async function acctUser() { try { const u = await acctFetch('/auth/v1/user'); ACCT.user = { anon: !!u.is_anonymous, email: u.email || '', providers: (u.identities || []).map(i => i.provider) }; } catch (e) {} }
function acctProv(p) { if (p === 'apple' && ACCT.appleForce) return true; return !!(ACCT.providers && ACCT.providers[p]); }
async function acctLinkEmail(email) { email = String(email || '').trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('that email doesn\'t look right');
  await acctFetch('/auth/v1/user?redirect_to=' + encodeURIComponent(ACCT.back), { method: 'PUT', body: { email } });
  try { localStorage.setItem('santa.sb.mode', 'link'); } catch (e) {} return 'CHECK ' + email.toUpperCase() + ' · tap the link to finish saving'; }
async function acctLinkOAuth(p) { const r = await acctFetch('/auth/v1/user/identities/authorize?provider=' + p + '&redirect_to=' + encodeURIComponent(ACCT.back) + '&skip_http_redirect=true');
  if (!r || !r.url) throw new Error('no link from the server'); try { localStorage.setItem('santa.sb.mode', 'link'); } catch (e) {} location.href = r.url; }
function acctSignInOAuth(p) { try { localStorage.setItem('santa.sb.mode', 'signin'); } catch (e) {} location.href = ACCT.url + '/auth/v1/authorize?provider=' + p + '&redirect_to=' + encodeURIComponent(ACCT.back); }
async function acctSignInEmail(email) { email = String(email || '').trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('that email doesn\'t look right');
  await acctFetch('/auth/v1/otp?redirect_to=' + encodeURIComponent(ACCT.back), { method: 'POST', body: { email, create_user: false }, noAuth: true });
  try { localStorage.setItem('santa.sb.mode', 'signin'); } catch (e) {} return 'CHECK ' + email.toUpperCase() + ' · tap the link to sign in'; }
function acctSignOutSaved() { /* a SAVED account only: its stuff stays on the account; this device starts a fresh guest */
  acctSignOut(); try { localStorage.removeItem('santa.sb.inv'); localStorage.setItem('santa.cos.t', '0'); } catch (e) {} ACCT.user = null; cosEnforce(); setTimeout(() => acctSync(true), 300); }
try { ACCT.appleForce = localStorage.getItem('santa.applebtn') === '1'; } catch (e) {}

function acctSet(st, err) { ACCT.st = st; if (err !== undefined) ACCT.lastErr = String(err || '').slice(0, 140); if (ACCT.lbl) ACCT.lbl(); if (typeof lkRefresh === 'function') lkRefresh(); }
// (988) a READABLE reason (shown on the perf panel's ACCOUNT line and in the locker header): the status + the server's words + where to fix it
function acctWhy(st, msg, path) { const m = msg || ('HTTP ' + st);
  if (/anonymous sign-ins are disabled|anonymous/i.test(m) && /signup/.test(path)) return st + ' guest sign-in is OFF (Supabase: Authentication > Sign In / Providers > Allow anonymous sign-ins)';
  if (/signups? not allowed|signup(s)? (are )?disabled/i.test(m)) return st + ' new sign-ups are OFF (Supabase: Authentication > Sign In / Providers > Allow new users to sign up)';
  if (/manual linking/i.test(m)) return st + ' linking is OFF (Supabase: Authentication > Sign In / Providers > Allow manual linking)';
  if (/already (been )?registered|email_exists|already exists/i.test(m)) return st + ' that email / account is already saved: use SIGN IN instead';
  if (/provider is not enabled|unsupported provider/i.test(m)) return st + ' that sign-in is not switched on in Supabase yet';
  if (/captcha/i.test(m)) return st + ' captcha is ON (Supabase: Authentication > Attack Protection > captcha: off, or the game needs a captcha)';
  if (st === 429) return '429 too many sign-ins from this network, wait a few minutes (' + m + ')';
  if (st === 404 && /rpc|rest/.test(path)) return '404 the server is missing ' + path.replace(/^\/rest\/v1\/(rpc\/)?/, '').replace(/\?.*$/, '') + ' (run supabase/schema.sql again)';
  return st + ' ' + m; }
async function acctFetch(path, o = {}) { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ACCT.timeout);
  const h = Object.assign({ apikey: ACCT.key, 'Content-Type': 'application/json' }, o.headers || {}); if (ACCT.sess && ACCT.sess.access_token && !o.noAuth) h.Authorization = 'Bearer ' + ACCT.sess.access_token;
  try { const r = await fetch(ACCT.url + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined, signal: ac.signal });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) { const e = new Error(acctWhy(r.status, String((j && (j.msg || j.message || j.error_description || j.error)) || ''), path)); e.status = r.status; throw e; } return j; }
  finally { clearTimeout(tm); } }
function acctKeep(s) { if (!s || !s.access_token) return; ACCT.sess = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: +s.expires_at || (Math.floor(Date.now() / 1000) + (+s.expires_in || 3600)), uid: (s.user && s.user.id) || acctJwtSub(s.access_token) || (ACCT.sess && ACCT.sess.uid) };
  ACCT.uid = ACCT.sess.uid; try { localStorage.setItem(ACCT.skey, JSON.stringify(ACCT.sess)); } catch (e) {} }
async function acctSignIn() { /* the saved guest (refreshed when due), else a NEW anonymous guest */
  const S = ACCT.sess, now = Math.floor(Date.now() / 1000);
  if (S && S.refresh_token) { if (S.expires_at - now > 120 && S.uid) { ACCT.uid = S.uid; return; }
    try { acctKeep(await acctFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: S.refresh_token }, noAuth: true })); return; }
    catch (e) { if (e.status !== 400 && e.status !== 401 && e.status !== 403) throw e; /* a dead refresh token: start a new guest below */ } }
  ACCT.sess = null; acctKeep(await acctFetch('/auth/v1/signup', { method: 'POST', body: { data: {} }, noAuth: true })); if (!ACCT.sess) throw new Error('no session'); }
async function acctPull() { const u = encodeURIComponent(ACCT.uid);
  const [pr, inv, lo] = await Promise.all([acctFetch('/rest/v1/profiles?select=name,scrap,tag&id=eq.' + u), acctFetch('/rest/v1/inventory?select=item_id,mods&user_id=eq.' + u), acctFetch('/rest/v1/loadout?select=slot,item_id,updated_at&user_id=eq.' + u)]);
  ACCT.profile = pr && pr[0] || null; ACCT.owned = new Set((inv || []).map(r => r.item_id)); acctModsSet(inv); /* (1003) each owned copy's MODIFIERS */ try { localStorage.setItem('santa.sb.inv', JSON.stringify([...ACCT.owned])); } catch (e) {} ACCT.server = {}; let newest = 0; /* (981) the inventory cache */
  for (const r of lo || []) { ACCT.server[r.slot] = r.item_id; newest = Math.max(newest, Date.parse(r.updated_at) || 0); }
  let localT = 0; try { localT = +localStorage.getItem('santa.cos.t') || 0; } catch (e) {}
  if (newest > localT && Object.keys(ACCT.server).length) { /* the server's loadout is newer (another device): it wins, slot by slot */
    let any = false; for (const s in ACCT.server) { const it = cosItem(ACCT.server[s]); if (it && it.slot === s && COS.eq[s] !== it.id) { COS.eq[s] = it.id; cosApply(s); any = true; } }
    if (any) { try { localStorage.setItem(COS.key, JSON.stringify(COS.eq)); localStorage.setItem('santa.cos.t', String(newest)); } catch (e) {} } }
  ACCT.pushed = null; await acctGifts(); cosEnforce(); try { await acctEco(); } catch (e) {} }
// (988) DIRECT GIFTS: anything Colin gifted to her tag lands now (cos_claim_gifts, once each), with a toast
async function acctGifts() { try { const G = await acctRpc('cos_claim_gifts', {}); for (const g of G || []) { for (const id of g.items || []) ACCT.owned.add(id);
      try { localStorage.setItem('santa.sb.inv', JSON.stringify([...ACCT.owned])); } catch (e) {}
      const names = (g.items || []).map(id => (cosItem(id) || { name: id }).name).join(', ');
      acctToast((g.note || 'GIFT FROM COLIN') + (names ? ': ' + names : '') + (g.scrap ? ' · +' + g.scrap + ' SCRAP' : '')); } } catch (e) {} }
function acctCanSend(id) { const it = cosItem(id); return !!it && (it.rarity === 'stock' || ACCT.owned.has(id)); }
function acctSaved() { try { return JSON.parse(localStorage.getItem(COS.key) || '{}'); } catch (e) { return {}; } } /* the SAVED loadout (the locker's live preview is not saved, so it is not sent) */
async function acctPush() { const eq = acctSaved(), rows = [];
  for (const s of [...COS.slots, ...COS.accSlots]) { const id = eq[s] || (cosItem(s + '_stock') ? s + '_stock' : s + '_none'); /* never the locker's unsaved preview */ if (id && acctCanSend(id) && ACCT.server[s] !== id) rows.push({ user_id: ACCT.uid, slot: s, item_id: id }); }
  const sig = JSON.stringify(eq); if (!rows.length) { ACCT.pushed = sig; return; }
  await acctFetch('/rest/v1/loadout?on_conflict=user_id,slot', { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  for (const r of rows) ACCT.server[r.slot] = r.item_id; ACCT.pushed = sig; }
async function acctSync(force) { if (!ACCT.on || ACCT.busy) return; ACCT.busy = true;
  try { if (ACCT.st !== 'in' || force) { acctSet('signing in'); await acctSignIn(); await acctPull(); acctSet('in', ''); acctEarn('daily'); /* (981) the first sign-in of the day: a crate (the server caps it) */ }
    else { const now = Math.floor(Date.now() / 1000); if (ACCT.sess && ACCT.sess.expires_at - now < 120) await acctSignIn(); }
    if (!ACCT.providers) acctSettings(); if (!ACCT.user) acctUser(); /* (998) which sign-ins are on + is she saved */
    const sig = JSON.stringify(acctSaved()); if (sig !== ACCT.pushed) await acctPush(); acctSet('in', ''); }
  catch (e) { acctSet('offline', e && (e.name === 'AbortError' ? 'timeout' : e.message)); ACCT.nextTry = Date.now() + ACCT.retry * 1000; }
  finally { ACCT.busy = false; } }
// the local loadout's change time (03e cosEquip / 08b lkEquip write 'santa.cos'): watched here, so neither needs to know about accounts
setInterval(() => { if (!ACCT.on) return; let s = ''; try { s = localStorage.getItem(COS.key) || ''; } catch (e) {} if (ACCT.seen !== undefined && s !== ACCT.seen) { try { localStorage.setItem('santa.cos.t', String(Date.now())); } catch (e) {} } ACCT.seen = s;
  if (document.hidden) return; if (typeof selecting !== 'undefined' && !selecting && (ACCT.play += ACCT.every) >= ACCT.playEvery) { ACCT.play = 0; acctEarn('session'); } /* (981) every 10 minutes actually playing */
  if (ACCT.st === 'offline' && Date.now() < (ACCT.nextTry || 0)) return; acctSync(false); }, ACCT.every * 1000);
setTimeout(() => { if (ACCT.on) acctSync(true); }, 3500); /* after the boot: never in the way of the first frames */
function acctSignOut() { ACCT.sess = null; ACCT.uid = null; ACCT.profile = null; ACCT.owned = new Set(); ACCT.server = {}; ACCT.pushed = null; try { localStorage.removeItem(ACCT.skey); } catch (e) {} acctSet('off'); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
  row.innerHTML = '<span style="flex:1;font-size:10px"></span><button style="padding:3px 9px">SYNC NOW</button>'; const t = row.querySelector('span');
  ACCT.lbl = () => { t.textContent = 'ACCOUNT: ' + (!ACCT.on ? 'OFF (test run)' : ACCT.st === 'in' ? 'GUEST ' + ((ACCT.profile && (ACCT.profile.tag || ACCT.profile.name)) || (ACCT.uid || '').slice(0, 6)) + ' · synced' : ACCT.st.toUpperCase() + (ACCT.lastErr ? ' (' + ACCT.lastErr + ')' : '')); }; ACCT.lbl();
  row.querySelector('button').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ACCT.on = true; acctSync(true); });
  perfRow('ONLINE', row); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'COSMETICS DEV UNLOCK ALL: ' + (COS.dev ? 'ON (testing + BUNNY MIX)' : 'OFF (owned only)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COS.dev = !COS.dev; try { localStorage.setItem('santa.cosdev', COS.dev ? '1' : '0'); } catch (er) {} l(); cosEnforce(); if (typeof lkRefresh === 'function') lkRefresh(); setTimeout(() => location.reload(), 250); }); /* (1516) the hero roster (dev heroes: BUNNY MIX) is built at boot: a flip reloads so it really changes */
  perfRow('COSMETICS', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); let on = false; try { on = localStorage.getItem('santa.showbb') === '1'; } catch (e) {} b.textContent = 'SHOW BUNNY BASIC: ' + (on ? 'ON' : 'OFF'); /* (1516) his: BUNNY BASIC off the roster, switchable back; independent of DEV UNLOCK ALL; a flip reloads (the roster is built at boot) */
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = !on; try { localStorage.setItem('santa.showbb', on ? '1' : '0'); } catch (er) {} b.textContent = 'SHOW BUNNY BASIC: ' + (on ? 'ON' : 'OFF') + ' (reloading)'; setTimeout(() => location.reload(), 250); });
  perfRow('COSMETICS', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'APPLE SIGN-IN BUTTON: ' + (ACCT.appleForce ? 'ALWAYS' : 'AUTO (when Supabase has it on)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ACCT.appleForce = !ACCT.appleForce; try { localStorage.setItem('santa.applebtn', ACCT.appleForce ? '1' : '0'); } catch (er) {} l(); });
  perfRow('ONLINE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.acct = { ACCT, sync: () => acctSync(true), signOut: acctSignOut, earn: acctEarn, rpc: acctRpc, eco: acctEco }; }, 0);
