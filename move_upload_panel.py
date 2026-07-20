import re

with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "r") as f:
    code = f.read()

# Extract the upload-panel
upload_panel_match = re.search(r'(\s*<div className="upload-panel">.*?</div>\n\s*)(?=<div className="results-panel">)', code, re.DOTALL)
if upload_panel_match:
    upload_panel_code = upload_panel_match.group(1)
    
    # Remove it from its current position
    code = code.replace(upload_panel_code, "")
    
    # Insert it into the sidebar, right before the Workflow Stack
    # Wait, where exactly in the sidebar? After the mode buttons?
    sidebar_insert_point = r'(<div className="sidebar-section-title">Workflow Stack</div>)'
    
    # Let's format it properly
    # Wrap upload-panel inside dark-mode-overrides so it keeps its styling
    new_sidebar_content = f'        <div className="dark-mode-overrides" style={{ marginTop: "24px", display: appMode === "ocr" ? "block" : "none" }}>\n{upload_panel_code}        </div>\n\n\\1'
    
    code = re.sub(sidebar_insert_point, new_sidebar_content, code)
    
    # We should also remove the .enhanced-ocr-container wrapper if it's empty now
    code = code.replace('<div className="enhanced-ocr-container dark-mode-overrides">\n\n      <div className="results-panel">', '<div className="enhanced-ocr-container dark-mode-overrides">\n      <div className="results-panel">')

    with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "w") as f:
        f.write(code)
    print("Moved upload panel to sidebar!")
else:
    print("Could not find upload-panel")
