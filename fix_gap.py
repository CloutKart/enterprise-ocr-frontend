import re

filepath = "/home/zengeist/CK/frontend/src/App.css"
with open(filepath, "r") as f:
    css = f.read()

# Increase gap between processing options and clear all button
old_block = """.app-sidebar .action-controls {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  background: transparent;
  padding: 0;
  width: 100%;
}"""

new_block = """.app-sidebar .action-controls {
  flex-direction: column;
  align-items: stretch;
  gap: 24px;
  background: transparent;
  padding: 0;
  width: 100%;
  margin-bottom: 24px;
}"""

css = css.replace(old_block, new_block)

with open(filepath, "w") as f:
    f.write(css)

print("Updated action-controls gap")
