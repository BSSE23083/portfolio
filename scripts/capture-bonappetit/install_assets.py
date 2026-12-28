"""Copies the Bon Appetit captures into the portfolio: screenshots -> public/images/ba-*.webp, videos -> public/video."""
import json, shutil, sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
site = Path(sys.argv[2])
img_out = site / "public/images"
vid_out = site / "public/video"
vid_out.mkdir(parents=True, exist_ok=True)

SHOTS = {  # capture name -> (web name, width)
    "desk-product": ("ba-desk-product", 1200),
    "desk-custom": ("ba-desk-custom", 1200),
    "admin-home": ("ba-admin-products", 1200),
    "admin-product": ("ba-admin-product", 1200),
    "phone-cakes": ("ba-phone-cakes", 600),
    "phone-product": ("ba-phone-product", 600),
    "phone-custom": ("ba-phone-custom", 600),
}
sizes_path = site / "src/content/image-sizes.json"
sizes = json.loads(sizes_path.read_text(encoding="utf8"))
for cap, (name, width) in SHOTS.items():
    im = Image.open(src / f"{cap}.png").convert("RGB")
    h = round(im.height * width / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    im.save(img_out / f"{name}.webp", quality=84, method=6)
    sizes[name] = [width, h]
    print(name, width, h, (img_out / f"{name}.webp").stat().st_size // 1024, "KB")
sizes_path.write_text(json.dumps(sizes, indent=1) + "\n", encoding="utf8")

for v in ["desk-intro", "desk-sections", "phone-intro"]:
    shutil.copy(src / f"{v}.mp4", vid_out / f"ba-{v}.mp4")
    Image.open(src / f"{v}-poster.jpg").convert("RGB").save(vid_out / f"ba-{v}-poster.jpg", quality=80)
    print("video", v, (vid_out / f"ba-{v}.mp4").stat().st_size // 1024, "KB")
