import re

filepath = "/home/zengeist/CK/frontend/src/components/FileUpload.css"
with open(filepath, "r") as f:
    css = f.read()

# We need to remove the .chat-interface blocks from FileUpload.css since it is now an integrated view, not a popup.
# Let's remove everything related to chat interface positioning in FileUpload.css

pattern = r'/\*\s*=====\s*CHAT INTERFACE POSITIONING - CORRECTED\s*=====\s*\*/.*?@keyframes slideInUp.*?\}'
css = re.sub(pattern, '', css, flags=re.DOTALL)

pattern2 = r'@media\s*\(\s*max-width:\s*768px\s*\)\s*\{\s*\.chat-interface\s*\{.*?\border-radius:\s*0;\s*\}\s*\}'
css = re.sub(pattern2, '', css, flags=re.DOTALL)

with open(filepath, "w") as f:
    f.write(css)

print("Cleaned up FileUpload.css chat-interface styles")
