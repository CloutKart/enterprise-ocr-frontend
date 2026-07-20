import os

filepath = "/home/zengeist/CK/frontend/src/components/PageResult.js"
with open(filepath, "r") as f:
    content = f.read()

# Replace hardcoded light mode styles with css variables for dark mode support
# Overlay background
content = content.replace("background: '#fff'", "background: 'var(--bg-primary)'")

# Header border and background
content = content.replace("borderBottom: '2px solid #3b82f6', background: '#f0f7ff'", 
                          "borderBottom: '1px solid var(--border-color)', background: 'var(--bg-primary)'")

# "Edit Mode" badge
content = content.replace("background: '#dbeafe', color: '#1d4ed8'", 
                          "background: 'var(--border-color)', color: 'var(--text-primary)'")

# Save button
content = content.replace("background: '#3b82f6', color: 'white', border: 'none'", 
                          "background: 'var(--text-primary)', color: 'var(--bg-primary)', border: 'none'")

# Cancel button
content = content.replace("background: '#ef4444', color: '#fff', border: 'none'", 
                          "background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-color)'")

# Left panel divider and header
content = content.replace("borderRight: '2px solid #e2e8f0'", "borderRight: '1px solid var(--border-color)'")
content = content.replace("background: '#f8fafc', borderBottom: '1px solid #e2e8f0'", 
                          "background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)'")
content = content.replace("color: '#475569'", "color: 'var(--text-primary)'")

# Left panel background
content = content.replace("background: '#e8ecf1'", "background: 'var(--bg-primary)'")

# Zoom buttons
content = content.replace("background: '#fff', cursor: 'pointer', color: '#475569'", 
                          "background: 'transparent', cursor: 'pointer', color: 'var(--text-primary)'")
content = content.replace("color: '#334155'", "color: 'var(--text-primary)'")

# Right panel border and background
content = content.replace("border: '2px dashed #3b82f6', borderRadius: '8px', outline: 'none', backgroundColor: '#fefefe'", 
                          "border: '1px solid var(--border-color)', borderRadius: '8px', outline: 'none', backgroundColor: 'transparent'")
content = content.replace("color: '#2d3748'", "color: 'var(--text-primary)'")
content = content.replace("color: '#94a3b8'", "color: 'var(--text-secondary)'")

with open(filepath, "w") as f:
    f.write(content)
print("Updated edit mode styles in PageResult.js")
