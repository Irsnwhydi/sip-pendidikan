"""Konversi 8 berkas xlsx Dapodik (rekap per satuan pendidikan) menjadi satu JSON ringkas.
Jalankan: DAPODIK_DIR="path/ke/folder/" python3 scripts/build_dapodik_json.py
"""
import json, re
from load import get

def n(v):
    return int(float(v)) if v not in (None, '') else 0

def nn(v):
    return None if v in (None, '') else int(float(v))

def clean(s):
    return re.sub(r'\s+', ' ', (s or '')).strip()

_, r5 = get(5); _, r6 = get(6); _, r8 = get(8); _, r9 = get(9)
_, r10 = get(10); h11, r11 = get(11); h12, r12 = get(12); _, r13 = get(13)
h8, _ = get(8); h9, _ = get(9); h10, _ = get(10)

GRADES = ['TKA', 'TKB'] + [f'T{i}' for i in range(1, 14)] + ['PAKET A', 'PAKET B', 'PAKET C', 'KB', 'TPA', 'SPS']

def group(row, header, start, count, key):
    """Ambil blok [baik, rusakRingan, rusakSedang, rusakBerat, rusakTotal, jumlah] berdasarkan posisi kolom."""
    vals = [row.get(header[start + i]) for i in range(count)]
    if all(v is None for v in vals):
        return None
    return [n(v) for v in vals]

out = []
for i in range(len(r5)):
    a, b = r5[i], r6[i]
    grades = {}
    for g in GRADES:
        l, p = n(b[g + ' L']), n(b[g + ' P'])
        if l or p:
            grades[g] = [l, p]
    fas = {}
    g = group(r10[i], h10, 4, 6, 'k');  fas['ruangKepsek'] = g
    fas['ruangGuru'] = group(r11[i], h11, 4, 6, 'g')
    fas['ruangTU'] = group(r11[i], h11, 10, 6, 'tu')
    fas['wcGuruL'] = group(r11[i], h11, 16, 6, 'wgl')
    fas['wcGuruP'] = group(r12[i], h12, 4, 6, 'wgp')
    fas['wcSiswaL'] = group(r12[i], h12, 10, 6, 'wsl')
    fas['wcSiswaP'] = group(r12[i], h12, 16, 6, 'wsp')
    fas['labIPA'] = group(r8[i], h8, 5, 6, 'ipa')
    fas['labFisika'] = group(r9[i], h9, 4, 6, 'fis')
    fas['labBiologi'] = group(r9[i], h9, 10, 6, 'bio')
    labBahasa = nn(r8[i]['Jumlah Lab Bahasa'])
    c = r13[i]
    out.append({
        'nama': clean(a['Nama Satuan Pendidikan']), 'bentuk': a['Bentuk Pendidikan'], 'status': a['Status Sekolah'],
        'alamat': clean(a['Alamat']), 'kec': a['Kecamatan'], 'kepsek': clean(a['Nama Kepala Sekolah']),
        'akred': clean(a['Akreditasi']), 'tmtAkred': clean(a['TMT Akreditasi']), 'rombel': n(a['Jumlah Rombel']), 'pdBaru': n(a['Peserta Didik Baru']),
        'lulus': n(a['Peserta Didik Lulus']), 'putus': n(a['Peserta Didik Putus']),
        'mutasi': n(b['L_Mutasi']) + n(b['P_Mutasi']),
        'mengulang': n(b['Peserta Didik Mengulang']), 'grades': grades,
        'guru': n(c['Guru']), 'tendik': n(c['Tendik']),
        'meja': n(c['Meja Siswa']), 'kursi': n(c['Kursi Siswa']), 'papan': n(c['Papan Tulis']), 'komputer': n(c['Komputer']),
        'labBahasa': labBahasa, 'fas': {k: v for k, v in fas.items() if v is not None},
    })

with open('supabase/seed/dapodik.json', 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print(len(out), 'sekolah')
