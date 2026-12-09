import {createContext,useContext,useEffect,useRef,useState} from 'react'
import {setLoc} from './format'
// Kamus: kunci -> [Indonesia, English]. Tanda {x} diganti nilai saat dipakai.
const D={
sim:['Simulasi, bukan data pengukuran','Simulation, not measured data'],
st:['Status: {s}','Status: {s}'],'st.dry':['Mengeringkan','Drying'],'st.done':['Selesai','Finished'],'st.over':['Overheating','Overheating'],'st.hoff':['Heater mati','Heater off'],'st.stop':['Dihentikan','Stopped'],
on:['ESP32 online','ESP32 online'],off:['ESP32 offline','ESP32 offline'],
'nav.d':['Dasbor','Dashboard'],'nav.m':['Mesin 3D','3D Machine'],'nav.h':['Riwayat','History'],'nav.w':['Training','Training'],'ld':['Memuat {p}…','Loading {p}…'],'nav.l':['Halaman','Pages'],lang:['Bahasa','Language'],'lang.id':['Bahasa Indonesia','Bahasa Indonesia'],'lang.en':['English','English'],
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
'g.t':['Suhu (°C)','Temperature (°C)'],'g.lim':['batas 60 °C','60 °C limit'],'g.1':['Sensor 1','Sensor 1'],'g.2':['Sensor 2','Sensor 2'],'g.3':['Sensor 3','Sensor 3'],'g.ta':['Grafik suhu tiga sensor','Three-sensor temperature chart'],
'g.r':['Kelembapan udara (%)','Air humidity (%)'],'g.rn':['Average','Average'],'g.ra':['Grafik kelembapan','Humidity chart'],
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
'cd.t':['Pilih data yang ingin dihapus','Choose data to clear'],'cd.m':['Hapus data monitoring live (readings/LIVE) atau hapus riwayat sesi sebenarnya di Firebase. Tindakan ini tidak bisa dibatalkan.','Clear live monitoring data (readings/LIVE) or clear actual session records in Firebase. This cannot be undone.'],'cd.lv':['Clear Live','Clear Live'],'cd.al':['Clear actual','Clear actual'],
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
clr:['Clear','Clear'],
'd.k':['Gabah kering asal (g)','Dry grain used (g)'],'d.kh':['Berat gabah kering sebelum dibasahi. Bila diisi, kadar air awal dihitung otomatis dengan M0 12%. Kosongkan bila memakai moisture meter.','Weight of the dry grain before rewetting. When filled, initial moisture is computed with M0 12%. Leave empty when using a moisture meter.'],
'd.mx':['Hasil hitung di luar 10 sampai 30%. Cek gabah kering asal dan berat awal.','The computed value is outside 10 to 30%. Check the dry grain and start weight.'],'d.mc':['Dihitung dari gabah kering asal dan berat awal.','Computed from the dry grain and start weight.'],
'sd.tf':['Selesaikan sesi {id}?','Finish session {id}?'],'ss.fin':['Selesaikan sesi','Finish session'],'sd.md':['Berat timbang terakhir sudah di batas berhenti. Sesi ditandai selesai, aktuator dimatikan, dan datanya dipakai untuk training.','The last weighing is at the stop weight. The session is marked finished, actuators switch off, and its data is used for training.'],
'wg.t':['Log timbang','Weighing log'],'wg.d':['Tekan Timbang sekarang saat drum dihentikan, isi berat, lalu tekan Kini di jam lanjut setelah gabah masuk lagi. Waktu jeda tidak dihitung sebagai waktu pengeringan.','Press Weigh now when the drum stops, enter the weight, then press Now under resume once the grain is back in. Pauses do not count as drying time.'],
'wg.who':['Nama penjaga','Your name'],'wg.none':['Belum ada timbang.','No weighings yet.'],'wg.add':['Timbang sekarang','Weigh now'],
'wg.n':['Timbang {n}','Weighing {n}'],'wg.by':['oleh {b}','by {b}'],'wg.del':['Hapus','Delete'],'wg.del?':['Hapus timbang {n}?','Delete weighing {n}?'],
'wg.st':['Jam berhenti','Stopped at'],'wg.w':['Berat (g)','Weight (g)'],'wg.go':['Jam lanjut','Resumed at'],'wg.kini':['Kini','Now'],
'wg.rate':['Laju','Rate'],'wg.left':['Sisa','Left'],'wg.fin':['selesai','done'],'wg.pause':['Jeda','Pause'],'wg.eff':['Lama kering efektif','Effective drying time'],'wg.ws':['Hentikan di','Stop at'],
'wg.note':['Catatan kejadian','Event notes'],'wg.np':['Contoh: motor panas, dimatikan 10 menit','Example: motor hot, off for 10 minutes'],'wg.na':['Tambah','Add'],
'wg.nt':['Timbang berikutnya','Next weighing'],'wg.f':['Timbang pertama','First weighing'],'wg.dt':['Target tercapai','Target reached'],
'wg.in':['± {d} lagi','in about {d}'],'wg.now':['Sekarang','Now'],'wg.late':['Lewat {d}, timbang sekarang','{d} late, weigh now'],
'wg.cal':['Tambah ke Google Calendar','Add to Google Calendar'],'wg.ct':['Timbang gabah {id} ({b})','Weigh grain {id} ({b})'],
'wg.rule':['Cadangan {n} g menutup selisih baca timbangan, supaya kadar air saat berhenti pasti tidak di atas 14%. Timbang maks. tiap 2 jam, tiap ≤30 menit saat dekat target.','The {n} g margin covers scale error, so moisture at the stop is never above 14%. Weigh at most every 2 hours, every 30 minutes or less near the target.'],'wg.open':['Lengkapi Timbang {n} dulu: isi berat dan tekan Kini setelah alat jalan lagi.','Finish Weighing {n} first: enter the weight and press Now once the dryer runs again.'],'wg.e':['Belum ada sesi berjalan. Mulai sesi baru di atas untuk mencatat timbang.','No running session. Start a new session above to log weighings.'],'wg.ed':['Sesi {id} sudah berakhir. Log timbangnya tersimpan di Riwayat.','Session {id} has ended. Its weighing log is in History.'],
'wm.first':['Dua jam setelah mulai. Hentikan drum, timbang semua gabah, catat di log.','Two hours after the start. Stop the drum, weigh all the grain, log it.'],
'wm.far':['Perkiraan selesai sekitar {e}. Timbang dulu di jam ini (maks. 2 jam) supaya perkiraan diperbarui.','Expected to finish around {e}. Weigh at this time (2 hours max) to update the estimate.'],
'wm.eta':['Perkiraan berat mencapai {ws} g di jam ini.','The weight should reach {ws} g at this time.'],
'wm.near':['Sudah dekat target. Timbang tiap 30 menit atau kurang.','Close to the target. Weigh every 30 minutes or less.'],
'wm.flat':['Berat belum turun sejak timbang sebelumnya. Cek heater, kipas, dan motor.','The weight has not dropped since the last weighing. Check the heater, fan and motor.'],
'wb.w':['Isi berat','Enter weight'],'wm.w':['Masukkan berat timbang terakhir di log.','Enter the latest weight in the log.'],
'wb.go':['Tekan Kini','Press Now'],'wm.go':['Setelah gabah masuk drum dan alat menyala lagi, tekan Kini di jam lanjut.','Once the grain is back in the drum and running, press Now under resume.'],
'wb.done':['Hentikan alat','Stop the dryer'],'wm.done':['Berat {w} g ≤ {ws} g, kadar air {m}%. Tekan Selesaikan sesi, lalu catat soil_mv setelah gabah dingin.','Weight {w} g ≤ {ws} g, moisture {m}%. Press Finish session, then note soil_mv once the grain cools.'],
'wb.low':['Periksa data','Check the data'],'wm.low':['Berat awal sudah di bawah batas berhenti {ws} g. Cek kadar air awal.','The start weight is already below the stop weight {ws} g. Check the initial moisture.'],
'wb.bad':['Data belum lengkap','Data incomplete'],'wm.bad':['Sesi ini belum punya berat awal atau kadar air awal.','This session has no start weight or initial moisture.'],
'wg.wt':['target 14% {w} g − {n} g cadangan','14% target {w} g − {n} g margin'],'bg.d':['Isi berat kantong yang mau dibuat dan pilih target kadar air. Hasilnya berat gabah kering dan air yang dicampur.','Enter the bag weight you want and pick a moisture target. You get the dry grain and water to mix.'],
'fm.t':['Rumus dan dasar angka','Formulas and fixed values'],
'fm.a':['Kadar air basis basah. W = berat gabah (g), M = kadar air (desimal). Bila kadar air awal diisi manual, berat kering = W_awal × (1 − M_awal).','Wet-basis moisture. W = grain weight (g), M = moisture (decimal). When initial moisture is entered by hand, dry mass = W_start × (1 − M_start).'],
'fm.ac':['berat kering = W_kering_asal × (1 − 0,12)\nM_awal = 1 − berat kering / W_awal\nW_target = berat kering / (1 − 0,14)\nW_berhenti = W_target − 3','dry mass = W_dry_source × (1 − 0.12)\nM_start = 1 − dry mass / W_start\nW_target = dry mass / (1 − 0.14)\nW_stop = W_target − 3'],
'fm.b':['Tiap timbang. Jam efektif = jam berhenti − jam lanjut sebelumnya, jadi jeda tidak dihitung.','Each weighing. Effective hours = stop time − previous resume time, so pauses are excluded.'],
'fm.bc':['M = 1 − berat kering / W\nlaju = (W_sebelumnya − W) / jam efektif\nsisa = (W − W_berhenti) / laju','M = 1 − dry mass / W\nrate = (W_previous − W) / effective hours\nleft = (W − W_stop) / rate'],
'fm.c':['Takaran kantong.','Bag recipe.'],
'fm.cc':['W_kering = W_kantong × (1 − M_target) / (1 − 0,12)\nair = W_kantong − W_kering','W_dry = W_bag × (1 − M_target) / (1 − 0.12)\nwater = W_bag − W_dry'],
'fm.d':['Jadwal timbang: pertama 2 jam setelah mulai supaya penurunan berat jauh di atas ketelitian timbangan. Berikutnya dari laju terakhir: sisa > 2 jam ditimbang tiap 2 jam, sisa 1–2 jam di jam perkiraan, sisa ≤ 1 jam tiap ≤ 30 menit. Minimal 15 menit antar timbang. Berhenti 3 g di bawah target supaya kadar air akhir tidak di atas 14% karena ketelitian timbangan.','Schedule: first weighing 2 hours after the start so the weight drop is well above the scale resolution. After that from the latest rate: more than 2 hours left, weigh every 2 hours; 1–2 hours left, weigh at the predicted time; 1 hour or less, every 30 minutes or less. At least 15 minutes apart. Stop 3 g below the target so the final moisture is not above 14% because of scale resolution.'],
'fm.e':['M0 = 12%: persamaan EMC Sadaka (2022), BioResources 17(3):4001–4017, dengan suhu dan RH ruangan terukur SHT31 (±29,8 °C, RH ±73%) memberi 11,8–12,2%. Ketidakpastian ±1% menggeser berat target ±12 g per kg gabah kering.','M0 = 12%: the Sadaka (2022) EMC equation, BioResources 17(3):4001–4017, with room temperature and RH measured by the SHT31 (about 29.8 °C, RH about 73%) gives 11.8–12.2%. An uncertainty of ±1% shifts the target weight by ±12 g per kg of dry grain.'],
'bg.t':['Siapkan kantong berikutnya','Prepare the next bag'],'bg.w':['Berat kantong jadi (g)','Finished bag weight (g)'],'bg.m':['Target kadar air kantong','Bag moisture target'],'bg.dry':['Gabah kering','Dry grain'],'bg.water':['Air','Water'],
'bg.s1':['Masukkan gabah kering ke wadah tertutup yang muat 2× volumenya.','Put the dry grain in a lidded container twice its volume.'],
'bg.s2':['Semprot air sambil terus diaduk ±10 menit sampai habis. Jangan dituang sekaligus.','Spray the water while stirring for about 10 minutes. Do not pour it all at once.'],
'bg.s3':['Pastikan tidak ada air menggenang di dasar. Bila ada, aduk lagi.','Make sure no water pools at the bottom. If it does, stir again.'],
'bg.s4':['Tutup rapat, masuk kulkas minimal 24 jam. Kocok minimal 2× sehari.','Seal it and refrigerate for at least 24 hours. Shake at least twice a day.'],
'bg.s5':['Sebelum dipakai: keluarkan 2–3 jam tetap tertutup, cek soil raw di 3 titik, lalu timbang.','Before use: take it out for 2–3 hours sealed, check soil raw at 3 spots, then weigh.'],
'ex.wg':['Unduh log timbang','Download weighing log'],'ex.wg.t':['Semua timbang manual tiap sesi, waktu dalam epoch detik seperti readings','All manual weighings per session, times in epoch seconds like readings'],
'm3.t':['Model 3D Mesin','3D Machine Model'],'m3.rst':['Reset sudut','Reset view'],'m3.hint':['Geser untuk memutar, gulir untuk zoom. Heater & blower keong berada di sisi kanan (seberang motor drum).','Drag to rotate, scroll to zoom. The heater & snail blower are on the right side (opposite the drum motor).'],'m3.ld':['Memuat model 3D…','Loading 3D model…'],'m3.err':['Gagal memuat model 3D.','Failed to load 3D model.'],
'del.s':['Hapus sesi','Delete session'],'del.t':['Hapus sesi {id}?','Delete session {id}?'],'del.m':['Data sesi {id} beserta pembacaan dan lognya akan dihapus dari dashboard dan Firebase. Tindakan ini tidak bisa dibatalkan.','Session {id} along with its readings and logs will be deleted from the dashboard and Firebase. This cannot be undone.'],'del.y':['Ya, hapus','Yes, delete']}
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
