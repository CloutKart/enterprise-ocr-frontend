import re

filepath = "/home/zengeist/CK/frontend/src/App.css"
with open(filepath, "r") as f:
    css = f.read()

old_block = """.app-sidebar .upload-panel {
  flex: none;
  width: 100%;
  padding: 0;
  background: transparent;
  box-shadow: none;
  backdrop-filter: none;
  border-radius: 0;
  margin-top: 16px;
}"""

new_block = """.app-sidebar .upload-panel {
  flex: none;
  width: 100%;
  padding: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  border: none !important;
  border-radius: 0 !important;
  margin-top: 16px !important;
}"""

css = css.replace(old_block, new_block)

with open(filepath, "w") as f:
    f.write(css)

print("Updated .app-sidebar .upload-panel styles")
