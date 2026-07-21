with open("/home/zengeist/CK/frontend/src/components/ChatInterface.css", "a") as f:
    f.write("""

/* ===== THINKER ANIMATION ===== */
.thinker-art {
  position: absolute;
  bottom: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%);
  width: 50px;
  height: auto;
  pointer-events: none;
  animation: thinkerFloat 2s infinite ease-in-out;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
  z-index: 10;
}

@keyframes thinkerFloat {
  0% { transform: translateX(-50%) translateY(0px); }
  50% { transform: translateX(-50%) translateY(-5px); }
  100% { transform: translateX(-50%) translateY(0px); }
}

/* ===== TYPEWRITER TERMINAL EFFECT ===== */
.typewriter-cursor {
  display: inline-block;
  width: 8px;
  height: 15px;
  background-color: var(--primary-blue, #667eea);
  margin-left: 2px;
  vertical-align: middle;
  animation: blink 1s step-end infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
""")
print("CSS appended")
