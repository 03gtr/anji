"""Development only: several photographs on one page. python sheet.py out.jpg cols w a.png b.png …"""
import sys
from PIL import Image
out, cols, w, *names = sys.argv[1:]
cols, w = int(cols), int(w)
im = []
for n in names:
    try: a = Image.open(n).convert('RGB')
    except FileNotFoundError: continue
    im.append(a.resize((w, a.height * w // a.width)))
h = max(a.height for a in im)
o = Image.new('RGB', (cols * w, ((len(im) + cols - 1) // cols) * h))
for i, a in enumerate(im): o.paste(a, ((i % cols) * w, (i // cols) * h))
o.save(out, quality=84)
