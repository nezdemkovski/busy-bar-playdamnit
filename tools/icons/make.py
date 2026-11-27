# Draws the app's menu icons (tools/icons/*.png); busy-emulator icon writes them to src/appmeta.
import sys
from PIL import Image
out = sys.argv[1]
# An orange disc with a dark lambda cut in it: three tones of orange, light at the top right
C = {"O": "#F0821E", "L": "#FFB060", "D": "#B85A10", "K": "#1E1008", "#": "#888888"}
FRONT = ["..OOLL..",
         ".OKKOLL.",
         "OOOKOOLL",
         "OOOOKOOL",
         "OOOOKOOO",
         "DOOKOKOO",
         ".DKDOOK.",
         "..DDDD.."]
BACK = ["...#####...",
        ".#########.",
        ".##..#####.",
        "####..#####",
        "####..#####",
        "####...####",
        "###..#..###",
        "##..###..##",
        ".#######...",
        ".#########.",
        "...#####..."]
def png(rows, name):
    im = Image.new("RGBA", (len(rows[0]), len(rows)), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != ".":
                v = int(C[ch][1:], 16); im.putpixel((x, y), (v >> 16, (v >> 8) & 255, v & 255, 255))
    im.save(f"{out}/{name}")
png(FRONT, "front.png"); png(BACK, "back.png")
