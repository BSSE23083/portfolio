"""
Draws the 1-bit pixel cursors (80s Macintosh feel) into public/cursors.
Run from the project root:  python scripts/make-cursors.py
B = black, W = white, anything else = transparent. Each is shown at 24px; the 48px file is for dense screens.
"""
import os
from PIL import Image

ARROW = """
B
BB
BBB
BBBB
BBBBB
BBBBBB
BBBBBBB
BBBBBBBB
BBBBB
BB.BB
B..BB
....BB
....BB
"""
HAND = """
.....BB.........
....BWWB........
....BWWB........
....BWWB........
....BWWBBB......
....BWWBWWBBB...
....BWWBWWBWWBB.
.BB.BWWBWWBWWBWB
BWWBBWWWWWWWWBWB
BWWWBWWWWWWWWWWB
.BWWBWWWWWWWWWWB
..BWWWWWWWWWWWWB
..BWWWWWWWWWWWB.
...BWWWWWWWWWWB.
....BWWWWWWWWB..
....BBBBBBBBBB..
"""
GRAB = """
......BB........
..BB.BWWBBB.....
.BWWBBWWBWWB....
.BWWBBWWBWWBBB..
..BWWBWWBWWBWWB.
..BWWBWWBWWBWWB.
BB.BWWWWWWWBWWB.
BWWBWWWWWWWWWWB.
BWWWWWWWWWWWWWB.
.BWWWWWWWWWWWB..
..BWWWWWWWWWWB..
..BWWWWWWWWWB...
...BWWWWWWWWB...
....BWWWWWWB....
....BWWWWWWB....
....BBBBBBBB....
"""
GRABBING = """
................
................
................
...BB.BB.BB.....
..BWWBWWBWWBB...
..BWWBWWBWWBWB..
..BWWWWWWWWBWB..
.BBWWWWWWWWWWB..
BWBWWWWWWWWWWB..
BWWWWWWWWWWWWB..
.BWWWWWWWWWWB...
..BWWWWWWWWWB...
...BWWWWWWWB....
...BWWWWWWWB....
...BBBBBBBBB....
"""
HOURGLASS = """
BBBBBBBBBBBB
BWWWWWWWWWWB
BBBBBBBBBBBB
.BWWWWWWWWB.
.BWBWBWBWWB.
..BWBWBWWB..
...BWBWWB...
....BWWB....
....BWWB....
...BWWBWB...
..BWWWBWWB..
.BWWBWBWBWB.
.BWBWBWBWBB.
BBBBBBBBBBBB
BWWWWWWWWWWB
BBBBBBBBBBBB
"""


def draw(name, art, outline=False):
    grid = {}
    for y, row in enumerate(art.strip("\n").split("\n")):
        for x, c in enumerate(row):
            if c in "BW":
                grid[(x, y)] = c
    if outline:  # white edge all round, so a black arrow stays visible on the dark room
        for (x, y) in list(grid):
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    grid.setdefault((x + dx, y + dy), "W")
        grid = {(x + 1, y + 1): c for (x, y), c in grid.items()}
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for (x, y), c in grid.items():
        assert 0 <= x < 16 and 0 <= y < 16, (name, x, y)
        im.putpixel((x, y), (0, 0, 0, 255) if c == "B" else (255, 255, 255, 255))
    big = im.resize((48, 48), Image.NEAREST)  # 3 pixels per dot: exact
    big.save(f"public/cursors/{name}-48.png")
    big.resize((24, 24), Image.BOX).save(f"public/cursors/{name}-24.png")


os.makedirs("public/cursors", exist_ok=True)
draw("arrow", ARROW, outline=True)
for n, a in (("hand", HAND), ("grab", GRAB), ("grabbing", GRABBING), ("hourglass", HOURGLASS)):
    draw(n, a)

print("cursors written")
