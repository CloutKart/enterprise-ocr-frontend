import re

filepath = "/home/zengeist/CK/frontend/src/components/FileUpload.js"
with open(filepath, "r") as f:
    code = f.read()

# Pattern to match the real-time processing toggle label
pattern = r'\s*<label className="custom-switch-label">\s*<input\s*type="checkbox"\s*className="custom-switch"\s*checked=\{useRealTimeProcessing\}\s*onChange=\{\(e\) => setUseRealTimeProcessing\(e\.target\.checked\)\}\s*disabled=\{globalProcessing\}\s*/>\s*<span className="toggle-text">Real-time processing \(PDFs\)</span>\s*</label>'

code = re.sub(pattern, '', code)

with open(filepath, "w") as f:
    f.write(code)

print("Real-time processing toggle removed")
