import React from 'react';

// A small hand-drawn monospace mascot — hunched figure, fist to chin —
// perched above the send button while the RAG chat is composing a reply.
// Purely decorative: hidden from assistive tech, the button's own
// aria-label carries its accessible name.
const ROWS = [
  '  .--.',
  ' ( o_o)',
  '  )-8',
  ' /|  |',
  '( |  |',
  ' \\|  |',
  '  |  |',
  ' _/  \\_',
];

const ThinkerAscii = () => (
  <pre className="thinker-ascii" aria-hidden="true">
    {ROWS.join('\n')}
  </pre>
);

export default ThinkerAscii;
