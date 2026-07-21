import React, { useEffect } from "react";
import FileUpload from "./components/FileUpload";
import BootSequence from "./components/BootSequence";
import ErrorBoundary from "./components/ErrorBoundary";
import ocrClient from "./services/ocrClient";

function App() {
  // Initialize session on app mount
  useEffect(() => {
    const initSession = async () => {
      try {
        await ocrClient.ensureSession();
        console.log('[App] Session initialized successfully');
      } catch (error) {
        console.error('[App] Failed to initialize session:', error);
      }
    };

    initSession();
  }, []);

  // Handler for when OCR processing is complete
  const handleOCRComplete = (ocrResults, fileName) => {
    console.log('[App] OCR Complete:', ocrResults.length, 'pages processed');

    const allText = ocrResults
      .filter(page => !page.error && page.extractedText)
      .map(page => `Page ${page.pageNumber}:\n${page.extractedText}`)
      .join('\n\n---\n\n');

    if (allText.trim()) {
      console.log('[App] Document text set for AI Assistant:', allText.length, 'characters');
      console.log('[App] Document name:', fileName);
    }
  };

  return (
    <>
      <BootSequence />
      <div className="app-wrapper">
        <ErrorBoundary>
          <FileUpload onOCRComplete={handleOCRComplete} />
        </ErrorBoundary>
        <div className="crt-scanlines" aria-hidden="true" />
      </div>
    </>
  );
}

export default App;
