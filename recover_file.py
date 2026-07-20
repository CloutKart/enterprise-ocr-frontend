import json
import urllib.request
import os

url = "http://localhost:3000/static/js/bundle.js.map"
req = urllib.request.Request(url)
with urllib.request.urlopen(req) as response:
    data = json.loads(response.read().decode())

for i, source_path in enumerate(data.get('sources', [])):
    if "FileUpload.js" in source_path:
        content = data['sourcesContent'][i]
        with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "w") as f:
            f.write(content)
        print(f"Recovered {source_path} to FileUpload.js")
        break
else:
    print("FileUpload.js not found in sourcemaps")
