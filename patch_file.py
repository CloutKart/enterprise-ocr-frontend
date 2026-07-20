import re

with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "r") as f:
    code = f.read()

# 1. Replace state
code = code.replace("const [showChat, setShowChat] = useState(false);", "const [appMode, setAppMode] = useState('ocr');")

# 2. Replace clear all
code = code.replace("setShowChat(false);          // Hide chat", "setAppMode('ocr');           // Go back to OCR mode")

# 3. Add sidebar buttons
old_sidebar = """        <div className="sidebar-section-title">Workflow Stack</div>"""
new_sidebar = """        <div className="sidebar-modes">
          <button 
            className={`mode-btn ${appMode === 'ocr' ? 'active' : ''}`}
            onClick={() => setAppMode('ocr')}
          >
            <FileText size={18} />
            OCR Mode
          </button>
          <button 
            className={`mode-btn ${appMode === 'chat' ? 'active' : ''}`}
            onClick={() => setAppMode('chat')}
          >
            <MessageCircle size={18} />
            Chatbot Mode
          </button>
        </div>
        
        <div className="sidebar-section-title">Workflow Stack</div>"""
code = code.replace(old_sidebar, new_sidebar)

# 4. Conditionally render canvas
old_canvas = """        {/* Canvas / Workspace */}
        <div className="canvas-container">"""
new_canvas = """        {appMode === 'ocr' ? (
          <div className="canvas-container">"""
code = code.replace(old_canvas, new_canvas)

# 5. Conditionally render ChatInterface at the bottom
old_bottom = """      <textarea
        ref={allTextToCopyRef}
        value={allExtractedText}
        readOnly
        style={{ position: 'absolute', left: '-9999px' }}
      />

      {/* CLEAN: Single AI Assistant button without numbering */}
      <button 
        className="chat-toggle-btn enhanced"
        onClick={() => setShowChat(true)}
        title="Ask AI about the document"
      >
        <MessageCircle size={20} />
        <span>Ask AI Assistant</span>
      </button>

        <Suspense fallback={<div>Loading chat...</div>}>
          <ChatInterface
            extractedText={allExtractedText}
            documentName={currentFileName}
            isVisible={showChat}
            onClose={() => setShowChat(false)}
          />
        </Suspense>
      </div>
      </div>
      </main>"""

new_bottom = """      <textarea
        ref={allTextToCopyRef}
        value={allExtractedText}
        readOnly
        style={{ position: 'absolute', left: '-9999px' }}
      />
      </div>
      </div>
        ) : (
          <Suspense fallback={<div style={{color: 'white', padding: 40}}>Loading chat...</div>}>
            <ChatInterface
              extractedText={allExtractedText}
              documentName={currentFileName}
              isVisible={true}
              onClose={() => setAppMode('ocr')}
            />
          </Suspense>
        )}
      </main>"""

code = code.replace(old_bottom, new_bottom)

with open("/home/zengeist/CK/frontend/src/components/FileUpload.js", "w") as f:
    f.write(code)

print("Patched! Lines:", len(code.split('\n')))
