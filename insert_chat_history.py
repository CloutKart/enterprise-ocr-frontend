import re

filepath = "/home/zengeist/CK/frontend/src/components/FileUpload.js"
with open(filepath, "r") as f:
    code = f.read()

# First, wrap the workflow stack in a conditional if it isn't already
workflow_old = """<div className="sidebar-section-title">Workflow Stack</div>
        
        {/* Workflow Visualization (Vertical) */}
        <div className="workflow-visualization" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <WorkflowNode 
            icon={Upload} 
            title="File Trigger" 
            subtitle="Manual Upload" 
            status={files.length > 0 ? 'completed' : 'active'} 
          />
          <WorkflowNode 
            icon={Loader2} 
            title="AI Agent" 
            subtitle="OCR Engine" 
            status={globalProcessing ? 'active' : (pageResults.length > 0 ? 'completed' : 'default')} 
          />
          <WorkflowNode 
            icon={FileText} 
            title="Logic Output" 
            subtitle="Extracted Data" 
            status={pageResults.length > 0 ? 'completed' : 'default'} 
          />
        </div>"""

workflow_new = """<div style={{ display: appMode === 'ocr' ? 'block' : 'none' }}>
        <div className="sidebar-section-title">Workflow Stack</div>
        
        {/* Workflow Visualization (Vertical) */}
        <div className="workflow-visualization" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <WorkflowNode 
            icon={Upload} 
            title="File Trigger" 
            subtitle="Manual Upload" 
            status={files.length > 0 ? 'completed' : 'active'} 
          />
          <WorkflowNode 
            icon={Loader2} 
            title="AI Agent" 
            subtitle="OCR Engine" 
            status={globalProcessing ? 'active' : (pageResults.length > 0 ? 'completed' : 'default')} 
          />
          <WorkflowNode 
            icon={FileText} 
            title="Logic Output" 
            subtitle="Extracted Data" 
            status={pageResults.length > 0 ? 'completed' : 'default'} 
          />
        </div>
        </div>"""

code = code.replace(workflow_old, workflow_new)

# Now, inject the chat history right before </aside>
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
      </aside>"""

code = code.replace("      </aside>", chat_history_jsx)

with open(filepath, "w") as f:
    f.write(code)

print("Injected chat history properly")
