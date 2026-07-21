import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Copy, Download, CheckCircle, Edit2, Save, ZoomIn, ZoomOut, X } from 'lucide-react';

const PageResult = ({ result, isLatest }) => {
  const [copyStatus, setCopyStatus] = useState('idle');
  const [exportStatus, setExportStatus] = useState('idle');
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(result.extractedText);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [zoomLevel, setZoomLevel] = useState(1);
  const textToCopyRef = useRef(null);
  const editorRef = useRef(null);

  useEffect(() => {
    setEditedText(result.extractedText);
  }, [result.extractedText]);

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  const handleZoomReset = () => setZoomLevel(1);

  const handleSaveText = async () => {
    const sessionId = result.session_id || localStorage.getItem('ocr_session_id') || localStorage.getItem('session_id');
    if (!sessionId || !result.pageNumber) return;

    let htmlToSave = editedText;
    if (isEditing && editorRef.current) {
        htmlToSave = editorRef.current.innerHTML;
    }

    setSaveStatus('saving');
    try {
      const baseUrl = process.env.REACT_APP_OCR_API_URL?.replace('/upload/', '') || `http://${window.location.hostname}:8000`;
      const response = await fetch(`${baseUrl}/update-page/${sessionId}/${result.pageNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: htmlToSave })
      });
      if (!response.ok) throw new Error('Failed to save text');

      result.extractedText = htmlToSave;
      setEditedText(htmlToSave);
      setSaveStatus('saved');
      setIsEditing(false);
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      console.error(error);
      alert('Failed to save changes.');
      setSaveStatus('idle');
    }
  };

  const handleCopy = async () => {
    setCopyStatus('copying');
    try {
      const textToCopy = textToCopyRef.current.innerText || textToCopyRef.current.textContent;
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        textArea.style.position = 'absolute';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch (error) {
      console.error('Copy failed:', error);
      alert('Failed to copy text. Please try again.');
      setCopyStatus('idle');
    }
  };

  const handleDownload = async () => {
    try {
      if (!result.extractedText || !result.extractedText.trim()) {
        alert('No text to download');
        return;
      }
      const blob = new Blob([result.extractedText], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${result.fileName.replace(/\.[^/.]+$/, "")}_page_${result.pageNumber}.txt`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed. Please try copying the text instead.');
    }
  };

  const handleExportExcel = async () => {
    const sessionId = result.session_id || localStorage.getItem('ocr_session_id') || localStorage.getItem('session_id');
    if (!sessionId) { alert("Missing session ID."); return; }
    if (!result.pageNumber) { alert("Missing page number."); return; }
    localStorage.setItem('ocr_session_id', sessionId);
    setExportStatus('exporting');
    try {
      const baseUrl = process.env.REACT_APP_OCR_API_URL?.replace('/upload/', '') || `http://${window.location.hostname}:8000`;
      const response = await fetch(`${baseUrl}/export-table/${sessionId}/${result.pageNumber}`);
      if (!response.ok) {
        let errMsg = `Export failed (HTTP ${response.status})`;
        try { const errData = await response.json(); errMsg = errData.error || errMsg; } catch (_) {}
        throw new Error(errMsg);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${result.fileName.replace(/\.[^/.]+$/, "")}_page_${result.pageNumber}_tables.xlsx`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => { document.body.removeChild(link); window.URL.revokeObjectURL(url); }, 100);
    } catch (error) {
      console.error('Export failed:', error);
      alert(`Export failed: ${error.message}`);
    } finally {
      setExportStatus('idle');
    }
  };

  const handleExportSingleExcel = async (tableIndex) => {
    const sessionId = result.session_id || localStorage.getItem('ocr_session_id') || localStorage.getItem('session_id');
    if (!sessionId) { alert("Missing session ID."); return; }
    if (!result.pageNumber) { alert("Missing page number."); return; }
    localStorage.setItem('ocr_session_id', sessionId);
    try {
      const baseUrl = process.env.REACT_APP_OCR_API_URL?.replace('/upload/', '') || `http://${window.location.hostname}:8000`;
      const response = await fetch(`${baseUrl}/export-table/${sessionId}/${result.pageNumber}?table_index=${tableIndex}`);
      if (!response.ok) {
        let errMsg = `Export failed (HTTP ${response.status})`;
        try { const errData = await response.json(); errMsg = errData.error || errMsg; } catch (_) {}
        throw new Error(errMsg);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${result.fileName.replace(/\.[^/.]+$/, "")}_page_${result.pageNumber}_table_${tableIndex + 1}.xlsx`;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => { document.body.removeChild(link); window.URL.revokeObjectURL(url); }, 100);
    } catch (error) {
      console.error('Export failed:', error);
      alert(`Export failed: ${error.message}`);
    }
  };

  // Safely wraps naked <tr> elements in a <table> tag, without affecting existing tables.
  const wrapNakedTrs = (htmlStr, tableClass) => {
    if (!htmlStr) return '';
    // Split text by complete table blocks so we don't accidentally match <tr> inside them
    const parts = htmlStr.split(/(<table[\s\S]*?<\/table>)/i);
    // Regex matches one or more <tr> elements (and optional tbody wrappers)
    const trRegex = /(?:[ \t\r\n]*(?:<tbody[^>]*>)?(?:[ \t\r\n]*<tr[^>]*>[\s\S]*?<\/tr>[ \t\r\n]*)+(?:<\/tbody>)?[ \t\r\n]*)+/gi;

    return parts.map(part => {
      if (/^<table/i.test(part)) return part; // Already a table, leave it exactly as is
      return part.replace(trRegex, (match) => {
        return `\n<table class="${tableClass}">\n${match.trim()}\n</table>\n`;
      });
    }).join('');
  };

  const prepareEditableHtml = (text) => {
    let processed = (text || '').replace(/\*TABLE\*/gi, '');
    return wrapNakedTrs(processed, 'dataframe table table-hover table-bordered ocr-dataframe');
  };

  const renderContent = (text) => {
    if (!text) return null;
    let processedText = (text || '').replace(/\*TABLE\*/gi, '');
    processedText = wrapNakedTrs(processedText, 'dataframe table table-hover table-striped table-bordered ocr-dataframe');

    const parts = processedText.split(/(<table[\s\S]*?<\/table>)/i);
    let tableCounter = 0;

    return parts.map((part, index) => {
      if (/^<table/i.test(part)) {
        const currentTableIndex = tableCounter++;
        return (
          <div key={index} className="pr-table-block">
            <div className="pr-table-bar">
              <span className="pr-table-label">Table {currentTableIndex + 1}</span>
              <button onClick={() => handleExportSingleExcel(currentTableIndex)} className="btn btn--ghost btn--xs">
                <Download size={12} /> Export Table to Excel
              </button>
            </div>
            <div className="pr-table-wrap" dangerouslySetInnerHTML={{ __html: part }} />
          </div>
        );
      }
      if (!part.trim()) return null;
      const isHtml = /<\/?[a-z][\s\S]*>/i.test(part);
      if (isHtml) {
        return <div key={index} className="pr-html" dangerouslySetInnerHTML={{ __html: part }} />;
      }
      return <pre key={index} className="pr-pre">{part}</pre>;
    });
  };

  // --- Pan state for dragging the original image ---
  const imgContainerRef = useRef(null);
  const [isPanning, setIsPanning] = useState(false);

  const handleMouseDown = (e) => {
    if (zoomLevel <= 1) return;
    setIsPanning(true);
    e.preventDefault();
  };
  const handleMouseMove = (e) => {
    if (!isPanning || !imgContainerRef.current) return;
    imgContainerRef.current.scrollLeft -= e.movementX;
    imgContainerRef.current.scrollTop -= e.movementY;
  };
  const handleMouseUp = () => setIsPanning(false);

  // --- RENDER: EDIT MODE (fullscreen overlay) ---
  if (isEditing) {
    return ReactDOM.createPortal(
      <div className="pr-edit">
        {/* Header */}
        <div className="pr-edit-head">
          <div className="pr-edit-head-info">
            <h4>Page {result.pageNumber}</h4>
            <span className="pr-edit-file">{result.fileName}</span>
            <span className="pr-edit-badge">Edit Mode</span>
          </div>
          <div className="pr-edit-actions">
            <button onClick={handleCopy} className={`action-btn copy-btn ${copyStatus}`} disabled={copyStatus === 'copying' || !result.extractedText}>
              {copyStatus === 'copied' ? <CheckCircle size={14} /> : <Copy size={14} />}
              {copyStatus === 'idle' && 'Copy'}
              {copyStatus === 'copying' && 'Copying...'}
              {copyStatus === 'copied' && 'Copied!'}
            </button>
            <button onClick={handleSaveText} className="action-btn btn btn--invert" disabled={saveStatus === 'saving'}>
              <Save size={14} />
              {saveStatus === 'saving' ? 'Saving...' : 'Save Changes'}
            </button>
            <button onClick={() => { setIsEditing(false); setEditedText(result.extractedText); setZoomLevel(1); }} className="action-btn">
              <X size={14} /> Cancel
            </button>
            <button onClick={handleDownload} className="action-btn download-btn" disabled={!result.extractedText || result.extractedText.trim() === ''}>
              <Download size={14} /> Download
            </button>
          </div>
        </div>

        {/* Side-by-side body */}
        <div className="pr-edit-body">
          {/* LEFT: Original PDF with zoom + pan */}
          <div className="pr-pane">
            <div className="pr-pane-head">
              <span>Original Document</span>
              <div className="pr-zoom">
                <button onClick={handleZoomOut} title="Zoom Out" className="pr-zoom-btn"><ZoomOut size={15} /></button>
                <span onClick={handleZoomReset} title="Reset zoom" className="pr-zoom-val">{Math.round(zoomLevel * 100)}%</span>
                <button onClick={handleZoomIn} title="Zoom In" className="pr-zoom-btn"><ZoomIn size={15} /></button>
                {zoomLevel > 1 && <span className="pr-zoom-hint">Drag to pan</span>}
              </div>
            </div>
            <div
              ref={imgContainerRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className={`pr-canvas ${zoomLevel > 1 ? 'is-zoomed' : ''} ${isPanning ? 'is-panning' : ''}`}
            >
              {result.preview ? (
                <img
                  src={result.preview}
                  alt={`Page ${result.pageNumber} preview`}
                  draggable={false}
                  style={{ '--pr-zoom': zoomLevel }}
                />
              ) : (
                <div className="pr-noprev">
                  <div className="pr-noprev-inner">
                    <div className="pr-noprev-glyph" />
                    <div>No Preview Available</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Editable content */}
          <div className="pr-pane">
            <div className="pr-pane-head">
              <span>Editable Content</span>
              <span className="pr-stats">
                {result.extractedText ? result.extractedText.split('\n').length : 0} lines | {result.extractedText ? result.extractedText.trim().split(/\s+/).filter(w => w.length > 0).length : 0} words
              </span>
            </div>
            <div ref={textToCopyRef} className="pr-editor-shell">
              <div
                contentEditable
                suppressContentEditableWarning
                ref={editorRef}
                dangerouslySetInnerHTML={{ __html: prepareEditableHtml(editedText) }}
                className="pr-editor"
              />
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  // --- VIEW MODE (original layout) ---
  return (
    <div className={`page-result ${isLatest ? 'latest-page' : ''}`}>
      <div className="page-header">
        <div className="page-info">
          <h4>Page {result.pageNumber}</h4>
          <span className="file-name">{result.fileName}</span>
          {result.tokenCount > 0 && (
            <span className="token-count">{result.tokenCount} words processed</span>
          )}
          {result.confidence != null && (
            <span className="pr-confidence">
              Confidence: {(result.confidence * 100).toFixed(1)}%
            </span>
          )}
          {result.pageType && (
            <span className="page-type">{result.pageType}</span>
          )}
        </div>

        <div className="page-actions">
          <button onClick={handleCopy} className={`action-btn copy-btn ${copyStatus}`} title="Copy text" disabled={copyStatus === 'copying' || !result.extractedText || result.extractedText.trim() === ""}>
            {copyStatus === 'copied' ? <CheckCircle size={14} /> : <Copy size={14} />}
            {copyStatus === 'idle' && 'Copy'}
            {copyStatus === 'copying' && 'Copying...'}
            {copyStatus === 'copied' && 'Copied!'}
          </button>

          <button onClick={() => setIsEditing(true)} className="action-btn" title="Edit text">
            <Edit2 size={14} /> Edit
          </button>

          {(result.has_table || (result.extractedText && (result.extractedText.includes('<tr>') || result.extractedText.includes('<table')))) && (
            <button onClick={handleExportExcel} className={`action-btn export-btn ${exportStatus}`} title="Export tables to Excel" disabled={exportStatus === 'exporting'}>
              <Download size={14} />
              {exportStatus === 'idle' && 'Export Excel'}
              {exportStatus === 'exporting' && 'Exporting...'}
            </button>
          )}

          <button onClick={handleDownload} className="action-btn download-btn" title="Download text file" disabled={!result.extractedText || result.extractedText.trim() === ""}>
            <Download size={14} /> Download
          </button>
        </div>
      </div>

      <div className="page-content">
        {result.error ? (
          <div className="error-content" role="alert">
            <span className="error-icon" aria-hidden="true" />
            <span>Error: {result.error}</span>
          </div>
        ) : (
          <div className="page-content-grid">
            <div className="page-preview-container">
              {result.preview ? (
                <img src={result.preview} alt={`Page ${result.pageNumber} preview`} className="page-preview-image" loading="lazy" />
              ) : (
                <div className="no-preview-placeholder">
                  <div className="placeholder-icon" aria-hidden="true" />
                  <div className="placeholder-text">
                    <div>No Preview Available</div>
                    <div className="placeholder-filename">Image processing...</div>
                  </div>
                </div>
              )}
            </div>

            <div className="extracted-content">
              <div className="text-header">
                <h5>Extracted Content</h5>
                <div className="text-stats">
                  {result.extractedText ? result.extractedText.split('\n').length : 0} lines | {result.extractedText ? result.extractedText.trim().split(/\s+/).filter(word => word.length > 0).length : 0} words
                </div>
              </div>
              <div className="extracted-text-container pr-text-box" ref={textToCopyRef}>
                {renderContent(result.extractedText)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PageResult;
