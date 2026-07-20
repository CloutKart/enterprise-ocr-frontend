import re

filepath = "/home/zengeist/CK/frontend/src/components/FileUpload.js"
with open(filepath, "r") as f:
    code = f.read()

chat_history_jsx = """
        <div className="chat-history-panel" style={{ display: appMode === 'chat' ? 'flex' : 'none', flexDirection: 'column', gap: '16px', marginTop: '24px' }}>
          <button className="new-chat-btn" onClick={() => {}}>
            <MessageCircle size={16} />
            New Chat
          </button>
          
          <div className="chat-history-section">
            <div className="chat-history-group">
              <h4 className="chat-history-label">Today</h4>
              <button className="chat-history-item active">Invoice Processing Analysis</button>
              <button className="chat-history-item">Quarterly Report Summary</button>
            </div>

            <div className="chat-history-group">
              <h4 className="chat-history-label">Previous 7 Days</h4>
              <button className="chat-history-item">Tax Document Extraction</button>
              <button className="chat-history-item">Legal Contract Review</button>
              <button className="chat-history-item">Receipt Batch 04/21</button>
            </div>
          </div>
        </div>
"""

# Insert right after the closing </div> of the dark-mode-overrides for upload-panel
# We'll look for the specific lines that close it:
pattern = r'(</div>\s*</div>\s*)(</aside>)'
code = re.sub(pattern, r'\1' + chat_history_jsx + r'\2', code)

with open(filepath, "w") as f:
    f.write(code)

print("Added chat history JSX")

# Append CSS for it
css_path = "/home/zengeist/CK/frontend/src/App.css"
with open(css_path, "a") as f:
    f.write('''

/* Chat History Panel */
.chat-history-panel {
  padding: 0 16px;
  overflow-y: auto;
  flex: 1;
}

.new-chat-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 12px;
  background: var(--text-primary);
  color: var(--bg-primary);
  border-radius: 8px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 8px;
}

.new-chat-btn:hover {
  background: #ffffff;
  transform: translateY(-1px);
}

.chat-history-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chat-history-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.chat-history-label {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 4px 8px;
}

.chat-history-item {
  text-align: left;
  padding: 10px 12px;
  background: transparent;
  color: var(--text-secondary);
  border: none;
  border-radius: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: all 0.2s ease;
}

.chat-history-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-primary);
}

.chat-history-item.active {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  font-weight: 500;
}
''')
print("Added chat history CSS")
