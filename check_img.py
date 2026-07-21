from PIL import Image
import os

filepath = "/home/zengeist/CK/frontend/src/assets/thinker-ascii.png"
if not os.path.exists(filepath):
    print("File not found")
else:
    img = Image.open(filepath)
    print(f"Format: {img.format}, Size: {img.size}, Mode: {img.mode}")
