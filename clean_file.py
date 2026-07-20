import re
import glob

# Search in the pack files again for the exact string
for pack_file in glob.glob("node_modules/.cache/default-development/*.pack*"):
    with open(pack_file, "rb") as f:
        data = f.read().decode('utf-8', errors='ignore')
        
        # Look for the exact start of FileUpload.js
        start_marker = "import React, { useState, useEffect, useCallback, lazy, Suspense, useRef } from 'react';"
        if start_marker in data:
            # We want to match from start_marker to the FIRST "export default FileUpload;"
            pattern = re.escape(start_marker) + r'.*?export default FileUpload;'
            match = re.search(pattern, data, re.DOTALL)
            if match:
                content = match.group(0).replace('\r\n', '\n')
                # Un-escape string if it's encoded in JSON literal format (like \n, \", etc.)
                if '\\n' in content:
                    content = content.encode('utf-8').decode('unicode_escape')
                
                with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "w") as out:
                    out.write(content + '\n')
                print(f"Recovered cleanly from {pack_file}! Lines: {len(content.split(chr(10)))}")
                break
