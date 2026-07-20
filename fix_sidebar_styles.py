import re

filepath = "/home/zengeist/CK/frontend/src/App.css"
with open(filepath, "r") as f:
    css = f.read()

# Fix the action-controls to stack properly
old_action_controls = """.app-sidebar .action-controls {
  flex-direction: row;
  align-items: flex-start;
  gap: 12px;
  background: transparent;
  padding: 0;
}

.app-sidebar .processing-options {
  flex-direction: row;
  gap: 16px;
  width: 100%;
}

.app-sidebar .realtime-toggle,
.app-sidebar .model-mode-toggles {
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}"""

new_action_controls = """.app-sidebar .action-controls {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  background: transparent;
  padding: 0;
  width: 100%;
}

.app-sidebar .processing-options {
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.app-sidebar .realtime-toggle,
.app-sidebar .radio-label {
  display: flex;
  flex-direction: row !important;
  align-items: center !important;
  gap: 8px !important;
}

.app-sidebar .model-mode-toggles {
  display: flex;
  flex-direction: column !important;
  align-items: flex-start !important;
  gap: 8px;
}

.app-sidebar .clear-btn {
  align-self: flex-start;
}"""

css = css.replace(old_action_controls, new_action_controls)

# Add sidebar specific preview card styles
preview_card_styles = """
/* Preview Card Overrides in Sidebar */
.app-sidebar .preview-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.app-sidebar .file-preview-card {
  margin: 0;
  max-width: 100%;
  border-radius: 8px;
  background: transparent;
  border: 1px solid var(--border-color);
  overflow: hidden;
  box-shadow: none;
}

.app-sidebar .file-preview-card .image-preview-container {
  height: auto;
  max-height: 200px;
  background: var(--bg-primary);
  border-radius: 8px 8px 0 0;
}

.app-sidebar .file-preview-card .preview-pdf {
  padding: 0;
  object-fit: contain;
  max-height: 200px;
}

.app-sidebar .file-preview-card .file-metadata {
  background: var(--bg-panel);
  border-top: 1px solid var(--border-color);
  padding: 8px 12px;
}

.app-sidebar .preview-info {
  display: none; /* Hide duplicate file size info */
}
"""
css += preview_card_styles

with open(filepath, "w") as f:
    f.write(css)

print("Styles updated")
