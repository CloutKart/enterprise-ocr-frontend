var _jsxFileName = "/home/zengeist/CK/frontend/src/components/FileUpload.js",
  _s = $RefreshSig$();
import React, { useState, useEffect, useCallback, lazy, Suspense, useRef } from 'react';
import { Upload, FileText, Loader2, Eye, Clock, MessageCircle, RotateCcw, Copy, Download } from 'lucide-react';
import { useOCRService } from '../hooks/useOCRService';
import { useWebSocketOCR } from '../hooks/useWebSocketOCR';
import { useFileProcessing } from '../hooks/useFileProcessing';
import FilePreviewCard from './FilePreviewCard';
import PageResult from './PageResult';
import './FileUpload.css';
import './style.css';

// Lazy load ChatInterface
import { jsxDEV as _jsxDEV, Fragment as _Fragment } from "react/jsx-dev-runtime";
const ChatInterface = /*#__PURE__*/lazy(_c = () => import('./ChatInterface'));
_c2 = ChatInterface;
const FileUpload = ({
  onOCRComplete
}) => {
  _s();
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
  const {
    processFile
  } = useOCRService(apiUrl);
  const {
    processFileStream,
    isProcessing: wsProcessing
  } = useWebSocketOCR(wsUrl);
  const [showChat, setShowChat] = useState(false);
  const [allExtractedText, setAllExtractedText] = useState('');
  const [currentFileName, setCurrentFileName] = useState('');
  const [useRealTimeProcessing, setUseRealTimeProcessing] = useState(true);
  const [modelMode, setModelMode] = useState('single');
  const [pageSelection, setPageSelection] = useState(''); // e.g. "3" or "1-5"; blank = all pages

  // State for copy feedback
  const [copyAllStatus, setCopyAllStatus] = useState('idle'); // 'idle', 'copying', 'copied'
  const [exportAllStatus, setExportAllStatus] = useState('idle'); // 'idle', 'exporting'
  const allTextToCopyRef = useRef(null);

  // Update extracted text for chat when results change
  useEffect(() => {
    const combinedText = pageResults.filter(result => !result.error && result.extractedText).map(result => `Page ${result.pageNumber} (${result.fileName}):\n${result.extractedText}`).join('\n\n---\n\n');
    setAllExtractedText(combinedText);

    // Trigger parent callback when results are updated and processing is complete
    if (combinedText && !globalProcessing && pageResults.length > 0 && onOCRComplete) {
      var _pageResults;
      const latestFileName = ((_pageResults = pageResults[pageResults.length - 1]) === null || _pageResults === void 0 ? void 0 : _pageResults.fileName) || currentFileName;
      console.log('[FileUpload] Triggering onOCRComplete with:', {
        resultsCount: pageResults.length,
        fileName: latestFileName,
        textLength: combinedText.length
      });
      onOCRComplete(pageResults, latestFileName);
    }
  }, [pageResults, globalProcessing, onOCRComplete, currentFileName]);

  // Handle file selection
  const handleFileChange = e => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(selectedFiles);
    setPageResults([]);
    setCurrentProcessing(null);
    setAllExtractedText('');
    setCurrentFileName('');
    setShowChat(false);
  };
  const handleDrop = useCallback(e => {
    e.preventDefault();
    const droppedFiles = Array.from(e.target.files || e.dataTransfer.files);
    setFiles(droppedFiles);
    setPageResults([]);
    setCurrentProcessing(null);
    setAllExtractedText('');
    setCurrentFileName('');
    setShowChat(false);
  }, [setFiles, setPageResults, setCurrentProcessing]);
  const handleDragOver = e => e.preventDefault();

  // User clicks "Extract Text" → start processing directly
  const handleUpload = async () => {
    if (files.length === 0) return;
    await runProcessing();
  };

  // Core processing loop
  const runProcessing = async () => {
    setGlobalProcessing(true);
    setPageResults([]);
    setShowChat(false);
    try {
      for (const [fileIndex, file] of files.entries()) {
        setCurrentFileName(file.name);
        setCurrentProcessing({
          fileIndex,
          fileName: file.name
        });
        setProcessingStage('processing');
        const isPDF = file.type === 'application/pdf';
        if (isPDF && useRealTimeProcessing) {
          try {
            console.log(`[FileUpload] Real-time processing: ${file.name}`);
            await processFileStream(file, pageResult => {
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
                const idx = prev.findIndex(r => r.fileName === processedResult.fileName && r.pageNumber === processedResult.pageNumber);
                if (idx >= 0) {
                  const updated = [...prev];
                  updated[idx] = processedResult;
                  return updated;
                }
                return [...prev, processedResult];
              });
            }, progress => {
              setTotalPages(progress.totalPages);
              setProcessedPages(progress.currentPage);
              updateProgress(progress.percentage, 100);
            }, modelMode, null, null, pageSelection);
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
      setPageResults(prev => {
        var _files$;
        return [...prev, {
          fileIndex: 0,
          fileName: ((_files$ = files[0]) === null || _files$ === void 0 ? void 0 : _files$.name) || 'Unknown',
          pageNumber: 1,
          extractedText: '',
          tokenCount: 0,
          error: `Processing failed: ${error.message}`,
          processingTime: Date.now()
        }];
      });
    } finally {
      setCurrentProcessing(null);
      setGlobalProcessing(false);
      setProcessingStage('');
    }
  };

  // Standard API processing function
  const processWithStandardAPI = async (file, fileIndex) => {
    const results = await processFile(file, progress => {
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
    setGlobalProcessing(false); // CRITICAL: Force processing to false
    setFiles([]); // Clear files
    setPageResults([]); // Clear results
    setCurrentProcessing(null); // Clear current processing
    setProcessingStage(''); // Clear stage
    setTotalPages(0); // Reset page count
    setProcessedPages(0); // Reset processed count
    resetProcessing(); // Reset other processing states
    setAllExtractedText(''); // Clear extracted text
    setCurrentFileName(''); // Clear filename
    setShowChat(false); // Hide chat
    setCopyAllStatus('idle'); // Reset copy status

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
    const sessionId = (resultWithSession === null || resultWithSession === void 0 ? void 0 : resultWithSession.session_id) || localStorage.getItem('ocr_session_id') || localStorage.getItem('session_id');
    if (!sessionId) {
      alert("No active session found. Please process a document first.");
      return;
    }
    // Persist so it's always available
    localStorage.setItem('ocr_session_id', sessionId);
    setExportAllStatus('exporting');
    try {
      var _process$env$REACT_AP;
      const baseUrl = ((_process$env$REACT_AP = process.env.REACT_APP_OCR_API_URL) === null || _process$env$REACT_AP === void 0 ? void 0 : _process$env$REACT_AP.replace('/upload/', '')) || `http://${window.location.hostname}:8000`;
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
      const allText = pageResults.filter(result => !result.error && result.extractedText).map(result => `Page ${result.pageNumber} (${result.fileName}):\n${result.extractedText}`).join('\n\n---\n\n');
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
  return /*#__PURE__*/_jsxDEV("div", {
    className: "enhanced-ocr-container",
    children: [/*#__PURE__*/_jsxDEV("div", {
      className: "upload-panel",
      children: [/*#__PURE__*/_jsxDEV("div", {
        className: "section-header",
        children: [/*#__PURE__*/_jsxDEV(Upload, {
          className: "section-icon",
          size: 24
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 392,
          columnNumber: 11
        }, this), /*#__PURE__*/_jsxDEV("h2", {
          children: "Document Text Extraction"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 393,
          columnNumber: 11
        }, this), /*#__PURE__*/_jsxDEV("p", {
          children: "Upload PDFs, images, or documents to extract text"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 394,
          columnNumber: 11
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 391,
        columnNumber: 9
      }, this), /*#__PURE__*/_jsxDEV("div", {
        className: "action-controls",
        children: [/*#__PURE__*/_jsxDEV("div", {
          className: "processing-options",
          children: [/*#__PURE__*/_jsxDEV("label", {
            className: "realtime-toggle",
            children: [/*#__PURE__*/_jsxDEV("input", {
              type: "checkbox",
              checked: useRealTimeProcessing,
              onChange: e => setUseRealTimeProcessing(e.target.checked),
              disabled: globalProcessing
            }, void 0, false, {
              fileName: _jsxFileName,
              lineNumber: 400,
              columnNumber: 15
            }, this), /*#__PURE__*/_jsxDEV("span", {
              className: "toggle-text",
              children: "Real-time processing (PDFs)"
            }, void 0, false, {
              fileName: _jsxFileName,
              lineNumber: 406,
              columnNumber: 15
            }, this)]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 399,
            columnNumber: 13
          }, this), /*#__PURE__*/_jsxDEV("div", {
            className: "model-mode-toggles",
            children: [/*#__PURE__*/_jsxDEV("label", {
              className: "radio-label",
              children: [/*#__PURE__*/_jsxDEV("input", {
                type: "radio",
                name: "modelMode",
                value: "single",
                checked: modelMode === 'single',
                onChange: e => setModelMode(e.target.value),
                disabled: globalProcessing
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 411,
                columnNumber: 17
              }, this), /*#__PURE__*/_jsxDEV("span", {
                className: "toggle-text",
                children: "Single Model Mode"
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 419,
                columnNumber: 17
              }, this)]
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 410,
              columnNumber: 15
            }, this), /*#__PURE__*/_jsxDEV("label", {
              className: "radio-label",
              children: [/*#__PURE__*/_jsxDEV("input", {
                type: "radio",
                name: "modelMode",
                value: "dual",
                checked: modelMode === 'dual',
                onChange: e => setModelMode(e.target.value),
                disabled: globalProcessing
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 422,
                columnNumber: 17
              }, this), /*#__PURE__*/_jsxDEV("span", {
                className: "toggle-text",
                children: "Dual Model Mode"
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 430,
                columnNumber: 17
              }, this)]
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 421,
              columnNumber: 15
            }, this)]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 409,
            columnNumber: 13
          }, this)]
        }, void 0, true, {
          fileName: _jsxFileName,
          lineNumber: 398,
          columnNumber: 11
        }, this), /*#__PURE__*/_jsxDEV("button", {
          onClick: handleClearAll,
          disabled: files.length === 0 && pageResults.length === 0,
          className: "clear-btn",
          title: "Clear all files and results",
          children: [/*#__PURE__*/_jsxDEV(RotateCcw, {
            size: 16
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 440,
            columnNumber: 13
          }, this), "Clear All"]
        }, void 0, true, {
          fileName: _jsxFileName,
          lineNumber: 434,
          columnNumber: 11
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 397,
        columnNumber: 9
      }, this), /*#__PURE__*/_jsxDEV("div", {
        className: "language-display",
        children: [/*#__PURE__*/_jsxDEV("label", {
          children: "OCR Language:"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 447,
          columnNumber: 11
        }, this), /*#__PURE__*/_jsxDEV("span", {
          className: "language-value",
          children: "English"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 448,
          columnNumber: 11
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 446,
        columnNumber: 9
      }, this), /*#__PURE__*/_jsxDEV("div", {
        className: "language-display",
        children: [/*#__PURE__*/_jsxDEV("label", {
          children: "Pages:"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 453,
          columnNumber: 11
        }, this), /*#__PURE__*/_jsxDEV("input", {
          type: "text",
          className: "page-selection-input",
          placeholder: "all (e.g. 3 or 1-5)",
          value: pageSelection,
          onChange: e => setPageSelection(e.target.value),
          disabled: globalProcessing,
          title: "Leave blank to process every page, or enter pages like \"3\", \"1-5\", or \"2,4,6-8\"",
          style: {
            flex: 1,
            marginLeft: 8,
            padding: '4px 8px',
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            fontSize: 14
          }
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 454,
          columnNumber: 11
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 452,
        columnNumber: 9
      }, this), /*#__PURE__*/_jsxDEV("div", {
        className: "modern-dropzone",
        onDrop: handleDrop,
        onDragOver: handleDragOver,
        children: /*#__PURE__*/_jsxDEV("div", {
          className: "dropzone-content",
          children: [/*#__PURE__*/_jsxDEV(Upload, {
            size: 40,
            className: "upload-icon"
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 472,
            columnNumber: 13
          }, this), /*#__PURE__*/_jsxDEV("h3", {
            children: "Drag & drop your files"
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 473,
            columnNumber: 13
          }, this), /*#__PURE__*/_jsxDEV("p", {
            children: "or"
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 474,
            columnNumber: 13
          }, this), /*#__PURE__*/_jsxDEV("label", {
            className: "file-button",
            children: ["Choose Files", /*#__PURE__*/_jsxDEV("input", {
              type: "file",
              multiple: true,
              onChange: handleFileChange,
              accept: "image/*,application/pdf",
              style: {
                display: 'none'
              }
            }, void 0, false, {
              fileName: _jsxFileName,
              lineNumber: 477,
              columnNumber: 15
            }, this)]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 475,
            columnNumber: 13
          }, this), /*#__PURE__*/_jsxDEV("small", {
            children: "Supported: PDF, JPG, PNG, GIF, BMP"
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 485,
            columnNumber: 13
          }, this)]
        }, void 0, true, {
          fileName: _jsxFileName,
          lineNumber: 471,
          columnNumber: 11
        }, this)
      }, void 0, false, {
        fileName: _jsxFileName,
        lineNumber: 466,
        columnNumber: 9
      }, this), files.length > 0 && /*#__PURE__*/_jsxDEV("div", {
        className: "preview-container",
        children: [/*#__PURE__*/_jsxDEV("div", {
          className: "preview-header",
          children: [/*#__PURE__*/_jsxDEV("div", {
            className: "preview-title",
            children: [/*#__PURE__*/_jsxDEV("h3", {
              children: ["Selected Document", files.length !== 1 ? 's' : '']
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 493,
              columnNumber: 17
            }, this), /*#__PURE__*/_jsxDEV("span", {
              className: "file-count",
              children: [files.length, " file", files.length !== 1 ? 's' : '', " ready for processing"]
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 494,
              columnNumber: 17
            }, this)]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 492,
            columnNumber: 15
          }, this), /*#__PURE__*/_jsxDEV("div", {
            className: "preview-info",
            children: /*#__PURE__*/_jsxDEV("span", {
              className: "info-badge",
              title: "Total size",
              children: ["\uD83D\uDCC1 ", (files.reduce((acc, file) => acc + file.size, 0) / (1024 * 1024)).toFixed(2), " MB"]
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 500,
              columnNumber: 17
            }, this)
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 499,
            columnNumber: 15
          }, this)]
        }, void 0, true, {
          fileName: _jsxFileName,
          lineNumber: 491,
          columnNumber: 13
        }, this), /*#__PURE__*/_jsxDEV("div", {
          className: "preview-grid",
          children: files.map((file, index) => /*#__PURE__*/_jsxDEV(FilePreviewCard, {
            file: file
          }, index, false, {
            fileName: _jsxFileName,
            lineNumber: 507,
            columnNumber: 17
          }, this))
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 505,
          columnNumber: 13
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 490,
        columnNumber: 11
      }, this), /*#__PURE__*/_jsxDEV("button", {
        className: "process-button",
        onClick: handleUpload,
        disabled: files.length === 0 || globalProcessing,
        children: globalProcessing ? /*#__PURE__*/_jsxDEV(_Fragment, {
          children: [/*#__PURE__*/_jsxDEV(Loader2, {
            size: 16,
            className: "spinning"
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 520,
            columnNumber: 15
          }, this), processingStage === 'uploading' && 'Uploading...', processingStage === 'processing' && 'Processing with OCR...', !processingStage && 'Processing...']
        }, void 0, true) : /*#__PURE__*/_jsxDEV(_Fragment, {
          children: [/*#__PURE__*/_jsxDEV(FileText, {
            size: 16
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 527,
            columnNumber: 15
          }, this), "Extract Text"]
        }, void 0, true)
      }, void 0, false, {
        fileName: _jsxFileName,
        lineNumber: 513,
        columnNumber: 9
      }, this), currentProcessing && /*#__PURE__*/_jsxDEV("div", {
        className: "processing-indicator",
        children: [/*#__PURE__*/_jsxDEV("div", {
          className: "processing-header",
          children: [/*#__PURE__*/_jsxDEV(Clock, {
            size: 14
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 536,
            columnNumber: 15
          }, this), /*#__PURE__*/_jsxDEV("span", {
            children: ["Processing: ", currentProcessing.fileName]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 537,
            columnNumber: 15
          }, this), totalPages > 0 && /*#__PURE__*/_jsxDEV("span", {
            className: "page-progress",
            children: ["(", processedPages, "/", totalPages, " pages)"]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 539,
            columnNumber: 17
          }, this)]
        }, void 0, true, {
          fileName: _jsxFileName,
          lineNumber: 535,
          columnNumber: 13
        }, this), processingProgress.percentage > 0 && /*#__PURE__*/_jsxDEV("div", {
          className: "progress-bar",
          children: /*#__PURE__*/_jsxDEV("div", {
            className: "progress-fill",
            style: {
              width: `${processingProgress.percentage}%`
            }
          }, void 0, false, {
            fileName: _jsxFileName,
            lineNumber: 546,
            columnNumber: 17
          }, this)
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 545,
          columnNumber: 15
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 534,
        columnNumber: 11
      }, this)]
    }, void 0, true, {
      fileName: _jsxFileName,
      lineNumber: 390,
      columnNumber: 7
    }, this), /*#__PURE__*/_jsxDEV("div", {
      className: "results-panel",
      children: pageResults.length > 0 ? /*#__PURE__*/_jsxDEV(_Fragment, {
        children: [/*#__PURE__*/_jsxDEV("div", {
          className: "enhanced-results-header",
          children: [/*#__PURE__*/_jsxDEV("div", {
            className: "results-title",
            children: [/*#__PURE__*/_jsxDEV("h2", {
              children: "Extraction Results"
            }, void 0, false, {
              fileName: _jsxFileName,
              lineNumber: 561,
              columnNumber: 17
            }, this), /*#__PURE__*/_jsxDEV("div", {
              className: "results-summary",
              children: [pageResults.length, " page", pageResults.length !== 1 ? 's' : '', " processed"]
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 562,
              columnNumber: 17
            }, this)]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 560,
            columnNumber: 15
          }, this), /*#__PURE__*/_jsxDEV("div", {
            className: "bulk-actions",
            children: [/*#__PURE__*/_jsxDEV("button", {
              onClick: handleCopyAll,
              className: `bulk-btn copy-all-btn ${copyAllStatus}`,
              disabled: pageResults.length === 0 || copyAllStatus === 'copying',
              title: "Copy all extracted text",
              children: [/*#__PURE__*/_jsxDEV(Copy, {
                size: 16
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 574,
                columnNumber: 19
              }, this), copyAllStatus === 'idle' && 'Copy All', copyAllStatus === 'copying' && 'Copying...', copyAllStatus === 'copied' && 'Copied!']
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 568,
              columnNumber: 17
            }, this), /*#__PURE__*/_jsxDEV("button", {
              onClick: handleDownloadAll,
              className: "bulk-btn download-all-btn",
              disabled: pageResults.length === 0,
              title: "Download all text as file",
              children: [/*#__PURE__*/_jsxDEV(Download, {
                size: 16
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 585,
                columnNumber: 19
              }, this), "Download All"]
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 579,
              columnNumber: 17
            }, this), pageResults.some(r => r.has_table || r.extractedText && (r.extractedText.includes('<tr>') || r.extractedText.includes('<table'))) && /*#__PURE__*/_jsxDEV("button", {
              onClick: handleExportAll,
              className: `bulk-btn export-all-btn ${exportAllStatus}`,
              disabled: pageResults.length === 0 || exportAllStatus === 'exporting',
              title: "Export all tables to Excel",
              style: {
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
                cursor: 'pointer'
              },
              children: [/*#__PURE__*/_jsxDEV(Download, {
                size: 16
              }, void 0, false, {
                fileName: _jsxFileName,
                lineNumber: 608,
                columnNumber: 21
              }, this), exportAllStatus === 'idle' ? 'Export All' : 'Exporting...']
            }, void 0, true, {
              fileName: _jsxFileName,
              lineNumber: 589,
              columnNumber: 19
            }, this)]
          }, void 0, true, {
            fileName: _jsxFileName,
            lineNumber: 566,
            columnNumber: 15
          }, this)]
        }, void 0, true, {
          fileName: _jsxFileName,
          lineNumber: 559,
          columnNumber: 13
        }, this), /*#__PURE__*/_jsxDEV("div", {
          className: "pages-container",
          children: pageResults.map((result, index) => /*#__PURE__*/_jsxDEV(PageResult, {
            result: result,
            isLatest: index === pageResults.length - 1 && globalProcessing
          }, `${result.fileName}-${result.pageNumber}-${index}`, false, {
            fileName: _jsxFileName,
            lineNumber: 616,
            columnNumber: 17
          }, this))
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 614,
          columnNumber: 13
        }, this)]
      }, void 0, true) : /*#__PURE__*/_jsxDEV("div", {
        className: "empty-results",
        children: [/*#__PURE__*/_jsxDEV(Eye, {
          size: 48,
          className: "empty-icon"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 626,
          columnNumber: 13
        }, this), /*#__PURE__*/_jsxDEV("h3", {
          children: "No results yet"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 627,
          columnNumber: 13
        }, this), /*#__PURE__*/_jsxDEV("p", {
          children: "Upload documents to see extracted text appear here"
        }, void 0, false, {
          fileName: _jsxFileName,
          lineNumber: 628,
          columnNumber: 13
        }, this)]
      }, void 0, true, {
        fileName: _jsxFileName,
        lineNumber: 625,
        columnNumber: 11
      }, this)
    }, void 0, false, {
      fileName: _jsxFileName,
      lineNumber: 556,
      columnNumber: 7
    }, this), /*#__PURE__*/_jsxDEV("textarea", {
      ref: allTextToCopyRef,
      value: allExtractedText,
      readOnly: true,
      style: {
        position: 'absolute',
        left: '-9999px'
      }
    }, void 0, false, {
      fileName: _jsxFileName,
      lineNumber: 633,
      columnNumber: 7
    }, this), /*#__PURE__*/_jsxDEV("button", {
      className: "chat-toggle-btn enhanced",
      onClick: () => setShowChat(true),
      title: "Ask AI about the document",
      children: [/*#__PURE__*/_jsxDEV(MessageCircle, {
        size: 20
      }, void 0, false, {
        fileName: _jsxFileName,
        lineNumber: 646,
        columnNumber: 9
      }, this), /*#__PURE__*/_jsxDEV("span", {
        children: "Ask AI Assistant"
      }, void 0, false, {
        fileName: _jsxFileName,
        lineNumber: 647,
        columnNumber: 9
      }, this)]
    }, void 0, true, {
      fileName: _jsxFileName,
      lineNumber: 641,
      columnNumber: 7
    }, this), /*#__PURE__*/_jsxDEV(Suspense, {
      fallback: /*#__PURE__*/_jsxDEV("div", {
        children: "Loading chat..."
      }, void 0, false, {
        fileName: _jsxFileName,
        lineNumber: 650,
        columnNumber: 27
      }, this),
      children: /*#__PURE__*/_jsxDEV(ChatInterface, {
        extractedText: allExtractedText,
        documentName: currentFileName,
        isVisible: showChat,
        onClose: () => setShowChat(false)
      }, void 0, false, {
        fileName: _jsxFileName,
        lineNumber: 651,
        columnNumber: 9
      }, this)
    }, void 0, false, {
      fileName: _jsxFileName,
      lineNumber: 650,
      columnNumber: 7
    }, this)]
  }, void 0, true, {
    fileName: _jsxFileName,
    lineNumber: 387,
    columnNumber: 5
  }, this);
};
_s(FileUpload, "PVTQ6aDOzX+VIoI3qbeGj282dvY=", false, function () {
  return [useFileProcessing, useOCRService, useWebSocketOCR];
});
_c3 = FileUpload;
export default FileUpload;
var _c, _c2, _c3;
$RefreshReg$(_c, "ChatInterface$lazy");
$RefreshReg$(_c2, "ChatInterface");
$RefreshReg$(_c3, "FileUpload");