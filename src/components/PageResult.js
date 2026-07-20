import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Copy, Download, CheckCircle, Edit2, Save, ZoomIn, ZoomOut, X } from 'lucide-react';
import './style.css';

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
          <div key={index} className="table-block-container" style={{ margin: '20px 0', position: 'relative' }}>
            <div className="table-action-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderBottom: 'none', padding: '8px 12px', borderTopLeftRadius: '6px', borderTopRightRadius: '6px' }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Table {currentTableIndex + 1}</span>
              <button onClick={() => handleExportSingleExcel(currentTableIndex)} className="action-btn export-btn" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#10b981', color: '#ffffff', border: 'none', borderRadius: '4px', padding: '6px 12px', fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}>
                <Download size={12} /> Export Table to Excel
              </button>
            </div>
            <div className="html-table-wrapper table-responsive ocr-table-container" style={{ borderTopLeftRadius: '0px', borderTopRightRadius: '0px', border: '1px solid #e2e8f0', marginTop: 0 }} dangerouslySetInnerHTML={{ __html: part }} />
          </div>
        );
      }
      if (!part.trim()) return null;
      const isHtml = /<\/?[a-z][\s\S]*>/i.test(part);
      if (isHtml) {
        return (
          <div key={index} className="html-text-wrapper" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', fontSize: '15px', lineHeight: '1.7', color: 'var(--text-primary)', margin: '12px 0', padding: 0 }} dangerouslySetInnerHTML={{ __html: part }} />
        );
      } else {
        return (
          <pre key={index} style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', fontSize: '15px', lineHeight: '1.7', color: 'var(--text-primary)', margin: '12px 0', padding: 0, background: 'none', border: 'none' }}>
            {part}
          </pre>
        );
      }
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
  // --- RENDER: EDIT MODE (fullscreen overlay) ---
  if (isEditing) {
    return ReactDOM.createPortal(
      <div className="page-result editing-mode dark-mode-overrides" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 24px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-primary)', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '16px' }}>Page {result.pageNumber}</h4>
            <span style={{ fontSize: '13px', color: '#64748b' }}>{result.fileName}</span>
            <span style={{ fontSize: '12px', padding: '3px 10px', borderRadius: '12px', background: 'var(--border-color)', color: 'var(--text-primary)', fontWeight: '600' }}>✏️ Edit Mode</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button onClick={handleCopy} className={`action-btn copy-btn ${copyStatus}`} disabled={copyStatus === 'copying' || !result.extractedText}>
              {copyStatus === 'copied' ? <CheckCircle size={14} /> : <Copy size={14} />}
              {copyStatus === 'idle' && 'Copy'}
              {copyStatus === 'copying' && 'Copying...'}
              {copyStatus === 'copied' && 'Copied!'}
            </button>
            <button onClick={handleSaveText} className="action-btn" disabled={saveStatus === 'saving'} style={{ background: 'var(--text-primary)', color: 'var(--bg-primary)', border: 'none', gap: '4px' }}>
              <Save size={14} />
              {saveStatus === 'saving' ? 'Saving...' : 'Save Changes'}
            </button>
            <button onClick={() => { setIsEditing(false); setEditedText(result.extractedText); setZoomLevel(1); }} className="action-btn" style={{ gap: '4px', background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
              <X size={14} /> Cancel
            </button>
            <button onClick={handleDownload} className="action-btn download-btn" disabled={!result.extractedText || result.extractedText.trim() === ''}>
              <Download size={14} /> Download
            </button>
          </div>
        </div>

        {/* Side-by-side body */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', flex: 1, overflow: 'hidden' }}>
          {/* LEFT: Original PDF with zoom + pan */}
          <div style={{ borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>Original Document</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button onClick={handleZoomOut} title="Zoom Out" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-primary)', cursor: 'pointer', color: 'var(--text-primary)' }}><ZoomOut size={15} /></button>
                <span onClick={handleZoomReset} title="Reset zoom" style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', minWidth: '48px', textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}>{Math.round(zoomLevel * 100)}%</span>
                <button onClick={handleZoomIn} title="Zoom In" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-primary)', cursor: 'pointer', color: 'var(--text-primary)' }}><ZoomIn size={15} /></button>
                {zoomLevel > 1 && <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: '4px' }}>Drag to pan</span>}
              </div>
            </div>
            <div
              ref={imgContainerRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{ flex: 1, overflow: 'auto', background: 'var(--bg-primary)', cursor: zoomLevel > 1 ? (isPanning ? 'grabbing' : 'grab') : 'default', userSelect: 'none' }}
            >
              {result.preview ? (
                <img src={result.preview} alt={`Page ${result.pageNumber} preview`} draggable={false} style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left', transition: isPanning ? 'none' : 'transform 0.2s ease', display: 'block', width: '100%', imageRendering: 'auto' }} />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
                  <div style={{ textAlign: 'center' }}><div style={{ fontSize: '48px', marginBottom: '12px' }}>📄</div><div>No Preview Available</div></div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Editable content */}
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 16px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>Editable Content</span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {result.extractedText ? result.extractedText.split('\n').length : 0} lines | {result.extractedText ? result.extractedText.trim().split(/\s+/).filter(w => w.length > 0).length : 0} words
              </span>
            </div>
            <div ref={textToCopyRef} style={{ flex: 1, padding: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div
                contentEditable
                suppressContentEditableWarning
                ref={editorRef}
                dangerouslySetInnerHTML={{ __html: prepareEditableHtml(editedText) }}
                style={{ width: '100%', flexShrink: 1, overflow: 'auto', padding: '20px', border: '1px solid var(--border-color)', borderRadius: '8px', outline: 'none', backgroundColor: 'transparent', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', fontSize: '15px', lineHeight: '1.7', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', wordWrap: 'break-word', textAlign: 'left', boxSizing: 'border-box' }}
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
            <span className="confidence-score" style={{ marginLeft: '10px', fontSize: '13px', padding: '2px 6px', borderRadius: '4px', background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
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

          <button onClick={() => setIsEditing(true)} className="action-btn" title="Edit text" style={{ gap: '4px' }}>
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
            <span className="error-icon">⚠️</span>
            <span>Error: {result.error}</span>
          </div>
        ) : (
          <div className="page-content-grid">
            <div className="page-preview-container">
              {result.preview ? (
                <img src={result.preview} alt={`Page ${result.pageNumber} preview`} className="page-preview-image" loading="lazy" />
              ) : (
                <div className="no-preview-placeholder">
                  <div className="placeholder-icon">📄</div>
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
              <div className="extracted-text-container" ref={textToCopyRef} style={{ padding: '20px', backgroundColor: '#ffffff', border: '1px solid #d0d0d0', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)', overflowY: 'auto', maxHeight: '700px', width: '100%', boxSizing: 'border-box' }}>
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