# System Stats — Backend Integration Guide

> **Status**: Currently using **simulated** values.  
> This document explains how to wire the `SystemStats` component to your real OCR backend so it displays live CPU, GPU, and memory usage during processing.

---

## Overview

The frontend `SystemStats` component (in `FileUpload.js`, line ~72) currently uses a random-walk algorithm to simulate CPU/GPU/MEM percentages. To show **real** values, you need:

1. A Python endpoint on the OCR backend that returns system stats
2. A small change in `SystemStats` to poll that endpoint instead of simulating

---

## Step 1: Backend — Add `/system-stats` Endpoint

Your OCR server runs on port `8000` (see `ocrClient.js` line 940).  
Add this endpoint to your FastAPI or Flask server.

### Option A: FastAPI (recommended)

```python
# Add to your OCR server's main app file

import psutil
import subprocess
import json
from fastapi import APIRouter
from fastapi.responses import JSONResponse

stats_router = APIRouter()

def get_gpu_usage():
    """Get NVIDIA GPU utilization via nvidia-smi."""
    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=utilization.gpu,memory.used,memory.total",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=2
        )
        if result.returncode == 0:
            parts = result.stdout.strip().split(", ")
            return {
                "gpu_util": int(parts[0]),
                "gpu_mem_used": int(parts[1]),
                "gpu_mem_total": int(parts[2]),
            }
    except (FileNotFoundError, subprocess.TimeoutExpired, Exception):
        pass
    return {"gpu_util": 0, "gpu_mem_used": 0, "gpu_mem_total": 0}


@stats_router.get("/system-stats")
async def system_stats():
    cpu = psutil.cpu_percent(interval=0.3)
    mem = psutil.virtual_memory()
    gpu = get_gpu_usage()

    return JSONResponse({
        "cpu": round(cpu),
        "gpu": gpu["gpu_util"],
        "mem": round(mem.percent),
        # Optional extras you may want later:
        "mem_used_gb": round(mem.used / (1024 ** 3), 1),
        "mem_total_gb": round(mem.total / (1024 ** 3), 1),
        "gpu_mem_used_mb": gpu["gpu_mem_used"],
        "gpu_mem_total_mb": gpu["gpu_mem_total"],
    })

# Register the router in your app:
# app.include_router(stats_router)
```

### Option B: Flask

```python
# Add to your Flask server.py

import psutil
import subprocess

@app.route("/system-stats")
def system_stats():
    cpu = psutil.cpu_percent(interval=0.3)
    mem = psutil.virtual_memory()

    # GPU
    gpu_util = 0
    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=utilization.gpu",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=2
        )
        if result.returncode == 0:
            gpu_util = int(result.stdout.strip())
    except Exception:
        pass

    return jsonify({
        "cpu": round(cpu),
        "gpu": gpu_util,
        "mem": round(mem.percent),
    })
```

### Dependencies

```bash
pip install psutil
# nvidia-smi is already available if you have NVIDIA drivers installed
```

### CORS

Make sure your backend allows CORS from the frontend origin. If you're already serving OCR endpoints to the frontend, this should already be configured.

### Test It

```bash
curl http://localhost:8000/system-stats
# Expected: {"cpu": 42, "gpu": 71, "mem": 38, ...}
```

---

## Step 2: Frontend — Replace Simulation with Polling

Open `frontend/src/components/FileUpload.js` and find the `SystemStats` component (around line 72).

### Current (Simulated) — Replace This:

```javascript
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
```

### New (Live Backend Polling) — Replace With:

```javascript
useEffect(() => {
    if (!visible) return;

    const BASE = process.env.REACT_APP_OCR_API_URL
      ? process.env.REACT_APP_OCR_API_URL.replace('/upload/', '')
      : `http://${window.location.hostname}:8000`;

    let cancelled = false;

    const poll = async () => {
      while (!cancelled) {
        try {
          const res = await fetch(`${BASE}/system-stats`);
          if (res.ok) {
            const data = await res.json();
            setCpu(data.cpu);
            setGpu(data.gpu);
            setMem(data.mem);
          }
        } catch (err) {
          // Backend unreachable — values stay at last known
          console.warn('[SystemStats] Polling failed:', err.message);
        }
        // Wait ~1 second between polls
        await new Promise(r => setTimeout(r, 1000));
      }
    };

    poll();
    return () => { cancelled = true; };
  }, [visible]);
```

### What This Does

- When `visible` becomes `true` (OCR starts), it begins polling `GET /system-stats` every ~1 second
- Updates CPU, GPU, MEM state with real values from the server
- If the backend is unreachable, it silently keeps the last known values
- When `visible` becomes `false` (OCR ends), polling stops immediately via the cleanup

---

## Step 3: Verify

1. Start your OCR backend: `python server.py` (or uvicorn)
2. Verify the endpoint works: `curl http://localhost:8000/system-stats`
3. Start the frontend: `npm start`
4. Upload a file and watch the SYS MONITOR panel — it should now show real stats!

---

## Optional Enhancements

### Add GPU Name
```python
# In the backend, add to the response:
"gpu_name": subprocess.run(
    ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
    capture_output=True, text=True
).stdout.strip()
```

Then in the frontend, display it in the `stats-header`:
```jsx
<div className="stats-header">SYS MONITOR — {gpuName || 'N/A'}</div>
```

### Add More Metrics
You can extend the same pattern for:
- **Disk I/O**: `psutil.disk_io_counters()`
- **Network**: `psutil.net_io_counters()`
- **Per-core CPU**: `psutil.cpu_percent(percpu=True)`
- **GPU Temperature**: `nvidia-smi --query-gpu=temperature.gpu`

---

## File Reference

| File | What to change |
|------|---------------|
| `backend/server.py` (or equivalent) | Add `/system-stats` endpoint |
| `frontend/src/components/FileUpload.js` | Replace simulation `useEffect` with polling `useEffect` (lines ~96–108) |
| `frontend/src/styles/05-layout.css` | No changes needed (CSS is ready) |
