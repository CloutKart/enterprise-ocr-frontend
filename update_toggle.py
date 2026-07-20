import re

filepath = "/home/zengeist/CK/frontend/src/components/FileUpload.js"
with open(filepath, "r") as f:
    code = f.read()

# Replace the radio buttons with a custom toggle switch
old_block = """            <div className="model-mode-toggles">
              <label className="radio-label">
                <input
                  type="radio"
                  name="modelMode"
                  value="single"
                  checked={modelMode === 'single'}
                  onChange={(e) => setModelMode(e.target.value)}
                  disabled={globalProcessing}
                />
                <span className="toggle-text">Single Model Mode</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="modelMode"
                  value="dual"
                  checked={modelMode === 'dual'}
                  onChange={(e) => setModelMode(e.target.value)}
                  disabled={globalProcessing}
                />
                <span className="toggle-text">Dual Model Mode</span>
              </label>
            </div>"""

new_block = """            <label className="custom-switch-label" title="Toggle between single and dual model mode">
              <input
                type="checkbox"
                className="custom-switch"
                checked={modelMode === 'dual'}
                onChange={(e) => setModelMode(e.target.checked ? 'dual' : 'single')}
                disabled={globalProcessing}
              />
              <span className="toggle-text">
                {modelMode === 'dual' ? 'Dual Model Mode' : 'Single Model Mode'}
              </span>
            </label>"""

code = code.replace(old_block, new_block)

# Also update the realtime processing to use the new toggle style
old_realtime = """            <label className="realtime-toggle">
              <input
                type="checkbox"
                checked={useRealTimeProcessing}
                onChange={(e) => setUseRealTimeProcessing(e.target.checked)}
                disabled={globalProcessing}
              />
              <span className="toggle-text">Real-time processing (PDFs)</span>
            </label>"""

new_realtime = """            <label className="custom-switch-label">
              <input
                type="checkbox"
                className="custom-switch"
                checked={useRealTimeProcessing}
                onChange={(e) => setUseRealTimeProcessing(e.target.checked)}
                disabled={globalProcessing}
              />
              <span className="toggle-text">Real-time processing (PDFs)</span>
            </label>"""

code = code.replace(old_realtime, new_realtime)

with open(filepath, "w") as f:
    f.write(code)

print("Toggles updated")
