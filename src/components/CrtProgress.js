import React from 'react';

// Fixed-cell ASCII progress bar. Replaces the old .progress-bar/.progress-fill
// div pair (FileUpload.js). Fill is clipped by inline-size rather than by
// glyph count, so it reads as an ASCII bar but moves with sub-cell smoothness.
// Glyphs are decorative (aria-hidden); real semantics live on role="progressbar".

const CELLS = 28;
const TRACK = '░'.repeat(CELLS); // light shade
const FILL = '█'.repeat(CELLS);  // full block

const CrtProgress = ({ value = 0, label = 'Processing' }) => {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="crt-progress"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span className="crt-progress__track" aria-hidden="true">
        {TRACK}
        <span className="crt-progress__fill" style={{ '--ck-progress': pct }}>
          {FILL}
        </span>
      </span>
      <span className="crt-progress__pct" aria-hidden="true">{pct}%</span>
    </div>
  );
};

export default CrtProgress;
