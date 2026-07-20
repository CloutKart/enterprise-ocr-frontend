import re

filepath = "/home/zengeist/CK/frontend/src/components/FileUpload.js"
with open(filepath, "r") as f:
    code = f.read()

code = code.replace(
    '<aside className="app-sidebar" style={{ display: appMode === \'chat\' ? \'none\' : \'flex\' }}>',
    '<aside className="app-sidebar">'
)

with open(filepath, "w") as f:
    f.write(code)

print("Reverted display: none")
