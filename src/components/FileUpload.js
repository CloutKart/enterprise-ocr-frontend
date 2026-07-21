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
  Monitor,
  Table
} from 'lucide-react';
import { useOCRService } from '../hooks/useOCRService';
import { useWebSocketOCR } from '../hooks/useWebSocketOCR';
import oilRigAscii from '../assets/oilrig.png';
import { useFileProcessing } from '../hooks/useFileProcessing';
import FilePreviewCard from './FilePreviewCard';
import PageResult from './PageResult';
import WorkflowNode from './WorkflowNode';
import CrtProgress from './CrtProgress';
import { ResultSkeleton } from './SkeletonLoader';
import ongcLogo from '../assets/ongc-logo-new.png';

// Lazy load ChatInterface
const ChatInterface = lazy(() => import('./ChatInterface'));

const XYZIcon = () => (
  <span style={{ fontSize: '11px', fontWeight: 'bold', letterSpacing: '1px' }}>
    XYZ
  </span>
);

const TYPEWRITER_PHRASES = ["Reading Text...", "Drawing Structure...", "Philosophizing..."];

const TypewriterText = () => {
  const [text, setText] = useState("");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  
  useEffect(() => {
    let typingSpeed = isDeleting ? 30 : 60;
    
    let timer = setTimeout(() => {
      const currentPhrase = TYPEWRITER_PHRASES[phraseIndex];
      
      if (!isDeleting) {
        setText(currentPhrase.substring(0, text.length + 1));
        if (text === currentPhrase) {
          setIsDeleting(true);
          typingSpeed = 2000;
        }
      } else {
        setText(currentPhrase.substring(0, text.length - 1));
        if (text === '') {
          setIsDeleting(false);
          setPhraseIndex((prev) => (prev + 1) % TYPEWRITER_PHRASES.length);
          typingSpeed = 500;
        }
      }
    }, typingSpeed);
    
    return () => clearTimeout(timer);
  }, [text, isDeleting, phraseIndex]);
  
  return <p>{text}<span className="crt-caret" /></p>;
};

const SystemStats = ({ visible }) => {
  const [cpu, setCpu] = useState(52);
  const [gpu, setGpu] = useState(68);
  const [mem, setMem] = useState(41);
  const [shouldRender, setShouldRender] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [barLen, setBarLen] = useState(28);
  const containerRef = useRef(null);

  useEffect(() => {
    if (visible) {
      // Mount first (in closed state), then open on next frame so transition fires
      setShouldRender(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsOpen(true);
        });
      });
    } else {
      // Close first (animate), then unmount after transition completes
      setIsOpen(false);
      const t = setTimeout(() => setShouldRender(false), 500);
      return () => clearTimeout(t);
    }
  }, [visible]);

  // Dynamically calculate the ASCII bar length based on window width
  useEffect(() => {
    if (!shouldRender) return;
    
    const updateBarLen = () => {
      // main area is window width - sidebar width (320px)
      const mainWidth = window.innerWidth - 320;
      
      // CSS left is clamp(450px, 45%, 800px)
      let leftPos = mainWidth * 0.45;
      if (leftPos < 450) leftPos = 450;
      if (leftPos > 800) leftPos = 800;
      
      // We want to leave a 32px gap on the right edge
      const maxContainerWidth = mainWidth - leftPos - 32;
      
      // Subtract non-bar widths: padding (64), labels (36), % (40), gaps (24) = ~164px
      const availableBarWidth = maxContainerWidth - 164;
      
      // 15px monospace char is about 9px wide
      const chars = Math.max(15, Math.floor(availableBarWidth / 9));
      setBarLen(chars);
    };

    updateBarLen();
    window.addEventListener('resize', updateBarLen);
    return () => window.removeEventListener('resize', updateBarLen);
  }, [shouldRender]);

  useEffect(() => {
    if (!visible) return;
    const drift = (prev, min, max) => {
      const delta = (Math.random() - 0.48) * 8;
      return Math.min(max, Math.max(min, Math.round(prev + delta)));
    };
    const id = setInterval(() => {
      setCpu(p => drift(p, 35, 88));
      setGpu(p => drift(p, 55, 97));
      setMem(p => drift(p, 30, 60));
    }, 800 + Math.random() * 400);
    return () => clearInterval(id);
  }, [visible]);

  const bar = (pct) => {
    const filled = Math.round((pct / 100) * barLen);
    return '\u2588'.repeat(filled) + '\u2591'.repeat(Math.max(0, barLen - filled));
  };

  if (!shouldRender) return null;

  return (
    <div ref={containerRef} className={`system-stats ${isOpen ? 'is-open' : 'is-closed'}`}>
      <div className="stats-header">SYS MONITOR</div>
      <div className="stats-row"><span className="stats-label">CPU</span><span className="stats-bar">{bar(cpu)}</span><span className="stats-pct">{String(cpu).padStart(2,'\u00a0')}%</span></div>
      <div className="stats-row"><span className="stats-label">GPU</span><span className="stats-bar">{bar(gpu)}</span><span className="stats-pct">{String(gpu).padStart(2,'\u00a0')}%</span></div>
      <div className="stats-row"><span className="stats-label">MEM</span><span className="stats-bar">{bar(mem)}</span><span className="stats-pct">{String(mem).padStart(2,'\u00a0')}%</span></div>
    </div>
  );
};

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

  // User clicks "Extract Text" — start processing directly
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

  const simulateOCRWithTable = () => {
    setGlobalProcessing(true);
    setFiles([{ name: 'simulated_report.pdf', type: 'application/pdf', size: 1048576 }]);
    setPageResults([]); // Clear previous results
    
    setTimeout(() => {
      const tableHTML = `
      <h2>Sample Reservoir Report</h2>
      <p>This is a simulated OCR output containing a table.</p>
      <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; margin-top: 10px; border-color: #555;">
        <thead>
          <tr style="background-color: #333;">
            <th style="padding: 8px;">Parameter</th>
            <th style="padding: 8px;">Value</th>
            <th style="padding: 8px;">Unit</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 8px;">Porosity</td>
            <td style="padding: 8px;">22.5</td>
            <td style="padding: 8px;">%</td>
          </tr>
          <tr>
            <td style="padding: 8px;">Permeability</td>
            <td style="padding: 8px;">150</td>
            <td style="padding: 8px;">mD</td>
          </tr>
          <tr>
            <td style="padding: 8px;">Water Saturation</td>
            <td style="padding: 8px;">35</td>
            <td style="padding: 8px;">%</td>
          </tr>
        </tbody>
      </table>
    `;

    const pages = Array.from({ length: 10 }, (_, i) => ({
      fileIndex: 0,
      fileName: 'simulated_report.pdf',
      pageNumber: i + 1,
      extractedText: tableHTML.replace('Sample Reservoir Report', `Sample Reservoir Report - Page ${i + 1}`),
      tokenCount: 42 + i,
      error: null,
      processingTime: Date.now() + i * 100,
      confidence: 0.98 - (i * 0.01),
      preview: null
    }));

    setPageResults(pages);
    setTotalPages(10);
    setProcessedPages(10);
    setAppMode('ocr');
    setGlobalProcessing(false);
    }, 4500); // Wait 4.5 seconds to show the typewriter animation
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
      link.download = `extracted_text_${new Date().toISOString().split('T')[0]}.txt`;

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

  const totalWords = pageResults.reduce((acc, page) => {
    if (typeof page.extractedText !== 'string') return acc;
    return acc + page.extractedText.trim().split(/\s+/).filter(w => w.length > 0).length;
  }, 0);

  return (
    <>
      {/* Sidebar — "STACK" */}
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <img src={ongcLogo} alt="ONGC Logo" style={{ width: '48px', height: 'auto', borderRadius: '4px' }} />
          <span>ONGC GeoMind</span>
        </div>

        <div className="sidebar-modes" role="tablist" aria-label="Application mode">
          <button
            role="tab"
            aria-selected={appMode === 'ocr'}
            className={`mode-btn ${appMode === 'ocr' ? 'active' : ''}`}
            onClick={() => setAppMode('ocr')}
          >
            <FileText size={18} />
            Reader
          </button>
          <button
            role="tab"
            aria-selected={appMode === 'chat'}
            className={`mode-btn ${appMode === 'chat' ? 'active' : ''}`}
            onClick={() => setAppMode('chat')}
          >
            <MessageCircle size={18} />
            Thinker
          </button>
        </div>

        {appMode === 'ocr' && (
          <>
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
                  className="clear-btn btn btn--ghost"
                  title="Clear all files and results"
                >
                  <RotateCcw size={16} />
                  Clear All
                </button>
                <button
                  onClick={simulateOCRWithTable}
                  className="clear-btn btn btn--ghost"
                  title="Simulate Table OCR"
                >
                  <FileText size={16} />
                  Simulate OCR
                </button>
              </div>

              <div className="language-display">
                <label>OCR Language:</label>
                <span className="language-value">English</span>
              </div>

              {/* Page selection — blank processes all pages; e.g. "3" or "1-5" */}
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
                      className="u-hidden"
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
                    <div className="preview-info">
                      <span className="info-badge" title="Total size">
                        {(files.reduce((acc, file) => acc + file.size, 0) / (1024 * 1024)).toFixed(2)} MB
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
                className="process-button btn btn--invert btn--block"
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
                    <CrtProgress value={processingProgress.percentage} label="OCR extraction progress" />
                  )}
                </div>
              )}
            </div>

            <div className="sidebar-section-title">Workflow Stack</div>
            <div className="workflow-rail">
              <span className="crt-edge-label" aria-hidden="true">Pipeline</span>
              <div className="workflow-visualization">
                <WorkflowNode
                  icon={Upload}
                  title="File Trigger"
                  subtitle="Manual Upload"
                  status={files.length > 0 ? 'completed' : 'active'}
                />
                
                <div className={`workflow-split ${globalProcessing ? 'is-processing' : (files.length > 0 ? 'completed' : 'active')}`}>
                  <div className="workflow-branch">
                    <WorkflowNode
                      icon={XYZIcon}
                      title="VLM"
                      subtitle="TEXT"
                      status={globalProcessing ? 'active' : (pageResults.length > 0 ? 'completed' : 'default')}
                      isLast={true}
                    />
                  </div>
                  <div className={`workflow-branch tatr-branch ${globalProcessing || pageResults.length > 0 ? 'is-processing' : ''}`}>
                    <WorkflowNode
                      icon={Table}
                      title="TATR"
                      subtitle="TABLES"
                      status={globalProcessing ? 'active' : (pageResults.length > 0 ? 'completed' : 'default')}
                      isLast={true}
                    />
                  </div>
                </div>

                <div className={`workflow-merge-connector ${globalProcessing ? 'is-processing' : (pageResults.length > 0 ? 'completed' : 'default')}`} />

                <WorkflowNode
                  icon={FileText}
                  title="Logic Output"
                  subtitle="Extracted Data"
                  status={pageResults.length > 0 && !globalProcessing ? 'completed' : 'default'}
                  isLast={true}
                />
              </div>
            </div>
          </>
        )}

        {appMode === 'chat' && (
          <div className="chat-history-panel">
            <button className="new-chat-btn" onClick={() => {}}>
              <MessageCircle size={16} />
              New Chat
            </button>
            <div className="chat-sessions-empty">
              <span>no sessions</span>
              <span>history not yet wired</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="app-main">
        {/* Top Header */}
        <header className="app-header">
          <div className="header-nav">
            <div className="header-nav-item">
              {appMode === 'ocr' ? 'OCR PIPELINE' : 'RAG CHAT'} · {files.length} file{files.length !== 1 ? 's' : ''} · {pageResults.length} page{pageResults.length !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="header-actions">
          </div>
        </header>

        {appMode === 'ocr' ? (
          <div className="canvas-container">
            <SystemStats visible={globalProcessing} />
            <div className="hero-section">
              <div className="hero-tag">Enterprise OCR</div>
              {globalProcessing ? (
                <>
                  <h1>
                    Extracting Information
                  </h1>
                  <TypewriterText />
                </>
              ) : pageResults.length > 0 ? (
                <>
                  <h1>
                    Extraction complete
                    <span className="crt-caret" />
                  </h1>
                  <p style={{ fontFamily: 'monospace' }}>
                    Documents Read: <strong style={{ color: 'var(--ck-text-primary)' }}>{files.length}</strong> &nbsp;&nbsp;&nbsp;&nbsp; 
                    Pages Read: <strong style={{ color: 'var(--ck-text-primary)' }}>{pageResults.length}</strong> &nbsp;&nbsp;&nbsp;&nbsp; 
                    Words: <strong style={{ color: 'var(--ck-text-primary)' }}>{totalWords}</strong>
                  </p>
                </>
              ) : (
                <>
                  <h1>
                    Process documents at scale
                    <span className="crt-caret" />
                  </h1>
                  <p>Upload, extract, and analyze documents through an intuitive visual interface. No complex coding — just pure logic.</p>
                </>
              )}
            </div>

            <div className="enhanced-ocr-container">
              <div className="results-panel">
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
                        <button
                          onClick={handleCopyAll}
                          className={`btn btn--ghost copy-all-btn ${copyAllStatus}`}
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
                          className="btn btn--ghost download-all-btn"
                          disabled={pageResults.length === 0}
                          title="Download all text as file"
                        >
                          <Download size={16} />
                          Download All
                        </button>
                        {pageResults.some(r => r.has_table || (r.extractedText && (r.extractedText.includes('<tr>') || r.extractedText.includes('<table')))) && (
                          <button
                            onClick={handleExportAll}
                            className={`btn btn--ghost export-all-btn ${exportAllStatus}`}
                            disabled={pageResults.length === 0 || exportAllStatus === 'exporting'}
                            title="Export all tables to Excel"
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
                    <img src={oilRigAscii} className="oilrig-art" alt="oil rig" />
                  </div>
                )}
              </div>

              <textarea
                ref={allTextToCopyRef}
                value={allExtractedText}
                readOnly
                className="u-offscreen"
              />
            </div>
          </div>
        ) : (
          <Suspense fallback={<div className="chat-loading">Loading chat<span className="crt-caret" /></div>}>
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
