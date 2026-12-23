"""Siapkan data untuk explainer PETA SATELIT: citra, topeng wilayah, dan aset/tekstur.js.

Yang dibuat (di folder keluaran, biasanya aset/):
  peta-dunia.jpg            citra seluruh dunia (equirectangular, default 8192 x 4096 = +-23 px/derajat)
  peta-detail1.jpg, ...     citra wilayah yang lebih tajam (untuk zoom regional/provinsi)
  topeng-dunia.png, ...     topeng indeks wilayah (negara/provinsi) yang sejajar persis dengan citra
  tekstur.js                semuanya dibungkus base64 + daftar indeks wilayah (window.TEKSTUR, window.WILAYAH)

Kenapa dibungkus .js: WebGL menolak gambar lokal yang dibuka lewat file:// (dianggap lintas-asal),
sedangkan <script src> lokal dan data URI diizinkan. Dengan begini index.html tetap bisa diklik dua kali.

Sumber (keduanya domain publik):
  - Citra: NASA Blue Marble lewat GIBS WMS (lapisan default BlueMarble_ShadedRelief_Bathymetry:
    darat satelit + kedalaman laut berbayang; alternatif BlueMarble_NextGeneration = laut polos).
  - Batas: Natural Earth (negara 1:50 jt untuk dunia, 1:10 jt untuk wilayah detail, provinsi 1:10 jt).

Contoh:
  python peta-siapkan.py aset --negara IDN,JPN,SGP --provinsi IDN --detail "90,-16,146,10@100"
  python peta-siapkan.py aset --negara IDN --provinsi IDN --detail "90,-16,146,10@100" --detail "99.5,-7,107.5,0@240"
  python peta-siapkan.py aset ... --rencana        (hanya tampilkan apa yang akan diunduh + perkiraan ukuran)

  --detail "lon0,lat0,lon1,lat1@px_per_derajat"   maks. 2; tidak boleh melewati garis 180 derajat.
          Patokan: 100 px/derajat ~ 1,1 km/px (negara/pulau), 240 px/derajat ~ 460 m/px (provinsi; batas citra).
          Skala kota tidak cukup tajam untuk citra ini.
  --negara  kode ISO-3 (ADM0_A3 Natural Earth) yang akan bisa disorot, dipisah koma, urutan = indeks.
  --provinsi kode negara yang provinsinya ikut disorot satu per satu (butuh unduhan provinsi +-41 MB).

Butuh Pillow. Unduhan Natural Earth disimpan di --cache supaya tidak diulang.
"""
import argparse, base64, io, json, os, sys, urllib.request
from PIL import Image, ImageDraw

LANGKAH = 4                # nilai piksel = indeks * 4 (maks. indeks 63)
GIBS = ('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0'
        '&LAYERS={lapis}&STYLES=&CRS=EPSG:4326&BBOX={lat0},{lon0},{lat1},{lon1}&WIDTH={w}&HEIGHT={h}&FORMAT=image/jpeg')
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{}.geojson'
UKURAN_NE = {'ne_50m_admin_0_countries': 3.1, 'ne_10m_admin_0_countries': 13.3, 'ne_10m_admin_1_states_provinces': 40.7}


def unduh(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'bang-motion-peta/1.0'})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def ne(nama, cache):
    p = os.path.join(cache, nama + '.geojson')
    if not os.path.exists(p):
        print(f'  unduh {nama} (+-{UKURAN_NE[nama]} MB)...')
        os.makedirs(cache, exist_ok=True)
        open(p, 'wb').write(unduh(NE.format(nama)))
    return json.load(open(p, encoding='utf-8'))


def poligon(geom):
    if geom['type'] == 'Polygon':
        yield geom['coordinates']
    elif geom['type'] == 'MultiPolygon':
        yield from geom['coordinates']


def topeng(fitur, ukuran, kotak):
    w, h = ukuran
    lon0, lat0, lon1, lat1 = kotak
    sx, sy = w / (lon1 - lon0), h / (lat1 - lat0)
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)
    for idx, geom in fitur:
        for cincin in poligon(geom):
            for k, ring in enumerate(cincin):
                pts = [((x - lon0) * sx, (lat1 - y) * sy) for x, y in ring]
                if len(pts) > 2:
                    d.polygon(pts, fill=(idx * LANGKAH) if k == 0 else 0)
    return im


def citra(lapis, kotak, w, h, ke):
    """Simpan JPEG dari GIBS apa adanya (tanpa encode ulang, supaya tekstur.js tidak membengkak)."""
    lon0, lat0, lon1, lat1 = kotak
    data = unduh(GIBS.format(lapis=lapis, lat0=lat0, lon0=lon0, lat1=lat1, lon1=lon1, w=w, h=h))
    try:
        Image.open(io.BytesIO(data)).verify()
    except Exception:
        sys.exit('GIBS tidak mengembalikan gambar: ' + data[:300].decode('utf-8', 'replace'))
    open(ke, 'wb').write(data)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('keluar')
    ap.add_argument('--negara', default='', help='kode ISO-3 dipisah koma, mis. IDN,JPN')
    ap.add_argument('--provinsi', default='', help='kode negara yang provinsinya disorot, mis. IDN')
    ap.add_argument('--detail', action='append', default=[], help='"lon0,lat0,lon1,lat1@px_per_derajat" (maks. 2)')
    ap.add_argument('--dunia', type=int, default=8192, help='lebar citra dunia (default 8192)')
    ap.add_argument('--lapisan', default='BlueMarble_ShadedRelief_Bathymetry')
    ap.add_argument('--cache', default='.peta-cache')
    ap.add_argument('--rencana', action='store_true', help='hanya tampilkan rencana unduhan')
    a = ap.parse_args()

    negara = [k.strip().upper() for k in a.negara.split(',') if k.strip()]
    prov_negara = [k.strip().upper() for k in a.provinsi.split(',') if k.strip()]
    for k in prov_negara:
        if k not in negara:
            negara.append(k)
    detail = []
    for d in a.detail[:2]:
        kotak, ppd = d.split('@')
        lon0, lat0, lon1, lat1 = [float(v) for v in kotak.split(',')]
        if not (-180 <= lon0 < lon1 <= 180 and -90 <= lat0 < lat1 <= 90):
            sys.exit(f'kotak detail tidak sah (lon0<lon1, lat0<lat1, tidak melewati 180): {d}')
        ppd = float(ppd)
        w, h = round((lon1 - lon0) * ppd), round((lat1 - lat0) * ppd)
        if max(w, h) > 8192:
            k = 8192 / max(w, h); w, h = round(w * k), round(h * k)
            print(f'  catatan: detail {kotak} diperkecil ke {w}x{h} (batas 8192 px per sisi)')
        detail.append(((lon0, lat0, lon1, lat1), w, h))

    perlu_ne = ['ne_50m_admin_0_countries'] + (['ne_10m_admin_0_countries'] if detail else []) + \
               (['ne_10m_admin_1_states_provinces'] if prov_negara else [])
    print('Rencana unduhan:')
    print(f'  citra dunia {a.dunia}x{a.dunia // 2} dari NASA GIBS ({a.lapisan}), +-3 MB')
    for k, w, h in detail:
        print(f'  citra detail {k} {w}x{h}, +-{max(.1, w * h / 1.6e7):.1f} MB')
    for n in perlu_ne:
        ada = os.path.exists(os.path.join(a.cache, n + '.geojson'))
        print(f'  Natural Earth {n} (+-{UKURAN_NE[n]} MB){" - sudah ada di cache" if ada else ""}')
    if a.rencana:
        return

    os.makedirs(a.keluar, exist_ok=True)
    n0 = ne('ne_50m_admin_0_countries', a.cache)
    WIL, idx = {}, 1
    for k in negara:
        WIL[k] = {'i': idx, 'jenis': 'negara', 'prov': []}; idx += 1
    fitur_dunia = [(WIL[f['properties']['ADM0_A3']]['i'], f['geometry']) for f in n0['features']
                   if f['properties']['ADM0_A3'] in WIL]
    hilang = [k for k in negara if not any(f['properties']['ADM0_A3'] == k for f in n0['features'])]
    if hilang:
        print('  peringatan: kode negara tidak ditemukan di Natural Earth:', ', '.join(hilang))
    fitur_detail = []
    if detail:
        n10 = ne('ne_10m_admin_0_countries', a.cache)
        fitur_detail += [(WIL[f['properties']['ADM0_A3']]['i'], f['geometry']) for f in n10['features']
                         if f['properties']['ADM0_A3'] in WIL and f['properties']['ADM0_A3'] not in prov_negara]
    if prov_negara:
        n1 = ne('ne_10m_admin_1_states_provinces', a.cache)
        for f in n1['features']:
            kode = f['properties'].get('adm0_a3')
            if kode in prov_negara:
                nama = f['properties']['name']
                if idx > 63:
                    sys.exit('lebih dari 63 wilayah; kurangi --negara/--provinsi')
                WIL[nama] = {'i': idx, 'jenis': 'provinsi', 'negara': kode}
                WIL[kode]['prov'].append(idx)
                fitur_detail.append((idx, f['geometry'])); idx += 1

    print('Mengunduh citra...')
    citra(a.lapisan, (-180, -90, 180, 90), a.dunia, a.dunia // 2, os.path.join(a.keluar, 'peta-dunia.jpg'))
    topeng(fitur_dunia, (a.dunia, a.dunia // 2), (-180, -90, 180, 90)).save(os.path.join(a.keluar, 'topeng-dunia.png'), optimize=True)
    for n, (k, w, h) in enumerate(detail, 1):
        citra(a.lapisan, k, w, h, os.path.join(a.keluar, f'peta-detail{n}.jpg'))
        topeng(fitur_detail, (w, h), k).save(os.path.join(a.keluar, f'topeng-detail{n}.png'), optimize=True)

    def b64(nama):
        p = os.path.join(a.keluar, nama)
        mime = 'image/jpeg' if nama.endswith('.jpg') else 'image/png'
        return f'data:{mime};base64,' + base64.b64encode(open(p, 'rb').read()).decode()
    T = {'dunia': b64('peta-dunia.jpg'), 'mDunia': b64('topeng-dunia.png'),
         'detail': [{'img': b64(f'peta-detail{n}.jpg'), 'mask': b64(f'topeng-detail{n}.png'), 'kotak': list(k)}
                    for n, (k, w, h) in enumerate(detail, 1)]}
    with open(os.path.join(a.keluar, 'tekstur.js'), 'w', encoding='utf-8') as f:
        f.write('/* dibuat oleh scripts/peta-siapkan.py - citra NASA Blue Marble (GIBS) & batas Natural Earth, domain publik */\n')
        f.write('window.TEKSTUR=' + json.dumps(T) + ';\n')
        f.write('window.WILAYAH=' + json.dumps(WIL, ensure_ascii=False) + ';\n')
    ukuran = os.path.getsize(os.path.join(a.keluar, 'tekstur.js')) / 1e6
    print(f'Selesai: {a.keluar}/tekstur.js ({ukuran:.1f} MB), {idx - 1} wilayah terindeks.')
    print('Wilayah:', ', '.join(f'{k}={v["i"]}' for k, v in WIL.items()))
    print('Kredit di layar: "Peta: NASA Blue Marble, Natural Earth"')


if __name__ == '__main__':
    main()
