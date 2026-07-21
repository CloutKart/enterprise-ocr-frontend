from PIL import Image
import os

filepath = "/home/zengeist/CK/frontend/src/assets/thinker-ascii.png"
img = Image.open(filepath)
pixels = img.load()
width, height = img.size
r_total, g_total, b_total, count = 0, 0, 0, 0
for x in range(width):
    for y in range(height):
        r, g, b, a = pixels[x, y]
        if a > 0:
            r_total += r
            g_total += g
            b_total += b
            count += 1
if count > 0:
    print(f"Average color of non-transparent pixels: R={r_total//count}, G={g_total//count}, B={b_total//count}")
else:
    print("No non-transparent pixels")
