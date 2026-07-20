// // /**
// //  * OCR Client - Centralized service for OCR operations with task management
// //  * 
// //  * Features:
// //  * - Automatic session creation and management
// //  * - Session persistence via localStorage
// //  * - Batch and streaming upload methods
// //  * - Task lifecycle tracking
// //  * - Automatic session renewal on expiration
// //  */

// // const BASE_URL = process.env.REACT_APP_OCR_API_URL?.replace('/upload/', '') || 'http://localhost:8000';
// // const WS_BASE_URL = BASE_URL.replace('http', 'ws');

// // class OCRClient {
// //     constructor() {
// //         this.sessionId = null;
// //         this.currentTaskId = null;
// //         this.ws = null;

// //         // Load existing session from localStorage
// //         this.loadSession();
// //     }

// //     // ========================================================================
// //     // SESSION MANAGEMENT
// //     // ========================================================================

// //     /**
// //      * Create or retrieve existing session
// //      */
// //     async ensureSession() {
// //         // Validate existing session
// //         if (this.sessionId && await this.validateSession()) {
// //             console.log('[OCRClient] Using existing session:', this.sessionId);
// //             return this.sessionId;
// //         }

// //         // Create new session
// //         console.log('[OCRClient] Creating new session...');
// //         try {
// //             const response = await fetch(`${BASE_URL}/session/create`, {
// //                 method: 'POST'
// //             });

// //             const data = await response.json();

// //             if (data.success) {
// //                 this.sessionId = data.session_id;
// //                 this.saveSession();
// //                 console.log('[OCRClient] Session created:', this.sessionId);
// //                 return this.sessionId;
// //             } else {
// //                 throw new Error('Failed to create session');
// //             }
// //         } catch (error) {
// //             console.error('[OCRClient] Session creation failed:', error);
// //             throw error;
// //         }
// //     }

// //     /**
// //      * Validate current session is still active
// //      */
// //     async validateSession() {
// //         if (!this.sessionId) return false;

// //         try {
// //             const response = await fetch(
// //                 `${BASE_URL}/session/${this.sessionId}/tasks`
// //             );
// //             return response.ok;
// //         } catch (error) {
// //             console.error('[OCRClient] Session validation failed:', error);
// //             return false;
// //         }
// //     }

// //     /**
// //      * Save session to localStorage
// //      */
// //     saveSession() {
// //         if (this.sessionId) {
// //             localStorage.setItem('ocr_session_id', this.sessionId);
// //         }
// //     }

// //     /**
// //      * Load session from localStorage
// //      */
// //     loadSession() {
// //         this.sessionId = localStorage.getItem('ocr_session_id');
// //         if (this.sessionId) {
// //             console.log('[OCRClient] Loaded session from storage:', this.sessionId);
// //         }
// //     }

// //     /**
// //      * Delete current session
// //      */
// //     async deleteSession() {
// //         if (!this.sessionId) return;

// //         try {
// //             await fetch(`${BASE_URL}/session/${this.sessionId}`, {
// //                 method: 'DELETE'
// //             });

// //             this.sessionId = null;
// //             localStorage.removeItem('ocr_session_id');
// //             console.log('[OCRClient] Session deleted');
// //         } catch (error) {
// //             console.error('[OCRClient] Session deletion failed:', error);
// //         }
// //     }

// //     // ========================================================================
// //     // BATCH UPLOAD (HTTP)
// //     // ========================================================================

// //     /**
// //      * Upload file using standard HTTP POST
// //      * @param {File} file - File to upload
// //      * @param {string} language - Language code (default: 'eng')
// //      * @returns {Promise<Object>} Upload result
// //      */
// //     async uploadFileBatch(file, language = 'eng') {
// //         await this.ensureSession();

// //         const formData = new FormData();
// //         formData.append('file', file);
// //         formData.append('lang', language);
// //         formData.append('session_id', this.sessionId);

// //         try {
// //             const response = await fetch(`${BASE_URL}/upload/`, {
// //                 method: 'POST',
// //                 body: formData
// //             });

// //             const result = await response.json();

// //             // Handle session expiration
// //             if (response.status === 401) {
// //                 console.warn('[OCRClient] Session expired, creating new session...');
// //                 this.sessionId = null;
// //                 localStorage.removeItem('ocr_session_id');
// //                 // Retry with new session
// //                 return this.uploadFileBatch(file, language);
// //             }

// //             if (result.success) {
// //                 this.currentTaskId = result.task_id;
// //                 return result;
// //             } else {
// //                 throw new Error(result.error || 'Upload failed');
// //             }
// //         } catch (error) {
// //             console.error('[OCRClient] Batch upload failed:', error);
// //             throw error;
// //         }
// //     }

// //     // ========================================================================
// //     // STREAMING UPLOAD (WebSocket)
// //     // ========================================================================

// //     /**
// //      * Upload file using WebSocket for real-time progress
// //      * NOTE: WebSocket has message size limits. For files >20MB, use uploadFileBatch() instead.
// //      * @param {File} file - File to upload
// //      * @param {Object} callbacks - Event handlers
// //      * @param {Function} callbacks.onTaskCreated - Called when task is created
// //      * @param {Function} callbacks.onProgress - Called for each page completed
// //      * @param {Function} callbacks.onComplete - Called when processing finishes
// //      * @param {Function} callbacks.onError - Called on error
// //      * @param {Function} callbacks.onCancel - Called if task is cancelled
// //      * @returns {Promise<Object>} Processing result
// //      */
// //     async uploadFileStreaming(file, callbacks = {}) {
// //         await this.ensureSession();

// //         return new Promise((resolve, reject) => {
// //             const reader = new FileReader();

// //             reader.onload = () => {
// //                 const base64Data = reader.result.split(',')[1];

// //                 console.log(`[OCRClient] File encoded to base64: ${(base64Data.length / 1024 / 1024).toFixed(2)}MB`);

// //                 // Connect to WebSocket
// //                 this.ws = new WebSocket(`${WS_BASE_URL}/ws/upload/`);

// //                 const pages = [];
// //                 let totalPages = 0;

// //                 this.ws.onopen = () => {
// //                     console.log('[OCRClient] WebSocket connected');

// //                     // Send upload request with session_id
// //                     const message = JSON.stringify({
// //                         session_id: this.sessionId,
// //                         file_data: base64Data,
// //                         filename: file.name,
// //                         lang: 'eng'
// //                     });

// //                     console.log(`[OCRClient] Sending WebSocket message: ${(message.length / 1024 / 1024).toFixed(2)}MB`);

// //                     try {
// //                         this.ws.send(message);
// //                     } catch (error) {
// //                         console.error('[OCRClient] Failed to send WebSocket message:', error);
// //                         if (callbacks.onError) {
// //                             callbacks.onError(`Failed to send file data: ${error.message}`);
// //                         }
// //                         reject(error);
// //                     }
// //                 };

// //                 this.ws.onmessage = (event) => {
// //                     const data = JSON.parse(event.data);

// //                     switch (data.type) {
// //                         case 'task_created':
// //                             this.currentTaskId = data.task_id;
// //                             console.log('[OCRClient] Task created:', data.task_id);
// //                             if (callbacks.onTaskCreated) {
// //                                 callbacks.onTaskCreated(data);
// //                             }
// //                             break;

// //                         case 'processing_started':
// //                             console.log('[OCRClient] Processing started');
// //                             break;

// //                         case 'page_complete':
// //                             totalPages = data.total_pages;
// //                             pages.push(data);

// //                             const progress = (data.page / totalPages) * 100;
// //                             console.log(`[OCRClient] Page ${data.page}/${totalPages} (${progress.toFixed(1)}%)`);

// //                             if (callbacks.onProgress) {
// //                                 callbacks.onProgress({
// //                                     page: data.page,
// //                                     totalPages: totalPages,
// //                                     progress: progress,
// //                                     text: data.text,
// //                                     preview: data.preview
// //                                 });
// //                             }
// //                             break;

// //                         case 'processing_complete':
// //                             console.log('[OCRClient] Processing complete!');

// //                             const result = {
// //                                 success: true,
// //                                 task_id: this.currentTaskId,
// //                                 pages: pages,
// //                                 total_pages: totalPages
// //                             };

// //                             if (callbacks.onComplete) {
// //                                 callbacks.onComplete(result);
// //                             }

// //                             resolve(result);
// //                             this.ws.close();
// //                             break;

// //                         case 'cancelled':
// //                             console.log('[OCRClient] Task was cancelled');
// //                             if (callbacks.onCancel) {
// //                                 callbacks.onCancel(data);
// //                             }
// //                             reject(new Error('Task cancelled'));
// //                             this.ws.close();
// //                             break;

// //                         case 'error':
// //                             console.error('[OCRClient] Error:', data.error);

// //                             // Handle session expiration in WebSocket
// //                             if (data.error.includes('session') || data.error.includes('expired')) {
// //                                 console.warn('[OCRClient] Session expired during WebSocket, creating new session...');
// //                                 this.sessionId = null;
// //                                 localStorage.removeItem('ocr_session_id');
// //                             }

// //                             if (callbacks.onError) {
// //                                 callbacks.onError(data.error);
// //                             }
// //                             reject(new Error(data.error));
// //                             this.ws.close();
// //                             break;

// //                         case 'keep_alive':
// //                             // Server heartbeat - ignore
// //                             break;

// //                         default:
// //                             console.warn('[OCRClient] Unknown message type:', data.type);
// //                     }
// //                 };

// //                 this.ws.onerror = (error) => {
// //                     console.error('[OCRClient] WebSocket error:', error);
// //                     if (callbacks.onError) {
// //                         callbacks.onError(error);
// //                     }
// //                     reject(error);
// //                 };

// //                 this.ws.onclose = () => {
// //                     console.log('[OCRClient] WebSocket closed');
// //                 };
// //             };

// //             reader.onerror = (error) => {
// //                 console.error('[OCRClient] File read error:', error);
// //                 reject(error);
// //             };

// //             reader.readAsDataURL(file);
// //         });
// //     }

// //     /**
// //      * Cancel the current upload
// //      */
// //     cancelUpload() {
// //         if (this.ws && this.ws.readyState === WebSocket.OPEN) {
// //             this.ws.close();
// //             console.log('[OCRClient] Upload cancelled (WebSocket closed)');
// //         }

// //         if (this.currentTaskId && this.sessionId) {
// //             // Also cancel on server
// //             fetch(
// //                 `${BASE_URL}/session/${this.sessionId}/task/${this.currentTaskId}`,
// //                 { method: 'DELETE' }
// //             ).catch(err => console.error('[OCRClient] Task cancellation failed:', err));
// //         }
// //     }

// //     // ========================================================================
// //     // TASK MANAGEMENT
// //     // ========================================================================

// //     /**
// //      * Get status of a specific task
// //      */
// //     async getTaskStatus(taskId) {
// //         await this.ensureSession();

// //         const response = await fetch(
// //             `${BASE_URL}/session/${this.sessionId}/task/${taskId}/status`
// //         );

// //         if (response.ok) {
// //             return await response.json();
// //         } else {
// //             throw new Error('Task not found or session expired');
// //         }
// //     }

// //     /**
// //      * Get all tasks for current session
// //      */
// //     async getAllTasks() {
// //         await this.ensureSession();

// //         const response = await fetch(
// //             `${BASE_URL}/session/${this.sessionId}/tasks`
// //         );

// //         const data = await response.json();
// //         return data.tasks;
// //     }

// //     /**
// //      * Cancel a specific task
// //      */
// //     async cancelTask(taskId) {
// //         await this.ensureSession();

// //         const response = await fetch(
// //             `${BASE_URL}/session/${this.sessionId}/task/${taskId}`,
// //             { method: 'DELETE' }
// //         );

// //         return await response.json();
// //     }

// //     // ========================================================================
// //     // CHAT / ANALYSIS
// //     // ========================================================================

// //     /**
// //      * Chat with the document
// //      */
// //     async chatWithDocument(message, extractedText, conversationHistory = [], documentName = '') {
// //         await this.ensureSession();

// //         const formData = new FormData();
// //         formData.append('message', message);
// //         formData.append('extracted_text', extractedText);
// //         formData.append('conversation_history', JSON.stringify(conversationHistory));
// //         formData.append('document_name', documentName);
// //         formData.append('session_id', this.sessionId);

// //         const response = await fetch(`${BASE_URL}/chat/`, {
// //             method: 'POST',
// //             body: formData
// //         });

// //         // Handle session expiration
// //         if (response.status === 401) {
// //             console.warn('[OCRClient] Session expired during chat, creating new session...');
// //             this.sessionId = null;
// //             localStorage.removeItem('ocr_session_id');
// //             // Retry with new session
// //             return this.chatWithDocument(message, extractedText, conversationHistory, documentName);
// //         }

// //         return await response.json();
// //     }
// // }

// // // Create singleton instance
// // const ocrClient = new OCRClient();

// // export default ocrClient;







// /**
//  * OCR Client - Centralized service for OCR operations with task management
//  *
//  * FIXED:
//  * - Large file WebSocket transfer via chunked binary sending
//  * - No more base64 inflation (100MB stays 100MB, not 133MB)
//  * - No more 16MB uvicorn WebSocket message limit being hit
//  * - Proper error recovery and session management
//  */

// const BASE_URL =
//   process.env.REACT_APP_OCR_API_URL?.replace('/upload/', '') ||
//   'http://localhost:8000';
// const WS_BASE_URL = BASE_URL.replace('http', 'ws');

// // Chunk size for WebSocket file transfer: 1MB per chunk
// // Stays well under any WebSocket frame size limit
// const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB

// class OCRClient {
//   constructor() {
//     this.sessionId = null;
//     this.currentTaskId = null;
//     this.ws = null;
//     this.loadSession();
//   }

//   // ==========================================================================
//   // SESSION MANAGEMENT
//   // ==========================================================================

//   async ensureSession() {
//     if (this.sessionId && (await this.validateSession())) {
//       console.log('[OCRClient] Using existing session:', this.sessionId);
//       return this.sessionId;
//     }

//     console.log('[OCRClient] Creating new session...');
//     try {
//       const response = await fetch(`${BASE_URL}/session/create`, {
//         method: 'POST',
//       });
//       const data = await response.json();

//       if (data.success) {
//         this.sessionId = data.session_id;
//         this.saveSession();
//         console.log('[OCRClient] Session created:', this.sessionId);
//         return this.sessionId;
//       } else {
//         throw new Error('Failed to create session');
//       }
//     } catch (error) {
//       console.error('[OCRClient] Session creation failed:', error);
//       throw error;
//     }
//   }

//   async validateSession() {
//     if (!this.sessionId) return false;
//     try {
//       const response = await fetch(
//         `${BASE_URL}/session/${this.sessionId}/tasks`
//       );
//       return response.ok;
//     } catch {
//       return false;
//     }
//   }

//   saveSession() {
//     if (this.sessionId) {
//       localStorage.setItem('ocr_session_id', this.sessionId);
//     }
//   }

//   loadSession() {
//     this.sessionId = localStorage.getItem('ocr_session_id');
//     if (this.sessionId) {
//       console.log('[OCRClient] Loaded session from storage:', this.sessionId);
//     }
//   }

//   async deleteSession() {
//     if (!this.sessionId) return;
//     try {
//       await fetch(`${BASE_URL}/session/${this.sessionId}`, {
//         method: 'DELETE',
//       });
//       this.sessionId = null;
//       localStorage.removeItem('ocr_session_id');
//     } catch (error) {
//       console.error('[OCRClient] Session deletion failed:', error);
//     }
//   }

//   // ==========================================================================
//   // BATCH UPLOAD (HTTP) — unchanged
//   // ==========================================================================

//   async uploadFileBatch(file, language = 'eng') {
//     await this.ensureSession();

//     const formData = new FormData();
//     formData.append('file', file);
//     formData.append('lang', language);
//     formData.append('session_id', this.sessionId);

//     try {
//       const response = await fetch(`${BASE_URL}/upload/`, {
//         method: 'POST',
//         body: formData,
//       });

//       const result = await response.json();

//       if (response.status === 401) {
//         this.sessionId = null;
//         localStorage.removeItem('ocr_session_id');
//         return this.uploadFileBatch(file, language);
//       }

//       if (result.success) {
//         this.currentTaskId = result.task_id;
//         return result;
//       } else {
//         throw new Error(result.error || 'Upload failed');
//       }
//     } catch (error) {
//       console.error('[OCRClient] Batch upload failed:', error);
//       throw error;
//     }
//   }

//   // ==========================================================================
//   // STREAMING UPLOAD (WebSocket) — FIXED for large files
//   // ==========================================================================

//   /**
//    * Upload file using WebSocket with chunked binary transfer.
//    *
//    * Protocol:
//    *   1. Client sends JSON metadata message first (filename, total_chunks, etc.)
//    *   2. Client sends N binary ArrayBuffer chunks (1MB each)
//    *   3. Server reassembles → runs OCR → streams page results back
//    *   4. Client receives page_complete messages in real time
//    */
//   async uploadFileStreaming(file, callbacks = {}) {
//     await this.ensureSession();

//     return new Promise(async (resolve, reject) => {
//       const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
//       console.log(
//         `[OCRClient] Starting chunked WebSocket upload: ${file.name} (${fileSizeMB}MB)`
//       );

//       // ── Step 1: Read file as ArrayBuffer (no base64, no size inflation) ──
//       let arrayBuffer;
//       try {
//         arrayBuffer = await file.arrayBuffer();
//       } catch (err) {
//         console.error('[OCRClient] Failed to read file:', err);
//         return reject(err);
//       }

//       const totalBytes = arrayBuffer.byteLength;
//       const totalChunks = Math.ceil(totalBytes / CHUNK_SIZE);
//       console.log(
//         `[OCRClient] File: ${totalBytes} bytes → ${totalChunks} chunks of ${CHUNK_SIZE / 1024}KB`
//       );

//       // ── Step 2: Open WebSocket ──
//       this.ws = new WebSocket(`${WS_BASE_URL}/ws/upload/`);
//       this.ws.binaryType = 'arraybuffer'; // Receive binary from server too

//       const pages = [];
//       let totalPages = 0;
//       let chunksSent = 0;

//       // ── Step 3: On open, send metadata first, then chunks ──
//       this.ws.onopen = async () => {
//         console.log('[OCRClient] WebSocket connected, sending metadata...');

//         // Send metadata as JSON text message
//         try {
//           this.ws.send(
//             JSON.stringify({
//               type: 'init',
//               filename: file.name,
//               total_size: totalBytes,
//               total_chunks: totalChunks,
//               session_id: this.sessionId,
//               mode: mode,
//             })
//           );
//           console.log('[OCRClient] Metadata sent, starting chunk transfer...');

//           // Send file in binary chunks sequentially
//           for (let i = 0; i < totalChunks; i++) {
//             // Check WebSocket is still open before each chunk
//             if (this.ws.readyState !== WebSocket.OPEN) {
//               console.error('[OCRClient] WebSocket closed during chunk transfer');
//               return reject(new Error('WebSocket closed during upload'));
//             }

//             const start = i * CHUNK_SIZE;
//             const end = Math.min(start + CHUNK_SIZE, totalBytes);
//             const chunk = arrayBuffer.slice(start, end);

//             this.ws.send(chunk); // Binary frame — no size limit issues
//             chunksSent++;

//             const uploadProgress = Math.round((chunksSent / totalChunks) * 100);
//             console.log(
//               `[OCRClient] Chunk ${chunksSent}/${totalChunks} sent (${uploadProgress}%)`
//             );

//             // Notify progress of upload phase
//             if (callbacks.onProgress) {
//               callbacks.onProgress({
//                 phase: 'uploading',
//                 page: 0,
//                 totalPages: 0,
//                 progress: uploadProgress / 2, // Upload = first 50%
//                 text: null,
//                 preview: null,
//               });
//             }

//             // Small yield to keep UI responsive during upload
//             await new Promise((r) => setTimeout(r, 0));
//           }

//           console.log('[OCRClient] All chunks sent, waiting for OCR results...');
//         } catch (error) {
//           console.error('[OCRClient] Failed to send data:', error);
//           if (callbacks.onError) callbacks.onError(`Send failed: ${error.message}`);
//           reject(error);
//         }
//       };

//       // ── Step 4: Handle incoming messages from server ──
//       this.ws.onmessage = (event) => {
//         // Server always sends JSON text for control messages
//         let data;
//         try {
//           data = JSON.parse(event.data);
//         } catch {
//           console.warn('[OCRClient] Non-JSON message received:', event.data);
//           return;
//         }

//         switch (data.type) {
//           case 'task_created':
//             this.currentTaskId = data.task_id;
//             console.log('[OCRClient] Task created:', data.task_id);
//             if (callbacks.onTaskCreated) callbacks.onTaskCreated(data);
//             break;

//           case 'upload_received':
//             // Server confirmed it received all chunks, OCR starting
//             console.log('[OCRClient] Server confirmed file received, OCR starting...');
//             break;

//           case 'processing_started':
//             console.log('[OCRClient] OCR processing started');
//             break;

//           case 'page_complete':
//             // ── THIS is the real-time streaming result per page ──
//             totalPages = data.total_pages;
//             pages.push(data);

//             const pageProgress = 50 + (data.page / totalPages) * 50; // OCR = second 50%
//             console.log(
//               `[OCRClient] ✅ Page ${data.page}/${totalPages} received (${pageProgress.toFixed(1)}%)`
//             );

//             if (callbacks.onProgress) {
//               callbacks.onProgress({
//                 phase: 'ocr',
//                 page: data.page,
//                 totalPages,
//                 progress: pageProgress,
//                 text: data.text,
//                 preview: data.preview || null,
//               });
//             }
//             break;

//           case 'processing_complete':
//             console.log('[OCRClient] 🎉 All pages processed!');
//             const result = {
//               success: true,
//               task_id: this.currentTaskId,
//               pages,
//               total_pages: totalPages,
//             };

//             if (callbacks.onComplete) callbacks.onComplete(result);
//             resolve(result);
//             this.ws.close();
//             break;

//           case 'cancelled':
//             console.log('[OCRClient] Task cancelled');
//             if (callbacks.onCancel) callbacks.onCancel(data);
//             reject(new Error('Task cancelled'));
//             this.ws.close();
//             break;

//           case 'error':
//             console.error('[OCRClient] Server error:', data.error);
//             if (data.error?.includes('session') || data.error?.includes('expired')) {
//               this.sessionId = null;
//               localStorage.removeItem('ocr_session_id');
//             }
//             if (callbacks.onError) callbacks.onError(data.error);
//             reject(new Error(data.error));
//             this.ws.close();
//             break;

//           case 'keep_alive':
//             // Server heartbeat — ignore
//             break;

//           default:
//             console.warn('[OCRClient] Unknown message type:', data.type);
//         }
//       };

//       this.ws.onerror = (error) => {
//         console.error('[OCRClient] WebSocket error:', error);
//         if (callbacks.onError) callbacks.onError(error);
//         reject(error);
//       };

//       this.ws.onclose = (event) => {
//         console.log(
//           `[OCRClient] WebSocket closed (code: ${event.code}, reason: ${event.reason || 'none'})`
//         );
//       };
//     });
//   }

//   // ==========================================================================
//   // CANCEL
//   // ==========================================================================

//   cancelUpload() {
//     if (this.ws && this.ws.readyState === WebSocket.OPEN) {
//       this.ws.close();
//       console.log('[OCRClient] Upload cancelled');
//     }

//     if (this.currentTaskId && this.sessionId) {
//       fetch(
//         `${BASE_URL}/session/${this.sessionId}/task/${this.currentTaskId}`,
//         { method: 'DELETE' }
//       ).catch((err) =>
//         console.error('[OCRClient] Task cancellation failed:', err)
//       );
//     }
//   }

//   // ==========================================================================
//   // TASK MANAGEMENT
//   // ==========================================================================

//   async getTaskStatus(taskId) {
//     await this.ensureSession();
//     const response = await fetch(
//       `${BASE_URL}/session/${this.sessionId}/task/${taskId}/status`
//     );
//     if (response.ok) return await response.json();
//     throw new Error('Task not found or session expired');
//   }

//   async getAllTasks() {
//     await this.ensureSession();
//     const response = await fetch(
//       `${BASE_URL}/session/${this.sessionId}/tasks`
//     );
//     const data = await response.json();
//     return data.tasks;
//   }

//   async cancelTask(taskId) {
//     await this.ensureSession();
//     const response = await fetch(
//       `${BASE_URL}/session/${this.sessionId}/task/${taskId}`,
//       { method: 'DELETE' }
//     );
//     return await response.json();
//   }

//   // ==========================================================================
//   // CHAT / ANALYSIS
//   // ==========================================================================

//   async chatWithDocument(
//     message,
//     extractedText,
//     conversationHistory = [],
//     documentName = ''
//   ) {
//     await this.ensureSession();

//     const formData = new FormData();
//     formData.append('message', message);
//     formData.append('extracted_text', extractedText);
//     formData.append('conversation_history', JSON.stringify(conversationHistory));
//     formData.append('document_name', documentName);
//     formData.append('session_id', this.sessionId);

//     const response = await fetch(`${BASE_URL}/chat/`, {
//       method: 'POST',
//       body: formData,
//     });

//     if (response.status === 401) {
//       this.sessionId = null;
//       localStorage.removeItem('ocr_session_id');
//       return this.chatWithDocument(
//         message,
//         extractedText,
//         conversationHistory,
//         documentName
//       );
//     }

//     return await response.json();
//   }
// }

// const ocrClient = new OCRClient();
// export default ocrClient;



















/**
 * OCR Client - Centralized service for OCR operations with task management
 *
 * FIXED:
 * - Large file WebSocket transfer via chunked binary sending
 * - No more base64 inflation (100MB stays 100MB, not 133MB)
 * - No more 16MB uvicorn WebSocket message limit being hit
 * - Proper error recovery and session management
 * - Dynamic hostname so other devices on the same network work correctly
 */

// // Use the env variable if set, otherwise derive host from the browser's own URL.
// // This means http://192.168.1.5:3000 → API at http://192.168.1.5:8000
// // instead of always pointing at localhost:8000 (which breaks on other devices).
// const _apiHost = process.env.REACT_APP_OCR_API_URL
//   ? process.env.REACT_APP_OCR_API_URL.replace('/upload/', '')
//   : `http://${window.location.hostname}:8000`;

// const BASE_URL = _apiHost;
// const WS_BASE_URL = BASE_URL.replace(/^http/, 'ws');

// // Chunk size for WebSocket file transfer: 1MB per chunk
// const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB





// LATER ADDED



/**
 * LOCAL NETWORK CONFIGURATION (No Proxy, No Tunnel)
 * Points directly to the FastAPI backend on port 8000.
 * - On this machine: http://localhost:8000
 * - From another device on the same LAN: use the server's IP, e.g. http://192.168.1.x:8000
 *   Set REACT_APP_OCR_API_URL in frontend/.env to override.
 */

// Use env variable if set, otherwise default to localhost:8000 (local-only mode)
const BASE_URL = process.env.REACT_APP_OCR_API_URL
  ? process.env.REACT_APP_OCR_API_URL.replace('/upload/', '')
  : `http://${window.location.hostname}:8000`;

// Construct WebSocket URL (http → ws, https → wss)
const WS_BASE_URL = BASE_URL.replace(/^http/, 'ws');

// Chunk size for WebSocket file transfer: 1MB per chunk
const CHUNK_SIZE = 1 * 1024 * 1024; // 1MB



class OCRClient {
  constructor() {
    this.sessionId = null;
    this.currentTaskId = null;
    this.ws = null;
    this.loadSession();
  }

  // ==========================================================================
  // SESSION MANAGEMENT
  // ==========================================================================

  async ensureSession() {
    if (this.sessionId && (await this.validateSession())) {
      console.log('[OCRClient] Using existing session:', this.sessionId);
      return this.sessionId;
    }

    console.log('[OCRClient] Creating new session...');
    try {
      const response = await fetch(`${BASE_URL}/session/create`, {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        this.sessionId = data.session_id;
        this.saveSession();
        console.log('[OCRClient] Session created:', this.sessionId);
        return this.sessionId;
      } else {
        throw new Error('Failed to create session');
      }
    } catch (error) {
      console.error('[OCRClient] Session creation failed:', error);
      throw error;
    }
  }

  async validateSession() {
    if (!this.sessionId) return false;
    try {
      const response = await fetch(
        `${BASE_URL}/session/${this.sessionId}/tasks`
      );
      return response.ok;
    } catch {
      return false;
    }
  }

  saveSession() {
    if (this.sessionId) {
      localStorage.setItem('ocr_session_id', this.sessionId);
    }
  }

  loadSession() {
    this.sessionId = localStorage.getItem('ocr_session_id');
    if (this.sessionId) {
      console.log('[OCRClient] Loaded session from storage:', this.sessionId);
    }
  }

  async deleteSession() {
    if (!this.sessionId) return;
    try {
      await fetch(`${BASE_URL}/session/${this.sessionId}`, {
        method: 'DELETE',
      });
      this.sessionId = null;
      localStorage.removeItem('ocr_session_id');
    } catch (error) {
      console.error('[OCRClient] Session deletion failed:', error);
    }
  }

  // ==========================================================================
  // BATCH UPLOAD (HTTP)
  // ==========================================================================

  async uploadFileBatch(file, language = 'eng', mode = 'single') {
    await this.ensureSession();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('lang', language);
    formData.append('session_id', this.sessionId);
    formData.append('mode', mode);

    try {
      const response = await fetch(`${BASE_URL}/upload/`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.status === 401) {
        this.sessionId = null;
        localStorage.removeItem('ocr_session_id');
        return this.uploadFileBatch(file, language);
      }

      if (result.success) {
        this.currentTaskId = result.task_id;
        return result;
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('[OCRClient] Batch upload failed:', error);
      throw error;
    }
  }

  // ==========================================================================
  // STREAMING UPLOAD (WebSocket) — chunked binary transfer
  // ==========================================================================

  async uploadFileStreaming(file, callbacks = {}, mode = 'single', schema = null, pagesSpec = '') {
    await this.ensureSession();

    return new Promise(async (resolve, reject) => {
      const fileSizeMB = (file.size / 1024 / 1024).toFixed(2);
      console.log(
        `[OCRClient] Starting chunked WebSocket upload: ${file.name} (${fileSizeMB}MB)`
      );

      let arrayBuffer;
      try {
        arrayBuffer = await file.arrayBuffer();
      } catch (err) {
        console.error('[OCRClient] Failed to read file:', err);
        return reject(err);
      }

      const totalBytes = arrayBuffer.byteLength;
      const totalChunks = Math.ceil(totalBytes / CHUNK_SIZE);
      console.log(
        `[OCRClient] File: ${totalBytes} bytes → ${totalChunks} chunks of ${CHUNK_SIZE / 1024}KB`
      );

      this.ws = new WebSocket(`${WS_BASE_URL}/ws/upload/`);
      this.ws.binaryType = 'arraybuffer';

      const pages = [];
      let totalPages = 0;
      let chunksSent = 0;

      this.ws.onopen = async () => {
        console.log('[OCRClient] WebSocket connected, sending metadata...');

        const metadata = JSON.stringify({
          type: 'upload_start',
          session_id: this.sessionId,
          filename: file.name,
          lang: 'eng',
          file_size: totalBytes,
          total_chunks: totalChunks,
          chunk_size: CHUNK_SIZE,
          mode: mode,
          pages: (pagesSpec && pagesSpec.trim()) || null,   // ← optional page selection e.g. "3" or "1-5"
          table_schema: schema || null,   // ← user-defined JSON Schema for Qwen
        });

        try {
          this.ws.send(metadata);
          console.log('[OCRClient] Metadata sent, starting chunk transfer...');

          for (let i = 0; i < totalChunks; i++) {
            if (this.ws.readyState !== WebSocket.OPEN) {
              console.error('[OCRClient] WebSocket closed during chunk transfer');
              return reject(new Error('WebSocket closed during upload'));
            }

            const start = i * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, totalBytes);
            const chunk = arrayBuffer.slice(start, end);

            this.ws.send(chunk);
            chunksSent++;

            const uploadProgress = Math.round((chunksSent / totalChunks) * 100);
            console.log(
              `[OCRClient] Chunk ${chunksSent}/${totalChunks} sent (${uploadProgress}%)`
            );

            if (callbacks.onProgress) {
              callbacks.onProgress({
                phase: 'uploading',
                page: 0,
                totalPages: 0,
                progress: uploadProgress / 2,
                text: null,
                preview: null,
              });
            }

            await new Promise((r) => setTimeout(r, 0));
          }

          console.log('[OCRClient] All chunks sent, waiting for OCR results...');
        } catch (error) {
          console.error('[OCRClient] Failed to send data:', error);
          if (callbacks.onError) callbacks.onError(`Send failed: ${error.message}`);
          reject(error);
        }
      };

      this.ws.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch {
          console.warn('[OCRClient] Non-JSON message received:', event.data);
          return;
        }

        switch (data.type) {
          case 'task_created':
            this.currentTaskId = data.task_id;
            console.log('[OCRClient] Task created:', data.task_id);
            if (callbacks.onTaskCreated) callbacks.onTaskCreated(data);
            break;

          case 'upload_received':
            console.log('[OCRClient] Server confirmed file received, OCR starting...');
            break;

          case 'processing_started':
            console.log('[OCRClient] OCR processing started');
            break;

          case 'page_complete':
            totalPages = data.total_pages;
            pages.push(data);

            // Persist session_id from every page_complete so export buttons
            // always have it via localStorage even after React re-renders.
            if (data.session_id) {
              localStorage.setItem('ocr_session_id', data.session_id);
            }

            const pageProgress = 50 + (data.page / totalPages) * 50;
            console.log(
              `[OCRClient] ✅ Page ${data.page}/${totalPages} received (${pageProgress.toFixed(1)}%)`
            );

            if (callbacks.onProgress) {
              callbacks.onProgress({
                phase: 'ocr',
                page: data.page,
                totalPages,
                progress: pageProgress,
                text: data.text,
                preview: data.preview || null,
                has_table: data.has_table || false,
                session_id: data.session_id || null,
              });
            }
            break;

          case 'table_detected':
            console.log(`[OCRClient] Table detected on Page ${data.page}, Table Index ${data.table_index}`);
            if (callbacks.onTableDetected) {
              // Trigger callback and supply a reply callback for resolving the schema
              callbacks.onTableDetected(data, (schema) => {
                if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                  console.log(`[OCRClient] Sending user schema response for Table ${data.table_index}...`);
                  this.ws.send(JSON.stringify({
                    type: 'schema_response',
                    table_index: data.table_index,
                    schema: schema
                  }));
                } else {
                  console.error('[OCRClient] Cannot send schema response: WebSocket is not open.');
                }
              });
            } else {
              // Fall back to sending default/null schema if no callback registered
              console.warn('[OCRClient] No onTableDetected handler registered. Replying with null.');
              this.ws.send(JSON.stringify({
                type: 'schema_response',
                table_index: data.table_index,
                schema: null
              }));
            }
            break;

          case 'processing_complete':
            console.log('[OCRClient] 🎉 All pages processed!');
            const result = {
              success: true,
              task_id: this.currentTaskId,
              pages,
              total_pages: totalPages,
            };

            if (callbacks.onComplete) callbacks.onComplete(result);
            resolve(result);
            this.ws.close();
            break;

          case 'cancelled':
            console.log('[OCRClient] Task cancelled');
            if (callbacks.onCancel) callbacks.onCancel(data);
            reject(new Error('Task cancelled'));
            this.ws.close();
            break;

          case 'error':
            console.error('[OCRClient] Server error:', data.error);
            if (data.error?.includes('session') || data.error?.includes('expired')) {
              this.sessionId = null;
              localStorage.removeItem('ocr_session_id');
            }
            if (callbacks.onError) callbacks.onError(data.error);
            reject(new Error(data.error));
            this.ws.close();
            break;

          case 'keep_alive':
            break;

          default:
            console.warn('[OCRClient] Unknown message type:', data.type);
        }
      };

      this.ws.onerror = (error) => {
        console.error('[OCRClient] WebSocket error:', error);
        if (callbacks.onError) callbacks.onError(error);
        reject(error);
      };

      this.ws.onclose = (event) => {
        console.log(
          `[OCRClient] WebSocket closed (code: ${event.code}, reason: ${event.reason || 'none'})`
        );
      };
    });
  }

  // ==========================================================================
  // CANCEL
  // ==========================================================================

  cancelUpload() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
      console.log('[OCRClient] Upload cancelled');
    }

    if (this.currentTaskId && this.sessionId) {
      fetch(
        `${BASE_URL}/session/${this.sessionId}/task/${this.currentTaskId}`,
        { method: 'DELETE' }
      ).catch((err) =>
        console.error('[OCRClient] Task cancellation failed:', err)
      );
    }
  }

  // ==========================================================================
  // TASK MANAGEMENT
  // ==========================================================================

  async getTaskStatus(taskId) {
    await this.ensureSession();
    const response = await fetch(
      `${BASE_URL}/session/${this.sessionId}/task/${taskId}/status`
    );
    if (response.ok) return await response.json();
    throw new Error('Task not found or session expired');
  }

  async getAllTasks() {
    await this.ensureSession();
    const response = await fetch(
      `${BASE_URL}/session/${this.sessionId}/tasks`
    );
    const data = await response.json();
    return data.tasks;
  }

  async cancelTask(taskId) {
    await this.ensureSession();
    const response = await fetch(
      `${BASE_URL}/session/${this.sessionId}/task/${taskId}`,
      { method: 'DELETE' }
    );
    return await response.json();
  }

  // ==========================================================================
  // CHAT / ANALYSIS
  // ==========================================================================

  async chatWithDocument(
    message,
    extractedText,
    conversationHistory = [],
    documentName = ''
  ) {
    await this.ensureSession();

    const formData = new FormData();
    formData.append('message', message);
    formData.append('extracted_text', extractedText);
    formData.append('conversation_history', JSON.stringify(conversationHistory));
    formData.append('document_name', documentName);
    formData.append('session_id', this.sessionId);

    const response = await fetch(`${BASE_URL}/chat/`, {
      method: 'POST',
      body: formData,
    });

    if (response.status === 401) {
      this.sessionId = null;
      localStorage.removeItem('ocr_session_id');
      return this.chatWithDocument(
        message,
        extractedText,
        conversationHistory,
        documentName
      );
    }

    return await response.json();
  }
}

const ocrClient = new OCRClient();
export default ocrClient;