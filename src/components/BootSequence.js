import React, { useEffect, useState } from 'react';

// Decorative typewriter boot sequence. Mounted as a SIBLING of .app-wrapper
// in App.js, never a wrapper — App.js's ocrClient.ensureSession() fires on
// mount regardless, so the real app warms up underneath while this plays.
//
// Non-annoying by construction:
//  - once per tab session (sessionStorage flag set before first paint)
//  - ~1.8s total, hard 2.4s force-dismiss fallback
//  - any key / pointer / wheel skips immediately
//  - REACT_APP_DISABLE_BOOT=1 kill switch
//  - does not mount at all under prefers-reduced-motion (a cross-fade over
//    the whole viewport is still motion, not just texture)
//  - aria-hidden AND inert: aria-hidden alone still lets Tab focus enter,
//    which would be an invisible focus trap

const SESSION_KEY = 'ck.boot.v1';

const LINES = [
  { text: 'ONGC GEOMIND // OCR-RAG TERMINAL', variant: 'head' },
  { text: 'mounting document pipeline', variant: 'ok' },
  { text: 'ocr engine ....... ready', variant: 'ok' },
  { text: 'rag index ........ ready', variant: 'ok' },
  { text: 'session ......... bound', variant: 'ok' },
  { text: '─'.repeat(32), variant: 'rule' },
  { text: 'awaiting input_', variant: 'prompt' },
];

const TOTAL_MS = LINES.length * 200 + 600;
const FORCE_DISMISS_MS = 2400;

function shouldSkip() {
  if (process.env.REACT_APP_DISABLE_BOOT === '1') return true;
  if (typeof window === 'undefined') return true;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  try {
    if (window.sessionStorage.getItem(SESSION_KEY)) return true;
  } catch (_) {
    // sessionStorage unavailable (privacy mode) — fall through and play once
  }
  return false;
}

const BootSequence = () => {
  const [mounted] = useState(() => {
    if (shouldSkip()) return false;
    try { window.sessionStorage.setItem(SESSION_KEY, '1'); } catch (_) {}
    return true;
  });
  const [dismissing, setDismissing] = useState(false);
  const [visible, setVisible] = useState(mounted);

  useEffect(() => {
    if (!mounted) return;

    const dismiss = () => setDismissing(true);
    const timers = [
      setTimeout(dismiss, TOTAL_MS),
      setTimeout(dismiss, FORCE_DISMISS_MS),
    ];

    window.addEventListener('keydown', dismiss);
    window.addEventListener('pointerdown', dismiss);
    window.addEventListener('wheel', dismiss, { passive: true });

    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', dismiss);
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('wheel', dismiss);
    };
  }, [mounted]);

  useEffect(() => {
    if (!dismissing) return;
    const t = setTimeout(() => setVisible(false), 320); // matches CSS transition
    return () => clearTimeout(t);
  }, [dismissing]);

  if (!visible) return null;

  return (
    <div
      className={`boot-root${dismissing ? ' is-dismissing' : ''}`}
      aria-hidden="true"
      inert
    >
      <div className="boot-lines">
        {LINES.map((line, i) => (
          <div
            key={i}
            className={`boot-line boot-line--${line.variant}`}
            style={{ '--i': i }}
          >
            {line.text}
            {line.variant === 'prompt' && <span className="crt-caret" />}
          </div>
        ))}
      </div>
      <div className="boot-skip-hint">[ press any key to skip ]</div>
    </div>
  );
};

export default BootSequence;
