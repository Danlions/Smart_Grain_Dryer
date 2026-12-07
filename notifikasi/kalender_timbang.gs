// Pengingat timbang otomatis: tiap 5 menit membaca sessions/<active_session>/next_weigh_at dari Firebase
// dan menjaga satu acara di kalender bersama tim tepat di jam itu. Cara pasang: notifikasi/README.md.
// Script Properties yang wajib diisi: FB_API_KEY, FB_DB_URL, FB_EMAIL, FB_PASSWORD, CALENDAR_ID, DASHBOARD_URL.

const P = PropertiesService.getScriptProperties();
const conf = k => { const v = P.getProperty(k); if (!v) throw new Error('Script Property ' + k + ' belum diisi'); return v; };

function idToken_() {
  const c = CacheService.getScriptCache(), hit = c.get('tok');
  if (hit) return hit;
  const r = UrlFetchApp.fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + conf('FB_API_KEY'), {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ email: conf('FB_EMAIL'), password: conf('FB_PASSWORD'), returnSecureToken: true }),
  });
  const tok = JSON.parse(r.getContentText()).idToken;
  c.put('tok', tok, 3000);   // token Firebase berlaku 1 jam
  return tok;
}

function get_(path) {
  const url = conf('FB_DB_URL').replace(/\/$/, '') + '/' + path + '.json?auth=' + idToken_();
  return JSON.parse(UrlFetchApp.fetch(url).getContentText());
}

// Dipanggil pemicu waktu tiap 5 menit.
function syncPengingat() {
  const cal = CalendarApp.getCalendarById(conf('CALENDAR_ID'));
  const sid = get_('active_session');
  const s = sid ? get_('sessions/' + sid) : null;
  let at = s && s.status === 'run' ? s.next_weigh_at : null;
  // Sesi yang dimulai sebelum dashboard menulis next_weigh_at dan belum pernah ditimbang: 2 jam setelah mulai.
  if (s && s.status === 'run' && at === undefined && !s.weighings && s.start_time) at = s.start_time + 7200;

  const prev = JSON.parse(P.getProperty('EVENT') || 'null');
  if (prev && prev.sid === sid && prev.at === at) return;
  if (prev) { try { cal.getEventById(prev.id).deleteEvent(); } catch (e) {} }   // acara lama sudah dihapus manual: abaikan
  P.deleteProperty('EVENT');
  if (!at || at * 1000 < Date.now() - 15 * 60 * 1000) return;

  const start = new Date(at * 1000), end = new Date(at * 1000 + 15 * 60 * 1000);
  const ev = cal.createEvent('Timbang gabah ' + sid + ' (' + (s.batch_id || '-') + ')', start, end, {
    description: 'Hentikan drum, timbang semua gabah, lalu isi di Log timbang: ' + conf('DASHBOARD_URL'),
  });
  ev.removeAllReminders();
  ev.addPopupReminder(10);
  ev.addPopupReminder(0);
  P.setProperty('EVENT', JSON.stringify({ sid: sid, at: at, id: ev.getId() }));
}

// Jalankan sekali dari editor untuk memasang pemicu tiap 5 menit.
function pasangPemicu() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncPengingat').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncPengingat').timeBased().everyMinutes(5).create();
  syncPengingat();
}
