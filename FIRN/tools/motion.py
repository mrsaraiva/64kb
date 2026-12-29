"""Compare consecutive 720p60 Y' planes, including all camera joins."""
import csv
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

movie, out = map(Path, sys.argv[1:3])
out.mkdir(exist_ok=True, parents=True)
joins = [540, 960, 1500, 2040, 2580, 3120]
centers = sorted(joins + [120, 360, 660, 798, 1228, 1276, 1710, 2340, 2700, 2780, 3050, 3300, 3600])
sheets = {c: Image.new("RGB", (1024, 1216)) for c in centers}
frames = {i: c for c in centers for i in range(c-8, c+8)}
cmd = ["ffmpeg","-v","error","-xerror","-i",str(movie),"-an","-vf","extractplanes=y","-f","rawvideo","-"]
proc = subprocess.Popen(cmd, stdout=subprocess.PIPE)
rows = []
prev = prev_step = None
flashes = []
for i in range(4200):
    y = np.frombuffer(proc.stdout.read(1280*720), np.uint8).reshape(720,1280)
    if prev is not None:
        step = y.astype(np.int16) - prev
        delta = np.abs(step)
        if prev_step is not None:
            # Two opposite excursions that return close to the initial value.
            # A passing edge can also trigger this, so compare equal encodes.
            flash = (delta > 48) & (np.abs(prev_step) > 48) & (np.abs(step + prev_step) < 12)
            flashes.append(np.count_nonzero(flash))
        prev_step = step
        blocks = delta.reshape(24,30,40,32).mean(axis=(1,3))
        by, bx = np.unravel_index(blocks.argmax(), blocks.shape)
        rows.append((i, delta.mean(), blocks.max(), bx*32, by*30, (delta>48).mean()*100))
    if i in frames:
        c = frames[i]
        idx = i-c+8
        tile = sheets[c]
        x, top = 256*(idx%4), 304*(idx//4)
        for a, offset in [(y,0), (np.minimum(255,delta*6).astype('uint8'),144)]:
            tile.paste(Image.fromarray(a).resize((256,144), Image.Resampling.BOX), (x,top+offset))
        ImageDraw.Draw(tile).text((x+6,top+288),f"{i}    MAD {rows[-1][1]:.2f}    peak tile {rows[-1][2]:.1f}")
    prev = y
assert not proc.stdout.read(1) and proc.wait()==0
for c,tile in sheets.items():
    tile.save(out/f"{c}.jpg",quality=93)
with (out/'pairs.csv').open('w') as f:
    w=csv.writer(f)
    w.writerow(['frame','mean_abs_Y','max_tile_MAD','x','y','percent_over_48'])
    w.writerows(rows)
a = np.asarray(rows)
report = {}
# A spike must stand out both absolutely and relative to nearby movement.
for name,col,margin in [('global',1,2),('tile',2,24)]:
    v = a[:,col]
    local = np.median(np.lib.stride_tricks.sliding_window_view(np.pad(v, 8,mode='edge'),17),axis=1)
    report[name] = (np.flatnonzero((v>local*2.5)&(v>local+margin))+1).tolist()
report["flash"] = {
    "frames": len(flashes),
    "mean_ppm": round(float(np.mean(flashes))*1e6/(1280*720), 2),
    "peak_pixels": int(max(flashes)), "peak_frame": int(np.argmax(flashes))+1,
}
report['joins'] = [[n,round(a[n-1,1],3)] for n in joins]
report['acts'] = []
for label,lo,hi in [('I',0,960),('II',960,2040),('III',2040,3120),('IV',3120,4200),('All',0,4200)]:
    b=a[lo:hi-1]
    stats=[b[:,1].mean(),np.percentile(b[:,1],99),b[:,1].max(),np.percentile(b[:,2],99),b[:,5].mean()]
    report['acts'].append([label,*np.round(stats,3)])
report['top']=a[np.argsort(-a[:,1])[:12],0].astype(int).tolist()
(out/'report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report))
