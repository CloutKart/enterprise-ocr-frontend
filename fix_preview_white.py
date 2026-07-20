import re

filepath = "/home/zengeist/CK/frontend/src/App.css"
with open(filepath, "r") as f:
    css = f.read()

# Update the sidebar preview card to have absolute authority
old_block = """.app-sidebar .file-preview-card {
  margin: 0;
  max-width: 100%;
  border-radius: 8px;
  background: transparent;
  border: 1px solid var(--border-color);
  overflow: hidden;
  box-shadow: none;
}"""

new_block = """.app-sidebar .file-preview-card {
  margin: 0 !important;
  padding: 0 !important;
  max-width: 100% !important;
  border-radius: 8px !important;
  background: transparent !important;
  border: 1px solid var(--border-color) !important;
  overflow: hidden !important;
  box-shadow: none !important;
}

.app-sidebar .file-preview-content {
  padding: 0 !important;
  margin: 0 !important;
  background: transparent !important;
}"""

css = css.replace(old_block, new_block)

with open(filepath, "w") as f:
    f.write(css)

print("Updated preview card CSS")
