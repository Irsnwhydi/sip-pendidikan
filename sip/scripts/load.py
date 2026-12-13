import zipfile,re,glob,json
import xml.etree.ElementTree as ET
M='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
def colidx(s):
    n=0
    for ch in s: n=n*26+ord(ch)-64
    return n-1
def read(f):
    z=zipfile.ZipFile(f); ss=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        t=ET.fromstring(z.read('xl/sharedStrings.xml'))
        for si in t.findall(M+'si'): ss.append(''.join(x.text or '' for x in si.iter(M+'t')))
    t=ET.fromstring(z.read('xl/worksheets/sheet1.xml')); rows=[]
    for r in t.iter(M+'row'):
        row=[]
        for c in r.findall(M+'c'):
            i=colidx(re.match(r'[A-Z]+',c.get('r')).group())
            while len(row)<i: row.append(None)
            v=c.find(M+'v')
            if v is None:
                is_=c.find(M+'is'); val=''.join(x.text or '' for x in is_.iter(M+'t')) if is_ is not None else None
            else: val=ss[int(v.text)] if c.get('t')=='s' else v.text
            if val=='null': val=None
            row.append(val)
        rows.append(row)
    h=rows[0]
    return h,[dict(zip(h,r+[None]*(len(h)-len(r)))) for r in rows[1:]]
import os
D=os.environ.get('DAPODIK_DIR','/home/claude/in/Data Pokok Pendidikan/')
def get(n):
    return read(D+f'Rekap Data per Satuan Pendidikan - Data Pokok Pendidikan ({n}).xlsx')
