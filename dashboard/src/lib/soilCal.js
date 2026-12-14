// Kebalikan kalibrasi sensor kadar air di firmware (FirmwareV2.ino: hitungKA dan kompensasiSuhuMV).
// Firmware: mV terukur -> koreksi suhu -> kadar air (%). Di sini sebaliknya: kadar air (%) + suhu -> mV yang akan terbaca,
// supaya garis target 14% dan proyeksi ML bisa digambar pada grafik bersatuan mV.
// Konstanta harus sama dengan firmware; ubah keduanya bersamaan bila kalibrasi diganti.
export const CAL={mv30:1924,ka30:30,mv24:2050,ka24:24,mv14:2197,ka14:14,tRef:27,kompPerC:3.52}

export function mvOfKa(ka,suhu){
  const c=CAL,T=Number.isFinite(suhu)&&suhu>0?suhu:c.tRef
  const mvKoreksi=ka>=c.ka24
    ?c.mv30+(ka-c.ka30)*(c.mv24-c.mv30)/(c.ka24-c.ka30)
    :c.mv24+(ka-c.ka24)*(c.mv14-c.mv24)/(c.ka14-c.ka24)
  return mvKoreksi+c.kompPerC*(T-c.tRef)
}
