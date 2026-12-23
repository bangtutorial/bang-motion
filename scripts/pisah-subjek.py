# -*- coding: utf-8 -*-
"""
PISAH SUBJEK — potong orangnya dari rekaman jadi video ber-alpha (WebM VP9), supaya objek
bisa diletakkan DI BELAKANG orang: video utama -> objek -> potongan orang -> caption.

Memakai Robust Video Matting (RVM) lewat torch hub. RVM berlisensi GPL-3.0 dan TIDAK dibundel
di skill ini; skrip hanya memanggil model yang dipasang user sendiri:
  pip install torch torchvision        (sudah ada bila Whisper terpasang)
  model diunduh otomatis sekali oleh torch hub (~15 MB untuk mobilenetv3)

Jalankan HANYA di rentang yang memakai objek-di-belakang (CPU lambat, rentang pendek cepat):
  python pisah-subjek.py sumber.mp4 subjek-1.webm --mulai 3.00 --durasi 2.20
  python pisah-subjek.py sumber.mp4 subjek-1.webm --mulai 3.00 --durasi 2.20 --pratinjau cek.png

  --mulai      detik awal di berkas sumber (dibulatkan ke frame)
  --durasi     panjang rentang, detik
  --pemanasan  detik tambahan SEBELUM --mulai yang ikut diproses lalu dibuang (default 0.6).
               RVM berulang (recurrent): frame-frame awal belum stabil, tepinya bisa berkedip.
  --model      mobilenetv3 (cepat, default) | resnet50 (tepi lebih rapi, lebih lambat)
  --rasio      downsample_ratio RVM; default otomatis dari ukuran frame
  --pratinjau  simpan satu frame tengah: potongan di atas latar magenta untuk memeriksa tepi

Keluaran: WebM VP9 yuva420p, ukuran & fps sama dengan sumber, mulai tepat di --mulai.
Di timeline dipasang dengan clip(el,{at:mulai}) — lihat edit-talking-head.md.
Butuh: ffmpeg/ffprobe di PATH, torch, torchvision, numpy, Pillow (untuk --pratinjau).
"""
import sys, subprocess, argparse, time, json
sys.stdout.reconfigure(encoding='utf-8')
import numpy as np
import torch

ap = argparse.ArgumentParser()
ap.add_argument('masuk'); ap.add_argument('keluar')
ap.add_argument('--mulai', type=float, required=True); ap.add_argument('--durasi', type=float, required=True)
ap.add_argument('--pemanasan', type=float, default=0.6)
ap.add_argument('--model', default='mobilenetv3', choices=['mobilenetv3', 'resnet50'])
ap.add_argument('--rasio', type=float, default=None)
ap.add_argument('--pratinjau', default=None)
a = ap.parse_args()

info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
       'stream=width,height,r_frame_rate', '-of', 'json', a.masuk]))['streams'][0]
W, H = info['width'], info['height']
n, d = map(int, info['r_frame_rate'].split('/')); fps = n / d
mulai = round(a.mulai * fps) / fps                      # patok ke batas frame
panas = min(a.pemanasan, mulai); panas = round(panas * fps) / fps
jml = int(round(a.durasi * fps)); buang = int(round(panas * fps))
rasio = a.rasio or min(1.0, round(512 / max(W, H), 3))  # 720p -> 0.4, 1080p -> 0.267

torch.set_grad_enabled(False)
model = torch.hub.load('PeterL1n/RobustVideoMatting', a.model, trust_repo=True, skip_validation=True).eval()

baca = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{mulai - panas:.4f}', '-i', a.masuk,
                         '-frames:v', str(jml + buang), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                        stdout=subprocess.PIPE)
tulis = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}',
                          '-r', info['r_frame_rate'], '-i', '-', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p',
                          '-b:v', '0', '-crf', '28', '-auto-alt-ref', '0', '-row-mt', '1', a.keluar],
                         stdin=subprocess.PIPE)
rec = [None] * 4; i = 0; t0 = time.time(); tengah = None
while True:
    buf = baca.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    src = torch.from_numpy(np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy()).permute(2, 0, 1)[None].float() / 255
    fgr, pha, *rec = model(src, *rec, downsample_ratio=rasio)
    if i >= buang:
        # warna tepi dari fgr (RVM membersihkan tumpahan warna latar), alpha dari pha
        rgba = torch.cat([fgr, pha], 1)[0].permute(1, 2, 0).clamp(0, 1).mul(255).byte().numpy()
        tulis.stdin.write(rgba.tobytes())
        if a.pratinjau and i - buang == jml // 2: tengah = rgba.copy()
    i += 1
tulis.stdin.close(); tulis.wait(); baca.wait()
dt = time.time() - t0
print(f'selesai -> {a.keluar}: {i - buang} frame ({(i - buang) / fps:.2f} dtk) mulai {mulai:.3f} dtk, '
      f'{i / dt:.1f} fps proses, model {a.model}, rasio {rasio}')
if a.pratinjau and tengah is not None:
    from PIL import Image
    al = tengah[..., 3:4] / 255.0
    latar = np.zeros_like(tengah[..., :3]); latar[...] = (255, 0, 255)   # magenta: tepi yang bocor langsung terlihat
    Image.fromarray((tengah[..., :3] * al + latar * (1 - al)).astype(np.uint8)).save(a.pratinjau)
    print(f'pratinjau tepi -> {a.pratinjau}')
