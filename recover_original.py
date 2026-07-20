import os
import glob
import re

for pack_file in glob.glob("node_modules/.cache/default-development/*.pack*"):
    with open(pack_file, "rb") as f:
        data = f.read().decode('utf-8', errors='ignore')
        if "const FileUpload = " in data and "Ask AI Assistant" in data:
            # We want to find the JSON sourcemap or the raw file content
            # The raw file content ends with "export default FileUpload;"
            
            # Let's try to extract the file exactly from "import React" to "export default FileUpload;"
            match = re.search(r'(import React.*export default FileUpload;.*?)\n', data, re.DOTALL)
            if match:
                content = match.group(1).replace('\r\n', '\n')
                # Check if it has 700+ lines
                if len(content.split('\n')) > 600:
                    with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "w") as out:
                        out.write(content)
                    print(f"Recovered from {pack_file}! Lines: {len(content.split())}")
                    break
