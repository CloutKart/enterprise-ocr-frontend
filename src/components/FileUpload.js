import React, { useState, useEffect, useCallback, lazy, Suspense, useRef } from 'react';
import {
  Upload,
  FileText,
  Loader2,
  Eye,
  Clock,
  MessageCircle,
  RotateCcw,
  Copy,
  Download,
  Zap,
  LayoutGrid,
  Settings,
  User
} from 'lucide-react';
import { useOCRService } from '../hooks/useOCRService';
import { useWebSocketOCR } from '../hooks/useWebSocketOCR';
import { useFileProcessing } from '../hooks/useFileProcessing';
import FilePreviewCard from './FilePreviewCard';
import PageResult from './PageResult';
import WorkflowNode from './WorkflowNode';
import './FileUpload.css';
import './style.css';

// Lazy load ChatInterface
const ChatInterface = lazy(() => import('./ChatInterface'));

const FileUpload = ({ onOCRComplete }) => {
  const {
    files,
    setFiles,
    currentProcessing,
    setCurrentProcessing,
    pageResults,
    setPageResults,
    processingProgress,
    globalProcessing,
    setGlobalProcessing,
    processingStage,
    setProcessingStage,
    totalPages,
    setTotalPages,
    processedPages,
    setProcessedPages,
    resetProcessing,
    updateProgress
  } = useFileProcessing();

  const apiUrl = process.env.REACT_APP_OCR_API_URL || `http://${window.location.hostname}:8000/upload/`;
  const wsUrl = process.env.REACT_APP_OCR_WS_URL || `ws://${window.location.hostname}:8000/ws/upload/`;
  const { processFile } = useOCRService(apiUrl);
  const { processFileStream, isProcessing: wsProcessing } = useWebSocketOCR(wsUrl);

  const [appMode, setAppMode] = useState('ocr');
  const [allExtractedText, setAllExtractedText] = useState('');
  const [currentFileName, setCurrentFileName] = useState('');
  const [useRealTimeProcessing, setUseRealTimeProcessing] = useState(true);
  const [modelMode, setModelMode] = useState('single');
  const [pageSelection, setPageSelection] = useState('');  // e.g. "3" or "1-5"; blank = all pages

  // State for copy feedback
  const [copyAllStatus, setCopyAllStatus] = useState('idle'); // 'idle', 'copying', 'copied'
  const [exportAllStatus, setExportAllStatus] = useState('idle'); // 'idle', 'exporting'
  const allTextToCopyRef = useRef(null);

  // Update extracted text for chat when results change
  useEffect(() => {
    const combinedText = pageResults
      .filter(result => !result.error && result.extractedText)
      .map(result => `Page ${result.pageNumber} (${result.fileName}):\n${result.extractedText}`)
      .join('\n\n---\n\n');
    setAllExtractedText(combinedText);

    // Trigger parent callback when results are updated and processing is complete
    if (combinedText && !globalProcessing && pageResults.length > 0 && onOCRComplete) {
      const latestFileName = pageResults[pageResults.length - 1]?.fileName || currentFileName;
      console.log('[FileUpload] Triggering onOCRComplete with:', {
        resultsCount: pageResults.length,
        fileName: latestFileName,
        textLength: combinedText.length
      });
      onOCRComplete(pageResults, latestFileName);
    }
  }, [pageResults, globalProcessing, onOCRComplete, currentFileName]);


  // Handle file selection
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
    setPageResults([]);
    setCurrentProcessing(null);
    setAllExtractedText('');
    setCurrentFileName('');
    setAppMode('ocr');
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.target.files || e.dataTransfer.files);
    setFiles(droppedFiles);
    setPageResults([]);
    setCurrentProcessing(null);
    setAllExtractedText('');
    setCurrentFileName('');
    setAppMode('ocr');
  }, [setFiles, setPageResults, setCurrentProcessing]);

  const handleDragOver = (e) => e.preventDefault();

  // User clicks "Extract Text" â start processing directly
  const handleUpload = async () => {
    if (files.length === 0) return;
    await runProcessing();
  };

  // Core processing loop
  const runProcessing = async () => {
    setGlobalProcessing(true);
    setPageResults([]);
    setAppMode('ocr');

    try {
      for (const [fileIndex, file] of files.entries()) {
        setCurrentFileName(file.name);
        setCurrentProcessing({ fileIndex, fileName: file.name });
        setProcessingStage('processing');

        const isPDF = file.type === 'application/pdf';

        if (isPDF && useRealTimeProcessing) {
          try {
            console.log(`[FileUpload] Real-time processing: ${file.name}`);
            await processFileStream(
              file,
              (pageResult) => {
                const processedResult = {
                  fileIndex,
                  fileName: file.name,
                  pageNumber: pageResult.pageNumber,
                  extractedText: pageResult.extractedText || '',
                  tokenCount: pageResult.tokenCount || 0,
                  error: pageResult.error || null,
                  processingTime: Date.now(),
                  confidence: pageResult.confidence || null,
                  preview: pageResult.preview || null,
                  has_table: pageResult.has_table || false,
                  session_id: pageResult.session_id || null
                };
                console.log(`[FileUpload] Streamed page ${pageResult.pageNumber} for ${file.name}`);
                setPageResults(prev => {
                  // Upsert: replace existing entry for same page (pipeline sends updated page_complete)
                  const idx = prev.findIndex(
                    r => r.fileName === processedResult.fileName && r.pageNumber === processedResult.pageNumber
                  );
                  if (idx >= 0) {
                    const updated = [...prev];
                    updated[idx] = processedResult;
                    return updated;
                  }
                  return [...prev, processedResult];
                });
              },
              (progress) => {
                setTotalPages(progress.totalPages);
                setProcessedPages(progress.currentPage);
                updateProgress(progress.percentage, 100);
              },
              modelMode,
              null,
              null,
              pageSelection
            );
          } catch (wsError) {
            console.warn('WebSocket failed, falling back to standard API:', wsError);
            await processWithStandardAPI(file, fileIndex);
          }
        } else {
          await processWithStandardAPI(file, fileIndex);
        }
      }
    } catch (error) {
      console.error('Processing error:', error);
      setPageResults(prev => [...prev, {
        fileIndex: 0,
        fileName: files[0]?.name || 'Unknown',
        pageNumber: 1,
        extractedText: '',
        tokenCount: 0,
        error: `Processing failed: ${error.message}`,
        processingTime: Date.now()
      }]);
    } finally {
      setCurrentProcessing(null);
      setGlobalProcessing(false);
      setProcessingStage('');
    }
  };

  // Standard API processing function
  const processWithStandardAPI = async (file, fileIndex) => {
    const results = await processFile(file, (progress) => {
      updateProgress(progress, 100);
    }, modelMode);

    if (results && results.length > 0) {
      const processedResults = results.map((pageData, pageIndex) => ({
        fileIndex,
        fileName: file.name,
        pageNumber: pageData.pageNumber || pageIndex + 1,
        extractedText: pageData.text || pageData.extractedText || '',
        tokenCount: pageData.tokenCount || (pageData.text || '').split(/\s+/).length,
        error: pageData.error || null,
        processingTime: Date.now(),
        confidence: pageData.confidence || null,
        preview: pageData.preview || null
      }));

      setPageResults(prev => [...prev, ...processedResults]);
      setTotalPages(results.length);
      setProcessedPages(results.length);
    }
  };

  // // Clear all results
  // const handleClearAll = () => {
  //   resetProcessing();
  //   setAllExtractedText('');
  //   setCurrentFileName('');
  //   setShowChat(false);
  //   setCopyAllStatus('idle'); // Reset copy status
  // };
  const handleClearAll = () => {
    // Reset all states in proper order
    setGlobalProcessing(false);  // CRITICAL: Force processing to false
    setFiles([]);                // Clear files
    setPageResults([]);          // Clear results
    setCurrentProcessing(null);  // Clear current processing
    setProcessingStage('');      // Clear stage
    setTotalPages(0);            // Reset page count
    setProcessedPages(0);        // Reset processed count
    resetProcessing();           // Reset other processing states
    setAllExtractedText('');     // Clear extracted text
    setCurrentFileName('');      // Clear filename
    setAppMode('ocr');           // Go back to OCR mode
    setCopyAllStatus('idle');    // Reset copy status
    
    // Force file input reset
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.value = '';
    }
  };
  

  // ENHANCED: Copy all with "Copied!" feedback
  const handleCopyAll = async () => {
    console.log("handleCopyAll called");
    setCopyAllStatus('copying');
    try {
      const textToCopy = allTextToCopyRef.current.value;
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        // Fallback for non-secure contexts
        allTextToCopyRef.current.select();
        document.execCommand('copy');
      }
      
      setCopyAllStatus('copied');
      console.log('All text copied to clipboard');
      
      // Reset status after 2 seconds
      setTimeout(() => {
        setCopyAllStatus('idle');
      }, 2000);
      
    } catch (error) {
      console.error('Failed to copy text:', error);
      alert('Failed to copy all text. Please try again.');
      setCopyAllStatus('idle');
    }
  };

  const handleExportAll = async () => {
    const resultWithSession = pageResults.find(r => r.session_id);
    const sessionId = resultWithSession?.session_id || localStorage.getItem('ocr_session_id') || localStorage.getItem('session_id');
    if (!sessionId) {
      alert("No active session found. Please process a document first.");
      return;
    }
    // Persist so it's always available
    localStorage.setItem('ocr_session_id', sessionId);

    setExportAllStatus('exporting');
    try {
      const baseUrl = process.env.REACT_APP_OCR_API_URL?.replace('/upload/', '') || `http://${window.location.hostname}:8000`;
      const response = await fetch(`${baseUrl}/export-all/${sessionId}`);
      if (!response.ok) {
        let errMsg = `Export all failed (HTTP ${response.status})`;
        try {
          const errData = await response.json();
          errMsg = errData.error || errMsg;
        } catch (_) {}
        throw new Error(errMsg);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${currentFileName.replace(/\.[^/.]+$/, "")}_all_tables.xlsx`;

      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (error) {
      console.error('Export all failed:', error);
      alert(`Export all failed: ${error.message}`);
    } finally {
      setExportAllStatus('idle');
    }
  };

  // // Download all extracted text as text file
  // const handleDownloadAll = () => {
  //   try {
  //     const allText = pageResults
  //       .filter(result => !result.error && result.extractedText)
  //       .map(result => `Page ${result.pageNumber} (${result.fileName}):\n${result.extractedText}`)
  //       .join('\n\n---\n\n');
      
  //     const blob = new Blob([allText], { type: 'text/plain' });
  //     const url = URL.createObjectURL(blob);
  //     const a = document.createElement('a');
  //     a.href = url;
  //     a.download = `extracted_text_${new Date().toISOString().split('T')[0]}.txt`;
  //     document.body.appendChild(a);
  //     a.click();
  //     document.body.removeChild(a);
  //     URL.revokeObjectURL(url);
  //   } catch (error) {
  //     console.error('Failed to download text:', error);
  //   }
  // };
  // ENHANCED: Download all extracted text with better compatibility
const handleDownloadAll = async () => {
  try {
    const allText = pageResults
      .filter(result => !result.error && result.extractedText)
      .map(result => `Page ${result.pageNumber} (${result.fileName}):\n${result.extractedText}`)
      .join('\n\n---\n\n');
    
    if (!allText.trim()) {
      alert('No text to download');
      return;
    }
    
    // Add charset for better compatibility
    const blob = new Blob([allText], { 
      type: 'text/plain;charset=utf-8' 
    });
    
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `extracted_text_${new Date().toISOString ().split('T')[0]}.txt`;
    
    // Important: Append to body for cross-browser/network compatibility
    document.body.appendChild(link);
    link.click();
    
    // Cleanup with small delay for network file systems
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 100);
    
  } catch (error) {
    console.error('Failed to download text:', error);
    alert('Download failed. Please try copying the text instead.');
  }
};


  return (
    <>
      {/* Sidebar - "STACK" */}
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <Zap size={24} color="var(--text-primary)" />
          <span>ONGC GeoMind</span>
        </div>
        
        <div className="sidebar-modes">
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
        
        <div className="dark-mode-overrides" style={{ marginTop: "24px", display: appMode === "ocr" ? "block" : "none" }}>

            <div className="upload-panel">

        <div className="action-controls">
          <div className="processing-options">
            
            <label className="custom-switch-label" title="Toggle between single and dual model mode">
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
            </label>
          </div>
          <button
            onClick={handleClearAll}
            disabled={files.length === 0 && pageResults.length === 0}
            className="clear-btn"
            title="Clear all files and results"
          >
            <RotateCcw size={16} />
            Clear All
          </button>
        </div>

        {/* SINGLE Language Display - Removed duplicate */}
        <div className="language-display">
          <label>OCR Language:</label>
          <span className="language-value">English</span>
        </div>

        {/* Page selection â blank processes all pages; e.g. "3" or "1-5" */}
        <div className="language-display">
          <label>Pages:</label>
          <input
            type="text"
            className="page-selection-input"
            placeholder="all (e.g. 3 or 1-5)"
            value={pageSelection}
            onChange={(e) => setPageSelection(e.target.value)}
            disabled={globalProcessing}
            title='Leave blank to process every page, or enter pages like "3", "1-5", or "2,4,6-8"'
            style={{ flex: 1, marginLeft: 8, padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 14 }}
          />
        </div>

        <div 
          className="modern-dropzone"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <div className="dropzone-content">
            <Upload size={40} className="upload-icon" />
            <h3>Drag & drop your files</h3>
            <p>or</p>
            <label className="file-button">
              Choose Files
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                accept="image/*,application/pdf"
                style={{ display: 'none' }}
              />
            </label>
            <small>Supported: PDF, JPG, PNG, GIF, BMP</small>
          </div>
        </div>

        {files.length > 0 && (
          <div className="preview-container">
            <div className="preview-header">
              <div className="preview-title">
                <h3>Selected Document{files.length !== 1 ? 's' : ''}</h3>
                <span className="file-count">
                  {files.length} file{files.length !== 1 ? 's' : ''} ready for processing
                </span>
              </div>
              {/* REMOVED: Duplicate language info - keeping only file size */}
              <div className="preview-info">
                <span className="info-badge" title="Total size">
                  ð {(files.reduce((acc, file) => acc + file.size, 0) / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
            </div>
            <div className="preview-grid">
              {files.map((file, index) => (
                <FilePreviewCard key={index} file={file} />
              ))}
            </div>
          </div>
        )}

        <button
          className="process-button"
          onClick={handleUpload}
          disabled={files.length === 0 || globalProcessing}
        >
          {globalProcessing ? (
            <>
              <Loader2 size={16} className="spinning" />
              {processingStage === 'uploading' && 'Uploading...'}
              {processingStage === 'processing' && 'Processing with OCR...'}
              {!processingStage && 'Processing...'}
            </>
          ) : (
            <>
              <FileText size={16} />
              Extract Text
            </>
          )}
        </button>

        {currentProcessing && (
          <div className="processing-indicator">
            <div className="processing-header">
              <Clock size={14} />
              <span>Processing: {currentProcessing.fileName}</span>
              {totalPages > 0 && (
                <span className="page-progress">
                  ({processedPages}/{totalPages} pages)
                </span>
              )}
            </div>
            {processingProgress.percentage > 0 && (
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ width: `${processingProgress.percentage}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

              </div>

<div style={{ display: appMode === 'ocr' ? 'block' : 'none' }}>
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
            status={pageResults.length > 0 && !globalProcessing ? 'completed' : 'default'} 
            isLast={true}
          />
        </div>
        </div>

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
      </aside>

      {/* Main Content Area */}
      <main className="app-main">
        {/* Top Header */}
        <header className="app-header">
          <div className="header-nav">
            <div className="header-nav-item">OUR PRODUCT</div>
          </div>
          <div className="header-actions">
          </div>
        </header>

        {appMode === 'ocr' ? (
          <div className="canvas-container">
          <div className="hero-section">
            <div className="hero-tag">Enterprise OCR</div>
            <h1>Process documents at scale</h1>
            <p>Upload, extract, and analyze documents through an intuitive visual interface. No complex coding — just pure logic.</p>
          </div>
          
          <div className="enhanced-ocr-container dark-mode-overrides"><div className="results-panel">
        {pageResults.length > 0 ? (
          <>
            <div className="enhanced-results-header">
              <div className="results-title">
                <h2>Extraction Results</h2>
                <div className="results-summary">
                  {pageResults.length} page{pageResults.length !== 1 ? 's' : ''} processed
                </div>
              </div>
              <div className="bulk-actions">
                {/* ENHANCED: Copy All button with "Copied!" feedback */}
                <button
                  onClick={handleCopyAll}
                  className={`bulk-btn copy-all-btn ${copyAllStatus}`}
                  disabled={pageResults.length === 0 || copyAllStatus === 'copying'}
                  title="Copy all extracted text"
                >
                  <Copy size={16} />
                  {copyAllStatus === 'idle' && 'Copy All'}
                  {copyAllStatus === 'copying' && 'Copying...'}
                  {copyAllStatus === 'copied' && 'Copied!'}
                </button>
                <button
                  onClick={handleDownloadAll}
                  className="bulk-btn download-all-btn"
                  disabled={pageResults.length === 0}
                  title="Download all text as file"
                >
                  <Download size={16} />
                  Download All
                </button>
                {pageResults.some(r => r.has_table || (r.extractedText && (r.extractedText.includes('<tr>') || r.extractedText.includes('<table')))) && (
                  <button
                    onClick={handleExportAll}
                    className={`bulk-btn export-all-btn ${exportAllStatus}`}
                    disabled={pageResults.length === 0 || exportAllStatus === 'exporting'}
                    title="Export all tables to Excel"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#10b981',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '6px 12px',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: 'pointer',
                    }}
                  >
                    <Download size={16} />
                    {exportAllStatus === 'idle' ? 'Export All' : 'Exporting...'}
                  </button>
                )}
              </div>
            </div>
            <div className="pages-container">
              {pageResults.map((result, index) => (
                <PageResult 
                  key={`${result.fileName}-${result.pageNumber}-${index}`} 
                  result={result} 
                  isLatest={index === pageResults.length - 1 && globalProcessing}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="empty-results">
            <Eye size={48} className="empty-icon" />
            <h3>No results yet</h3>
            <p>Upload documents to see extracted text appear here</p>
          </div>
        )}
      </div>

      <textarea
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
      </main>
    </>
  );
};

export default FileUpload;
