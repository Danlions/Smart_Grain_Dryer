import {createContext,useContext,useEffect,useRef,useState} from 'react'
import {setLoc} from './format'
// Kamus: kunci -> [Indonesia, English]. Tanda {x} diganti nilai saat dipakai.
const D={
sim:['Simulasi, bukan data pengukuran','Simulation, not measured data'],
st:['Status: {s}','Status: {s}'],'st.dry':['Mengeringkan','Drying'],'st.done':['Selesai','Finished'],'st.over':['Overheating','Overheating'],'st.hoff':['Heater mati','Heater off'],'st.stop':['Dihentikan','Stopped'],
on:['ESP32 online','ESP32 online'],off:['ESP32 offline','ESP32 offline'],
'nav.d':['Dasbor','Dashboard'],'nav.h':['Riwayat','History'],'ld':['Memuat {p}…','Loading {p}…'],'nav.l':['Halaman','Pages'],lang:['Bahasa','Language'],'lang.id':['Bahasa Indonesia','Bahasa Indonesia'],'lang.en':['English','English'],
'a.none':['Tidak ada peringatan.','No alerts.'],'a.off':['Koneksi ESP32 terputus. Prediksi dan rekomendasi tidak valid sampai data masuk lagi.','ESP32 connection lost. Prediction and recommendation are invalid until data arrives again.'],
'a.over':['Overheating: suhu mencapai {T} °C. ESP32 mematikan heater secara lokal.','Overheating: temperature reached {T} °C. The ESP32 cut the heater locally.'],
'a.bad':['Sensor SHT31 #3 tidak valid. Periksa kabelnya. Rata-rata memakai sensor #1 dan #2.','SHT31 sensor #3 is invalid. Check its cable. Averages use sensors #1 and #2.'],
'a.done':['Pengeringan selesai. Berat target tercapai, gabah siap dikeluarkan.','Drying finished. Target weight reached, the grain is ready to unload.'],
'a.stop':['Sesi dihentikan sebelum selesai. Datanya tidak dipakai untuk training.','Session stopped early. Its data is excluded from training.'],
'h.calc':['Menghitung ulang…','Recalculating…'],'h.rem':['Prediksi sisa waktu (ML)','Predicted time left (ML)'],inv:['Tidak valid','Invalid'],wait:['menunggu heater','waiting for heater'],mo:['Kadar air','Moisture'],tg:['target 14%','target 14%'],
wt:['Berat gabah','Grain weight'],w0:['berat awal {w} g','start weight {w} g'],pg:['Progress pengeringan','Drying progress'],mc:['Estimasi kadar air (%)','Estimated moisture (%)'],'mc.mv':['Estimasi kadar air (mV)','Estimated moisture (mV)'],
mca:['Grafik estimasi kadar air dengan proyeksi dan target 14 persen','Estimated moisture chart with projection and 14 percent target'],
'k.m':['Terukur','Measured'],'k.p':['Proyeksi ML','ML projection'],'k.t':['Target 14%','14% target'],'u.h':['j','h'],'u.m':['mnt','min'],'u.hr':['jam','hr'],
'c.mode':['Mode','Mode'],'c.auto':['Otomatis','Automatic'],'c.man':['Manual','Manual'],'c.ha':['Aktuator (perangkat penggerak) diatur otomatis mengikuti rekomendasi ML.','Actuators (the moving parts) follow the ML recommendation automatically.'],
'c.hm':['Anda mengatur aktuator sendiri. Batas 60 °C tetap dijaga ESP32.','You control the actuators. The 60 °C limit is still enforced by the ESP32.'],'c.act':['Aktuator','Actuators'],
'act.h':['Heater','Heater'],'act.f':['Kipas','Fan'],'act.d':['Motor drum','Drum motor'],'on1':['Hidup','On'],'off1':['Mati','Off'],
'c.rec':['Rekomendasi suhu (ML)','Temperature recommendation (ML)'],'c.note':['Saran suhu heater berikutnya. Batas aman 60 °C dijaga lokal di ESP32, bukan oleh ML.','Suggested next heater temperature. The 60 °C safety limit is enforced locally on the ESP32, not by ML.'],
'g.t':['Suhu (°C)','Temperature (°C)'],'g.lim':['batas 60 °C','60 °C limit'],'g.1':['Sensor #1','Sensor #1'],'g.2':['Sensor #2','Sensor #2'],'g.3':['Sensor #3','Sensor #3'],'g.ta':['Grafik suhu tiga sensor','Three-sensor temperature chart'],
'g.r':['Kelembapan udara (%)','Air humidity (%)'],'g.rn':['Rata-rata tiga sensor','Average of three sensors'],'g.ra':['Grafik kelembapan','Humidity chart'],
'g.w':['Berat (g)','Weight (g)'],'g.wn':['Turun seiring air menguap','Drops as water evaporates'],'g.wa':['Grafik berat','Weight chart'],
's.t':['Sensor SHT31','SHT31 sensors'],'s.d':['SHT31 adalah sensor suhu dan kelembapan digital di dalam drum.','SHT31 is the digital temperature and humidity sensor inside the drum.'],
's.s':['Sensor','Sensor'],'s.te':['Suhu','Temp'],'s.h':['Kelembapan','Humidity'],'e.t':['Log kejadian','Event log'],
'l.sess':['Sesi {id} dimulai (batch {b}, kadar air awal {m}%)','Session {id} started (batch {b}, initial moisture {m}%)'],'l.am':['Mode otomatis','Automatic mode'],'l.mm':['Mode manual','Manual mode'],
'l.on':['{a} dihidupkan','{a} turned on'],'l.off':['{a} dimatikan','{a} turned off'],'l.co':['Koneksi ESP32 terputus','ESP32 connection lost'],'l.cn':['Koneksi ESP32 pulih','ESP32 connection restored'],
'l.sb':['Sensor SHT31 #3 tidak valid','SHT31 sensor #3 invalid'],'l.sg':['Sensor SHT31 #3 pulih','SHT31 sensor #3 restored'],'l.sb1':['Sensor SHT31 #1 tidak valid','SHT31 sensor #1 invalid'],'l.sg1':['Sensor SHT31 #1 pulih','SHT31 sensor #1 restored'],'l.sb2':['Sensor SHT31 #2 tidak valid','SHT31 sensor #2 invalid'],'l.sg2':['Sensor SHT31 #2 pulih','SHT31 sensor #2 restored'],'l.ot':['Suhu dipaksa naik untuk uji overheating','Temperature forced up to test overheating'],
'l.cut':['Suhu {T} °C, ESP32 mematikan heater','Temperature {T} °C, ESP32 cut the heater'],'l.safe':['Suhu aman, heater dinyalakan lagi','Temperature safe, heater back on'],
'l.tg':['Berat target tercapai, pengeringan selesai','Target weight reached, drying finished'],'l.stop':['Sesi {id} dihentikan manual, tidak dipakai untuk training','Session {id} stopped manually, excluded from training'],
'x.s':['Uji skenario (simulasi)','Scenario tests (simulation)'],'x.c':['Putuskan koneksi ESP32','Disconnect ESP32'],'x.b1':['Rusakkan sensor #1','Break sensor #1'],'x.b2':['Rusakkan sensor #2','Break sensor #2'],'x.b':['Rusakkan sensor #3','Break sensor #3'],'x.o':['Paksa overheating','Force overheating'],'x.r':['Reset simulasi','Reset simulation'],
'x.n':['Untuk melihat notifikasi: koneksi terputus, sensor tidak valid, overheating, dan pengeringan selesai.','To see notifications: lost connection, invalid sensor, overheating, and drying finished.'],
'ss.t':['Sesi {id}','Session {id}'],'ss.b':['Batch {b}','Batch {b}'],'ss.run':['Berjalan','Running'],'ss.done':['Selesai','Finished'],'ss.stop':['Dihentikan','Stopped'],
'ss.m0':['Kadar air awal','Initial moisture'],'ss.w0':['Berat awal','Start weight'],'ss.wt':['Berat target','Target weight'],'ss.new':['Mulai sesi baru','Start new session'],'ss.end':['Hentikan sesi','Stop session'],'ss.clr':['Clear sesi','Clear session'],'ss.clrh':['Hapus data live session atau sesi di Firebase','Clear live session or session data in Firebase'],
'cd.t':['Pilih data yang ingin dihapus','Choose data to clear'],'cd.m':['Hapus data monitoring live (readings/LIVE) atau hapus riwayat sesi sebenarnya di Firebase. Tindakan ini tidak bisa dibatalkan.','Clear live monitoring data (readings/LIVE) or clear actual session records in Firebase. This cannot be undone.'],'cd.lv':['Clear live session','Clear live session'],'cd.al':['Clear sesi sebenarnya','Clear actual sessions'],
'sd.t':['Hentikan sesi {id}?','Stop session {id}?'],'sd.m':['Pengeringan dihentikan dan semua aktuator dimatikan. Data sesi tetap tersimpan, tetapi tidak dipakai untuk training karena sesinya belum selesai.','Drying stops and all actuators are switched off. The session data is kept, but it is not used for training because the session did not finish.'],'sd.k1':['Kadar air','Moisture'],'sd.k2':['Target','Target'],'sd.k3':['Berjalan','Running'],
'ss.yes':['Ya, hentikan','Yes, stop'],'ss.no':['Batal','Cancel'],'ss.hint':['Selesaikan atau hentikan sesi yang berjalan dulu sebelum memulai sesi baru.','Finish or stop the running session before starting a new one.'],
'd.t':['Mulai sesi baru','Start a new session'],'d.b':['Batch gabah','Grain batch'],'d.m':['Kadar air awal (%)','Initial moisture (%)'],'d.mh':['Ukur dengan moisture meter (alat ukur referensi). Isi 10 sampai 30.','Measure with a moisture meter (reference instrument). Enter 10 to 30.'],
'd.w':['Berat awal (g)','Start weight (g)'],'d.wh':['Dibaca otomatis dari load cell.','Read automatically from the load cell.'],'d.tw':['Berat target: {w} g','Target weight: {w} g'],'d.go':['Mulai sesi','Start session'],
'r.t':['Daftar sesi','Sessions'],'r.n':['{n} sesi','{n} sessions'],'r.n1':['{n} sesi','{n} session'],'r.id':['Sesi','Session'],'r.du':['Durasi','Duration'],'ex.all':['Unduh semua CSV','Download all CSV'],'ex.all.t':['Gabungan semua sesi, termasuk sesi yang masih berjalan sampai saat ini','All sessions combined, including the running one up to now'],'ex.raw':['Unduh raw data live session','Download raw live session data'],'ex.raw.t':['Ekspor data mentah live session (readings/LIVE) ke CSV','Export raw live session data (readings/LIVE) to CSV'],'r.ba':['Batch','Batch'],'r.st':['Status','Status'],'r.tr':['Training','Training'],'r.ex':['Ekspor','Export'],
'tr.y':['Ya','Yes'],'tr.n':['Tidak','No'],'ex':['Unduh CSV','Download CSV'],'r.db':['Data yang ditulis ke database','Data written to the database'],'r.dn':['ESP32 membaca penanda sesi aktif. Tanpa sesi aktif, data tidak dicatat.','The ESP32 reads the active-session marker. With no active session, nothing is recorded.'],
live:['Data langsung dari Firebase','Live data from Firebase'],lo:['Keluar','Sign out'],er:['Gagal mengambil data dari Firebase','Could not fetch data from Firebase'],
off0:['ESP32 belum mengirim data','The ESP32 has not sent data yet'],'a.bad':['Sensor SHT31 #3 tidak valid. Periksa kabelnya. Rata-rata memakai sensor #1 dan #2.','SHT31 sensor #3 is invalid. Check its cable. Averages use sensors #1 and #2.'],'a.bad1':['Sensor SHT31 #1 tidak valid. Periksa kabelnya.','SHT31 sensor #1 is invalid. Check its cable.'],'a.bad2':['Sensor SHT31 #2 tidak valid. Periksa kabelnya.','SHT31 sensor #2 is invalid. Check its cable.'],
'l.msg':['{m}','{m}'],'ss.none':['Belum ada sesi','No session yet'],'ss.nb':['Belum ada sesi','No session yet'],'d.wm':['Load cell belum mengirim berat. Isi manual.','The load cell has not sent a weight yet. Enter it manually.'],
'lg.t':['Masuk ke dashboard','Sign in to the dashboard'],'lg.d':['Gunakan akun dashboard dari Firebase Authentication.','Use the dashboard account from Firebase Authentication.'],
'lg.e':['Email','Email'],'lg.p':['Kata sandi','Password'],'lg.go':['Masuk','Sign in'],'lg.bad':['Email atau kata sandi salah.','Wrong email or password.'],
'lg.net':['Tidak bisa terhubung ke Firebase. Periksa koneksi internet.','Cannot reach Firebase. Check your internet connection.'],
'lg.sim':['Masuk sebagai Guest','Continue as guest'],'lg.sn':['Guest melihat simulasi dengan data buatan, bukan hasil pengukuran.','Guests see a simulation with made-up data, not measurements.'],
bk:['Kembali ke login','Back to login'],'ld.lg':['Menyiapkan halaman login…','Preparing the sign-in page…'],'ld.in':['Masuk ke dashboard…','Signing in…'],'ld.out':['Keluar…','Signing out…'],
'ld.sim':['Menyiapkan simulasi…','Preparing the simulation…'],'ld.live':['Memuat data langsung…','Loading live data…'],
'd.ma':['Dibaca otomatis dari sensor kadar air. Bisa diubah bila perlu.','Read automatically from the moisture sensor. You can change it if needed.'],
'd.mn':['Sensor kadar air belum mengirim data. Isi manual dari moisture meter.','The moisture sensor has not sent data yet. Enter it manually from the moisture meter.'],
up:['Kembali ke atas','Back to top'],
'a.net':['Dashboard tidak bisa mengambil data dari Firebase. Periksa koneksi internet. Angka yang tampil mungkin sudah lama.','The dashboard cannot fetch data from Firebase. Check your internet connection. The values shown may be outdated.'],
'a.den':['Akun ini tidak punya izin membaca database. Periksa aturan Firebase atau masuk dengan akun lain.','This account is not allowed to read the database. Check the Firebase rules or sign in with another account.'],
clr:['Clear','Clear']}
const C=createContext(null)
export const useT=()=>useContext(C).t
export const useLang=()=>useContext(C)
export function LangProvider({children}){
  const [lang,setL]=useState(()=>{try{return localStorage.getItem('lang')||'id'}catch{return 'id'}})
  const [pick,setPick]=useState(lang),tm=useRef([])   // pick = pilihan di tombol (langsung berubah), lang = bahasa yang sedang dipakai teks
  // Ganti bahasa dengan transisi: teks memudar keluar (.lsw), bahasa ditukar saat sudah tak terlihat, lalu memudar masuk.
  // .lsx menyalakan transisi CSS hanya selama proses ini supaya animasi Motion di tempat lain tidak terganggu.
  const setLang=k=>{setPick(k);if(k===lang)return
    tm.current.forEach(clearTimeout);const el=document.documentElement
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){setL(k);return}
    el.classList.add('lsx','lsw')
    tm.current=[setTimeout(()=>{setL(k);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.remove('lsw')))},180),setTimeout(()=>el.classList.remove('lsx'),700)]}
  setLoc(lang==='en'?'en-US':'id-ID')   // atur format angka sebelum anak-anaknya dirender
  useEffect(()=>{document.documentElement.lang=lang;try{localStorage.setItem('lang',lang)}catch{}},[lang])
  const t=(k,p={})=>{let s=(D[k]||[k,k])[lang==='en'?1:0]
    for(const x in p){const v=p[x];s=s.replace('{'+x+'}',x==='a'?t(v):typeof v==='number'?v.toLocaleString(lang==='en'?'en-US':'id-ID',{maximumFractionDigits:1}):v)}return s}
  return <C.Provider value={{lang,pick,setLang,t}}>{children}</C.Provider>
}
