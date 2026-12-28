(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants: 24 Multilingual "I Love You" Phrases, Themes & ASCII Ramp
  // ---------------------------------------------------------------------------
  const LOVE_PHRASES = [
    { text: 'I love you', lang: 'English' },
    { text: 'मैं तुमसे प्यार करता हूँ', lang: 'Hindi' },
    { text: 'میں تم سے پیار کرتا ہوں', lang: 'Urdu' },
    { text: 'আমি তোমাকে ভালোবাসি', lang: 'Bengali' },
    { text: 'நான் உன்னை காதலிக்கிறேன்', lang: 'Tamil' },
    { text: 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', lang: 'Punjabi' },
    { text: "Je t'aime", lang: 'French' },
    { text: 'Te amo', lang: 'Spanish' },
    { text: 'Ti amo', lang: 'Italian' },
    { text: 'Ich liebe dich', lang: 'German' },
    { text: 'Eu te amo', lang: 'Portuguese' },
    { text: '사랑해', lang: 'Korean' },
    { text: '愛してる', lang: 'Japanese' },
    { text: '我爱你', lang: 'Chinese' },
    { text: 'أحبك', lang: 'Arabic' },
    { text: 'Я тебя люблю', lang: 'Russian' },
    { text: 'Seni seviyorum', lang: 'Turkish' },
    { text: "Σ' αγαπώ", lang: 'Greek' },
    { text: 'Ik hou van jou', lang: 'Dutch' },
    { text: 'Jag älskar dig', lang: 'Swedish' },
    { text: 'Kocham Cię', lang: 'Polish' },
    { text: 'Nakupenda', lang: 'Swahili' },
    { text: 'Aloha wau iā ʻoe', lang: 'Hawaiian' },
    { text: 'Te quiero', lang: 'Spanish' },
  ];

  const ASCII_RAMP = ' .,:;i1tfLCG08@';
  const DEFAULT_PHOTO_URL = 'photo.jpg';
  const DEFAULT_AUDIO_URL = 'song.mp3';
  const FFT_SIZE = 256;

  const THEMES = {
    rose: {
      bg: '#050207',
      mono: [248, 224, 236],
      accent: '#ff8ec1',
      scan: '255, 142, 193',
      glowTint: 'rgba(255, 142, 193, 1)',
    },
    white: {
      bg: '#000000',
      mono: [255, 255, 255],
      accent: '#ffffff',
      scan: '255, 255, 255',
      glowTint: 'rgba(255, 255, 255, 1)',
    },
    cream: {
      bg: '#050402',
      mono: [248, 224, 182],
      accent: '#ffdfa8',
      scan: '255, 220, 165',
      glowTint: 'rgba(255, 206, 132, 1)',
    },
    neon: {
      bg: '#020206',
      mono: [0, 244, 255],
      mid: [255, 38, 94],
      accent: '#00f4ff',
      scan: '0, 244, 255',
      glowTint: 'rgba(0, 244, 255, 1)',
    },
  };

  // ---------------------------------------------------------------------------
  // Role, Mobile Capability Detection & Supabase Client Setup
  // ---------------------------------------------------------------------------
  const IS_VIEWER = window.EPILOGUE_ROLE === 'viewer';
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || window.innerWidth <= 768;
  const SUPPORTS_CTX_FILTER = (() => {
    try {
      const testCtx = document.createElement('canvas').getContext('2d');
      if (!testCtx || !('filter' in testCtx)) return false;
      testCtx.filter = 'blur(1px)';
      return testCtx.filter === 'blur(1px)';
    } catch (_) {
      return false;
    }
  })();
  const SUPABASE_CFG = window.EPILOGUE_SUPABASE || null;
  const sb =
    SUPABASE_CFG && window.supabase && typeof window.supabase.createClient === 'function'
      ? window.supabase.createClient(SUPABASE_CFG.url, SUPABASE_CFG.publishableKey)
      : null;

  // ---------------------------------------------------------------------------
  // DOM References (nullable in Viewer mode — index.html has zero editing UI)
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById('visualizerCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });

  // Offscreen buffers for razor-sharp per-pixel masking & fast optical bloom
  const sceneCanvas = document.createElement('canvas');
  const sceneCtx = sceneCanvas.getContext('2d');
  const glowCanvas = document.createElement('canvas');
  const glowCtx = glowCanvas.getContext('2d');
  const sampleCanvas = document.createElement('canvas');
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');
  const colorCanvas = document.createElement('canvas');
  const colorCtx = colorCanvas.getContext('2d');
  const brushCanvas = document.createElement('canvas');
  const brushCtx = brushCanvas.getContext('2d');

  // Viewer-only controls
  const viewerGate = document.getElementById('viewerGate');
  const viewerGateHint = document.getElementById('viewerGateHint');
  const viewerStartBtn = document.getElementById('viewerStartBtn');
  const viewerReplayBtn = document.getElementById('viewerReplayBtn');

  // Admin-only controls
  const beatDot = document.getElementById('beatDot');
  const startBtn = document.getElementById('startBtn');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const playIcon = document.getElementById('playIcon');
  const pauseIcon = document.getElementById('pauseIcon');
  const playPauseLabel = document.getElementById('playPauseLabel');
  const replayBtn = document.getElementById('replayBtn');
  const modeButtons = Array.from(document.querySelectorAll('.seg-btn[data-mode]'));
  const themeButtons = Array.from(document.querySelectorAll('.theme-btn[data-theme]'));
  const mediaInput = document.getElementById('mediaInput');
  const audioInput = document.getElementById('audioInput');
  const mediaLabel = document.getElementById('mediaLabel');
  const audioLabel = document.getElementById('audioLabel');
  const videoAudioBtn = document.getElementById('videoAudioBtn');
  const videoAudioLabel = document.getElementById('videoAudioLabel');
  const autoBrushBtn = document.getElementById('autoBrushBtn');
  const autoBrushLabel = document.getElementById('autoBrushLabel');
  const toggleParamsBtn = document.getElementById('toggleParamsBtn');
  const paramsPanel = document.getElementById('paramsPanel');
  const savePngBtn = document.getElementById('savePngBtn');
  const recordBtn = document.getElementById('recordBtn');
  const recordLabel = document.getElementById('recordLabel');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const hideUiBtn = document.getElementById('hideUiBtn');
  const textOptionsRow = document.getElementById('textOptionsRow');
  const phraseMultiBtn = document.getElementById('phraseMultiBtn');
  const phraseCustomBtn = document.getElementById('phraseCustomBtn');
  const customTextInput = document.getElementById('customTextInput');
  const openingQuoteInput = document.getElementById('openingQuoteInput');
  const progressTrack = document.getElementById('progressTrack');
  const progressFill = document.getElementById('progressFill');
  const dropOverlay = document.getElementById('dropOverlay');
  const toastEl = document.getElementById('toast');
  const audioEl = document.getElementById('audioEl');
  const videoEl = document.getElementById('videoEl');

  // Admin publish & auth modal controls
  const publishBtn = document.getElementById('publishBtn');
  const publishLabel = document.getElementById('publishLabel');
  const copyViewerBtn = document.getElementById('copyViewerBtn');
  const authStatusBtn = document.getElementById('authStatusBtn');
  const authModal = document.getElementById('authModal');
  const closeAuthModalBtn = document.getElementById('closeAuthModalBtn');
  const authForm = document.getElementById('authForm');
  const authEmailInput = document.getElementById('authEmailInput');
  const authPasswordInput = document.getElementById('authPasswordInput');
  const authErrorMsg = document.getElementById('authErrorMsg');
  const authSignOutBtn = document.getElementById('authSignOutBtn');
  const authSubmitBtn = document.getElementById('authSubmitBtn');

  // Sliders
  const densitySlider = document.getElementById('densitySlider');
  const claritySlider = document.getElementById('claritySlider');
  const contrastSlider = document.getElementById('contrastSlider');
  const thresholdSlider = document.getElementById('thresholdSlider');
  const brushSlider = document.getElementById('brushSlider');
  const beatSlider = document.getElementById('beatSlider');
  const glowSlider = document.getElementById('glowSlider');

  const densityValue = document.getElementById('densityValue');
  const clarityValue = document.getElementById('clarityValue');
  const contrastValue = document.getElementById('contrastValue');
  const thresholdValue = document.getElementById('thresholdValue');
  const brushValue = document.getElementById('brushValue');
  const beatValue = document.getElementById('beatValue');
  const glowValue = document.getElementById('glowValue');

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const state = {
    mode: 'love', // 'love' | 'wordmatrix' | 'dots' | 'ascii'
    theme: 'rose', // 'rose' | 'white' | 'cream' | 'neon'
    phraseSource: 'multi', // 'multi' | 'custom'
    autoTour: true,
    targetCols: densitySlider ? Number(densitySlider.value) : 136,
    cols: densitySlider ? Number(densitySlider.value) : 136,
    rows: 0,
    lastSampledCols: -1,
    contrast: contrastSlider ? Number(contrastSlider.value) : 1.45,
    clarity: claritySlider ? Number(claritySlider.value) / 100 : 0.24,
    threshold: thresholdSlider ? Number(thresholdSlider.value) : 0.08,
    brushRadius: brushSlider ? Number(brushSlider.value) : 135,
    beatSensitivity: beatSlider ? Number(beatSlider.value) : 1.2,
    glowStrength: glowSlider ? Number(glowSlider.value) : 0.95,
    customText: customTextInput ? customTextInput.value : 'you are the quiet light in every dark frame · till the letter became you · ',
    openingQuote: openingQuoteInput ? openingQuoteInput.value : "I wrote 'I love you' thousands of times… till the letter became you.",
    uiHidden: IS_VIEWER,
    isPlaying: false,
    isRecording: false,
    hasMedia: false,
    mediaType: 'image', // 'image' | 'video'
    useVideoAudio: false,
    hasAudio: false,
    mediaFileName: 'photo.jpg',
    audioFileName: 'song.mp3',
    mediaObjectUrl: null,
    audioObjectUrl: null,
    // Cloud publish tracking (Admin)
    pendingMediaFile: null,
    pendingAudioFile: null,
    remoteMediaUrl: null,
    remoteAudioUrl: null,
    currentUser: null,
    publishAfterLogin: false,
    pendingViewerStart: false,
    // Cinematic Reel Sequence ('idle' | 'coding' | 'quote' | 'zoom' | 'complete')
    sequencePhase: 'idle',
    sequenceStartTime: 0,
    reelStartTime: 0,
    codeIntroDuration: 6.2,
    quoteDuration: 2.6,
    zoomDuration: 10.0,
    maxReelElapsed: 0,
    audioStartedForReel: false,
    codeLines: [],
    codeTotalChars: 0,
    // Love-letter flowing word layout cache
    wordItems: [],
    wordLayoutKey: '',
    hoveredWord: null,
    totalWordsCount: 0,
    // Floating sparkle particles spawned by the color brush
    sparkles: [],
    // Mouse & auto-tour brush position (viewport coords)
    mouse: { x: -9999, y: -9999, active: false, lastMove: 0 },
    brush: { x: -9999, y: -9999 },
    // Audio reactivity
    bassSmooth: 0,
    bassAvg: 0.12,
    beatPulse: 0,
    // Pre-sampled luminance + RGB grid for grid modes
    lumaGrid: null,
    rgbGrid: null,
    mediaAspect: 1,
    // Preview top-to-bottom reveal
    revealActive: true,
    revealStartTime: performance.now(),
    revealProgress: 0,
  };

  let sourceImage = new Image();
  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let toastTimer = null;

  // Web Audio & MediaRecorder
  let audioCtx = null;
  let analyser = null;
  let audioSource = null;
  let videoAudioSource = null;
  let mediaDest = null;
  let freqData = null;
  let mediaRecorder = null;
  let recordedChunks = [];

  // ---------------------------------------------------------------------------
  // Utility Helpers
  // ---------------------------------------------------------------------------
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function drawRoundedRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function showToast(msg, ms = 2200) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), ms);
  }

  function updatePlayButtonUI() {
    if (!playIcon || !pauseIcon || !playPauseLabel) return;
    playIcon.hidden = state.isPlaying;
    pauseIcon.hidden = !state.isPlaying;
    playPauseLabel.textContent = state.isPlaying ? 'Pause' : 'Play';
  }

  function updateVideoAudioButtonUI() {
    if (!videoAudioBtn || !videoAudioLabel) return;
    const isVid = state.mediaType === 'video';
    videoAudioBtn.hidden = !isVid;
    if (!isVid) return;
    videoAudioBtn.classList.toggle('active', state.useVideoAudio);
    videoAudioLabel.textContent = state.useVideoAudio ? 'Vid Audio' : 'Song';
  }

  function getActiveAudioElement() {
    return state.mediaType === 'video' && state.useVideoAudio ? videoEl : audioEl;
  }

  function getActiveMediaSource() {
    if (state.mediaType === 'video') {
      if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        return { el: videoEl, w: videoEl.videoWidth, h: videoEl.videoHeight };
      }
      return null;
    }
    if (sourceImage.naturalWidth > 0) {
      return { el: sourceImage, w: sourceImage.naturalWidth, h: sourceImage.naturalHeight };
    }
    return null;
  }

  function triggerReveal() {
    state.revealProgress = 0;
    state.revealStartTime = performance.now();
    state.revealActive = true;
  }

  function getCellAspectRatio() {
    return state.mode === 'dots' ? 1.0 : 1.24;
  }

  function resizeCanvas() {
    const vv = window.visualViewport;
    viewWidth = Math.round(vv ? vv.width : window.innerWidth);
    viewHeight = Math.round(vv ? vv.height : window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.5 : 2);

    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    canvas.style.width = `${viewWidth}px`;
    canvas.style.height = `${viewHeight}px`;

    sceneCanvas.width = canvas.width;
    sceneCanvas.height = canvas.height;

    glowCanvas.width = Math.max(48, Math.round(viewWidth * (SUPPORTS_CTX_FILTER ? 0.28 : 0.16)));
    glowCanvas.height = Math.max(48, Math.round(viewHeight * (SUPPORTS_CTX_FILTER ? 0.28 : 0.16)));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    sceneCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Force Love-Letter word layout refresh cleanly on resize
    state.wordLayoutKey = '';
  }

  // ---------------------------------------------------------------------------
  // Portrait Bounds (Responsive & Centered)
  // ---------------------------------------------------------------------------
  function computePortraitBounds() {
    const media = getActiveMediaSource();
    const imgAspect = media ? media.w / media.h : state.mediaAspect || 1;
    state.mediaAspect = imgAspect;

    const topPad = state.uiHidden ? 18 : Math.min(viewHeight * 0.145, 146);
    const bottomPad = state.uiHidden ? 18 : 26;
    const sidePad = 24;

    const availW = Math.max(140, viewWidth - sidePad * 2);
    const availH = Math.max(140, viewHeight - topPad - bottomPad);

    let drawW;
    let drawH;
    if (availW / availH > imgAspect) {
      drawH = availH;
      drawW = drawH * imgAspect;
    } else {
      drawW = availW;
      drawH = drawW / imgAspect;
    }

    const startX = (viewWidth - drawW) * 0.5;
    const startY = state.uiHidden
      ? (viewHeight - drawH) * 0.5
      : topPad + (availH - drawH) * 0.5;

    return { startX, startY, drawW, drawH };
  }

  // ---------------------------------------------------------------------------
  // Media Loading (Photo & Video) + Fast Pixel Sampling
  // ---------------------------------------------------------------------------
  function extractGrid(mediaEl, cols, rows) {
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    sampleCtx.imageSmoothingEnabled = true;
    sampleCtx.imageSmoothingQuality = state.mediaType === 'video' ? 'medium' : 'high';
    sampleCtx.drawImage(mediaEl, 0, 0, cols, rows);

    const data = sampleCtx.getImageData(0, 0, cols, rows).data;
    const needed = cols * rows;
    if (!state.lumaGrid || state.lumaGrid.length !== needed) {
      state.lumaGrid = new Float32Array(needed);
      state.rgbGrid = new Uint8ClampedArray(needed * 3);
    }

    const lg = state.lumaGrid;
    const rg = state.rgbGrid;
    for (let i = 0; i < needed; i++) {
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3] / 255;
      lg[i] = ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255) * a;
      const ri = i * 3;
      rg[ri] = r;
      rg[ri + 1] = g;
      rg[ri + 2] = b;
    }
  }

  function buildLuminanceGrid(requestedCols) {
    const media = getActiveMediaSource();
    if (!state.hasMedia || !media) return;

    const desired = typeof requestedCols === 'number' ? requestedCols : state.targetCols;
    if (desired <= 0) {
      state.cols = 0;
      state.rows = 0;
      state.lastSampledCols = 0;
      state.lumaGrid = null;
      return;
    }

    const cols = clamp(Math.round(desired), 1, 200);
    if (cols === state.lastSampledCols && state.lumaGrid && state.mediaType === 'image') {
      state.cols = cols;
      return;
    }

    const aspect = media.w / media.h;
    state.mediaAspect = aspect;
    const rows = clamp(Math.round((cols / aspect) / getCellAspectRatio()), 1, 220);

    state.cols = cols;
    state.rows = rows;
    state.lastSampledCols = cols;
    extractGrid(media.el, cols, rows);
  }

  function loadImageFromUrl(url, displayName = 'Photo', isObj = false, fullName = null) {
    videoEl.pause();
    state.mediaType = 'image';
    state.useVideoAudio = false;
    updateVideoAudioButtonUI();

    if (state.mediaObjectUrl && state.mediaObjectUrl !== url) {
      URL.revokeObjectURL(state.mediaObjectUrl);
      state.mediaObjectUrl = null;
    }
    if (isObj) state.mediaObjectUrl = url;

    const img = new Image();
    if (!isObj && /^https?:\/\//i.test(url)) img.crossOrigin = 'anonymous';
    img.onload = () => {
      sourceImage = img;
      state.hasMedia = true;
      state.mediaFileName = fullName || displayName;
      state.lastSampledCols = -1;
      state.wordLayoutKey = '';
      mediaLabel && (mediaLabel.textContent = displayName.length > 10 ? `${displayName.slice(0, 9)}…` : displayName);
      buildLuminanceGrid(state.targetCols);
      if (state.pendingViewerStart) {
        state.pendingViewerStart = false;
        viewerGate && viewerGate.classList.add('hidden');
        startCinematicReel();
      } else if (state.sequencePhase === 'idle' || state.sequencePhase === 'complete') {
        triggerReveal();
      }
    };
    img.onerror = () => {
      showToast(isObj ? 'Could not load image file' : 'photo.jpg not found — upload Media to begin', 3400);
    };
    img.src = url;
  }

  function loadVideoFromUrl(url, displayName = 'Video', isObj = false, fullName = null) {
    if (state.mediaObjectUrl && state.mediaObjectUrl !== url) {
      URL.revokeObjectURL(state.mediaObjectUrl);
      state.mediaObjectUrl = null;
    }
    if (isObj) state.mediaObjectUrl = url;

    state.mediaType = 'video';
    state.mediaFileName = fullName || displayName;
    state.lastSampledCols = -1;
    state.wordLayoutKey = '';
    mediaLabel && (mediaLabel.textContent = displayName.length > 10 ? `${displayName.slice(0, 9)}…` : displayName);
    updateVideoAudioButtonUI();

    videoEl.crossOrigin = !isObj && /^https?:\/\//i.test(url) ? 'anonymous' : null;
    videoEl.muted = !state.useVideoAudio;
    videoEl.src = url;
    videoEl.load();

    const onReady = () => {
      videoEl.removeEventListener('loadeddata', onReady);
      state.hasMedia = true;
      state.lastSampledCols = -1;
      buildLuminanceGrid(state.targetCols);
      if (state.pendingViewerStart) {
        state.pendingViewerStart = false;
        viewerGate && viewerGate.classList.add('hidden');
        startCinematicReel();
      } else if (state.sequencePhase === 'idle' || state.sequencePhase === 'complete') {
        videoEl.play().catch(() => {});
        triggerReveal();
      }
    };
    videoEl.addEventListener('loadeddata', onReady);
    videoEl.onerror = () => showToast('Could not load video file', 3000);
  }

  // ---------------------------------------------------------------------------
  // Web Audio API (fftSize: 256) + Bass Isolation
  // ---------------------------------------------------------------------------
  function ensureAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        audioCtx = new AC();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = FFT_SIZE;
        analyser.smoothingTimeConstant = 0.76;

        audioSource = audioCtx.createMediaElementSource(audioEl);
        audioSource.connect(analyser);
        analyser.connect(audioCtx.destination);
        freqData = new Uint8Array(analyser.frequencyBinCount);
      } catch (e) {
        console.warn('Web Audio init failed:', e);
        return false;
      }
    } else if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    if (state.mediaType === 'video' && !videoAudioSource && analyser && audioCtx) {
      try {
        videoAudioSource = audioCtx.createMediaElementSource(videoEl);
        videoAudioSource.connect(analyser);
      } catch (e) {
        console.warn('Video audio connect warning:', e);
      }
    }
    return true;
  }

  function loadAudioFromUrl(url, displayName = 'Audio', isObj = false, fullName = null) {
    if (state.audioObjectUrl && state.audioObjectUrl !== url) {
      URL.revokeObjectURL(state.audioObjectUrl);
      state.audioObjectUrl = null;
    }
    if (isObj) state.audioObjectUrl = url;

    audioEl.crossOrigin = !isObj && /^https?:\/\//i.test(url) ? 'anonymous' : null;
    audioEl.src = url;
    audioEl.load();
    state.hasAudio = true;
    state.audioFileName = fullName || displayName;
    audioLabel && (audioLabel.textContent = displayName.length > 10 ? `${displayName.slice(0, 9)}…` : displayName);
  }

  async function togglePlayPause() {
    if (state.isPlaying) {
      audioEl.pause();
      if (state.mediaType === 'video') videoEl.pause();
      state.isPlaying = false;
      updatePlayButtonUI();
      return;
    }

    const useVidAudio = state.mediaType === 'video' && state.useVideoAudio;
    const active = getActiveAudioElement();
    ensureAudioContext();

    try {
      if (useVidAudio) {
        audioEl.pause();
        videoEl.muted = false;
        await videoEl.play();
      } else {
        if (state.mediaType === 'video') {
          videoEl.muted = true;
          videoEl.play().catch(() => {});
        }
        if (state.hasAudio && audioEl.src) {
          await active.play();
        }
      }
      state.isPlaying = true;
      updatePlayButtonUI();
    } catch (_) {
      state.isPlaying = false;
      updatePlayButtonUI();
      showToast('Click Play again or upload audio', 2600);
    }
  }

  function updateAudioEnergy() {
    if (analyser && freqData && state.isPlaying) {
      analyser.getByteFrequencyData(freqData);
      const weights = [1.4, 1.35, 1.2, 1.0, 0.85, 0.55, 0.35, 0.2];
      let sum = 0;
      let wt = 0;
      for (let i = 0; i < Math.min(weights.length, freqData.length); i++) {
        sum += (freqData[i] / 255) * weights[i];
        wt += weights[i];
      }
      const raw = sum / wt;
      state.bassSmooth = lerp(state.bassSmooth, raw, raw > state.bassSmooth ? 0.52 : 0.14);
      state.bassAvg = lerp(state.bassAvg, raw, 0.035);
      const transient = Math.max(0, raw - state.bassAvg * 1.06);
      const target = clamp((raw * 0.55 + transient * 2.4) * state.beatSensitivity, 0, 1.8);
      state.beatPulse = lerp(state.beatPulse, target, target > state.beatPulse ? 0.72 : 0.12);
    } else {
      state.bassSmooth = lerp(state.bassSmooth, 0, 0.08);
      state.beatPulse = lerp(state.beatPulse, 0, 0.08);
    }

    if (!state.uiHidden && beatDot && progressFill) {
      const p = clamp(state.beatPulse, 0, 1.2);
      const accent = THEMES[state.theme].accent;
      beatDot.style.background = accent;
      beatDot.style.transform = `scale(${1 + p * 0.6})`;
      beatDot.style.boxShadow = p > 0.15 ? `0 0 ${Math.round(p * 12)}px ${accent}` : 'none';

      const active = getActiveAudioElement();
      if (active.duration && Number.isFinite(active.duration)) {
        progressFill.style.width = `${((active.currentTime / active.duration) * 100).toFixed(2)}%`;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Built-in Love-Letter Flowing Word Layout (Multilingual or Custom)
  // ---------------------------------------------------------------------------
  function buildLoveLetterLayout(drawW, drawH) {
    // Map Detail slider (36..200) to dense, high-coverage typography so faces stay super sharp
    const detailNorm = clamp((state.targetCols - 36) / (200 - 36), 0, 1);
    const fontPx = lerp(15.5, 7.6, detailNorm) * clamp(Math.min(drawW, drawH) / 560, 0.78, 1.28);
    // Tight line-height & narrow word gap eliminate dark horizontal stripes across eyes/face
    const lineH = fontPx * 0.88;
    const wordGap = fontPx * 0.14;

    const key = `${Math.round(drawW)}x${Math.round(drawH)}|${fontPx.toFixed(1)}|${state.phraseSource}|${state.customText}`;
    if (key === state.wordLayoutKey && state.wordItems.length > 0) {
      return { fontPx, lineH };
    }

    state.wordLayoutKey = key;
    const fontSpec = `800 ${fontPx.toFixed(1)}px "Inter", "Segoe UI", system-ui, sans-serif`;
    maskCtx.font = fontSpec;

    const customTokens = (state.customText || 'I love you · ')
      .split(/\s+/)
      .filter(Boolean);
    const items = [];
    let seedIdx = 0;

    for (let y = lineH * 0.5; y < drawH - lineH * 0.05; y += lineH) {
      let x = -((seedIdx * 13) % 28);
      while (x < drawW) {
        let text;
        let lang;
        if (state.phraseSource === 'multi') {
          const entry = LOVE_PHRASES[(seedIdx * 7 + Math.floor(Math.sin(seedIdx * 1.37) * 5 + 12)) % LOVE_PHRASES.length];
          text = entry.text;
          lang = entry.lang;
        } else {
          text = customTokens[seedIdx % Math.max(1, customTokens.length)] || 'love';
          lang = 'Custom';
        }
        const w = maskCtx.measureText(text).width;
        const cx = clamp((x + w * 0.5) / drawW, 0, 1);
        const cy = clamp(y / drawH, 0, 1);
        const cd = Math.hypot(cx - 0.5, cy - 0.5);
        items.push({
          text,
          lang,
          x,
          y,
          w,
          nx: cx,
          ny: cy,
          centerDist: cd,
          seed: (seedIdx * 1.913) % (Math.PI * 2),
          order: (seedIdx * 0.6180339) % 1,
        });
        x += w + wordGap;
        seedIdx++;
      }
    }

    state.wordItems = items;
    state.totalWordsCount = items.length;
    return { fontPx, lineH };
  }

  // ---------------------------------------------------------------------------
  // Guided Auto-Brush Tour + Sparkle Particles
  // ---------------------------------------------------------------------------
  function updateBrushPosition(bounds, now) {
    const idleMouseMs = now - state.mouse.lastMove;
    const userMoving = state.mouse.active && idleMouseMs < 2400;

    if (userMoving) {
      state.brush.x = lerp(state.brush.x < -500 ? state.mouse.x : state.brush.x, state.mouse.x, 0.28);
      state.brush.y = lerp(state.brush.y < -500 ? state.mouse.y : state.brush.y, state.mouse.y, 0.28);
      return;
    }

    if (!state.autoTour || state.brushRadius <= 0) {
      state.brush.x = -9999;
      state.brush.y = -9999;
      return;
    }

    // Smooth poetic figure-8 / Lissajous sweep across the face/eye highlights
    const t = now * 0.00055;
    const tx = bounds.startX + bounds.drawW * (0.5 + 0.30 * Math.sin(t * 1.35) * Math.cos(t * 0.42));
    const ty = bounds.startY + bounds.drawH * (0.48 + 0.22 * Math.sin(t * 2.1));

    if (state.brush.x < -500) {
      state.brush.x = tx;
      state.brush.y = ty;
    } else {
      state.brush.x = lerp(state.brush.x, tx, 0.08);
      state.brush.y = lerp(state.brush.y, ty, 0.08);
    }
  }

  function spawnSparkles(x, y, count, colorStr) {
    if (x < -100 || state.sparkles.length > 90) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.random() * state.brushRadius * 0.55;
      state.sparkles.push({
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.35 - Math.random() * 0.65,
        size: 1.0 + Math.random() * 1.9,
        life: 1,
        decay: 0.016 + Math.random() * 0.018,
        color: colorStr,
      });
    }
  }

  function renderSparkles(targetCtx) {
    for (let i = state.sparkles.length - 1; i >= 0; i--) {
      const p = state.sparkles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        state.sparkles.splice(i, 1);
        continue;
      }
      targetCtx.globalAlpha = p.life * 0.85;
      targetCtx.fillStyle = p.color;
      targetCtx.beginPath();
      targetCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      targetCtx.fill();
    }
    targetCtx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Cursor IDE Code Intro (Phase 1 of Start Sequence)
  // ---------------------------------------------------------------------------
  function buildCodeLines() {
    const modeName =
      state.mode === 'love' ? 'love-letter' : state.mode === 'wordmatrix' ? 'word-grid' : state.mode;
    const durLabel = `${(getActiveAudioElement().duration || 10).toFixed(1)}s`;
    const isVid = state.mediaType === 'video';
    const safeMedia = state.mediaFileName.length > 24 ? `${state.mediaFileName.slice(0, 21)}...` : state.mediaFileName;
    const safeAudio = state.audioFileName.length > 24 ? `${state.audioFileName.slice(0, 21)}...` : state.audioFileName;
    const phraseLabel = state.phraseSource === 'multi' ? '24-languages' : 'custom-letter';

    const lines = [
      [['cm', '// EPILOGUE :: multilingual portrait studio']],
      [['kw', 'import '], ['op', '{ '], ['id', 'Brush'], ['op', ', '], ['id', 'Camera'], ['op', ' } '], ['kw', 'from '], ['str', '"./studio"'], ['op', ';']],
      [['id', '']],
      [['kw', 'const '], ['id', 'media'], ['op', ' = '], ['fn', isVid ? 'loadVideo' : 'loadImage'], ['op', '('], ['str', `"${safeMedia}"`], ['op', ');']],
      isVid && state.useVideoAudio
        ? [['kw', 'const '], ['id', 'audio'], ['op', ' = '], ['id', 'media'], ['op', '.'], ['fn', 'audio'], ['op', '; '], ['cm', `// ${durLabel}`]]
        : [['kw', 'const '], ['id', 'audio'], ['op', ' = '], ['fn', 'loadAudio'], ['op', '('], ['str', `"${safeAudio}"`], ['op', '); '], ['cm', `// ${durLabel}`]],
      [['id', '']],
      [['kw', 'const '], ['id', 'config'], ['op', ' = {']],
      [['id', '  mode: '], ['str', `"${modeName}"`], ['op', ',']],
      [['id', '  phrases: '], ['str', `"${phraseLabel}"`], ['op', ',']],
      [['id', '  theme: '], ['str', `"${state.theme}"`], ['op', ',']],
      [['id', '  detail: '], ['num', `${state.targetCols}`], ['op', ',']],
      [['id', '  colorBrush: '], ['kw', 'true'], ['op', ',']],
      [['id', '  cameraZoom: '], ['op', '['], ['num', '2.5'], ['op', ', '], ['num', '1.0'], ['op', '],']],
      [['op', '};']],
      [['id', '']],
      [['kw', 'async function '], ['fn', 'renderReel'], ['op', '() {']],
      [['kw', '  await '], ['fn', 'showOpeningQuote'], ['op', '();']],
      [['id', '  audio'], ['op', '.'], ['fn', 'play'], ['op', '();']],
      [['id', '  Camera'], ['op', '.'], ['fn', 'zoomOut'], ['op', '(audio.duration);']],
      [['id', '  Brush'], ['op', '.'], ['fn', 'paintRealColor'], ['op', '(media);']],
      [['op', '}']],
      [['fn', 'renderReel'], ['op', '();']],
    ];

    let total = 0;
    for (const line of lines) {
      for (const [, t] of line) total += t.length;
      total += 1;
    }
    state.codeLines = lines;
    state.codeTotalChars = total;
  }

  function renderCursorIDEIntro(elapsedSec, now) {
    const introDur = state.codeIntroDuration;
    const enterDur = 0.4;
    const holdDur = 1.05;
    const fadeDur = 0.5;
    const typeStart = 0.32;
    const typeDur = Math.max(2.0, introDur - typeStart - holdDur - fadeDur);

    const enterEase = 1 - Math.pow(1 - clamp(elapsedSec / enterDur, 0, 1), 3);
    let winAlpha = enterEase;
    let winScale = 0.96 + 0.04 * enterEase;
    if (elapsedSec > introDur - fadeDur) {
      const fe = Math.pow(clamp((elapsedSec - (introDur - fadeDur)) / fadeDur, 0, 1), 1.8);
      winAlpha = 1 - fe;
      winScale = 1 + 0.025 * fe;
    }

    const rawT = clamp((elapsedSec - typeStart) / typeDur, 0, 1);
    const wave = Math.sin(rawT * Math.PI * 11) * 0.007 * Math.sin(rawT * Math.PI);
    const charsToShow = Math.floor(clamp(rawT + wave, 0, 1) * state.codeTotalChars);
    const typingDone = rawT >= 1;

    const termElapsed = elapsedSec - (typeStart + typeDur);
    const termEase = termElapsed > 0 ? 1 - Math.pow(1 - clamp(termElapsed / 0.32, 0, 1), 3) : 0;

    const accent = THEMES[state.theme].accent;
    const pal = {
      kw: '#c792ea',
      fn: state.theme === 'neon' ? '#00f4ff' : state.theme === 'rose' ? '#ff99c2' : '#82aaff',
      str: state.theme === 'neon' ? '#ff5c8a' : '#c3e88d',
      num: '#f78c6c',
      id: '#e2e8f0',
      op: '#89ddff',
      cm: '#64748b',
      ln: '#475569',
      lnActive: '#f1f5f9',
      cursor: accent,
      termOk: state.theme === 'rose' ? '#ff99c2' : state.theme === 'neon' ? '#00f4ff' : '#73daca',
    };

    const winW = Math.min(viewWidth - 20, Math.max(296, Math.min(1020, viewWidth * 0.88)));
    const winH = Math.min(viewHeight - 36, Math.max(360, Math.min(670, viewHeight * 0.78)));
    const wx = -winW * 0.5;
    const wy = -winH * 0.5;
    const titleH = 38;
    const tabH = 34;
    const breadH = 22;
    const statusH = 24;
    const actW = winW > 660 ? 40 : 0;
    const sideW = winW > 740 ? 182 : 0;
    const termH = termEase > 0 ? Math.round(74 * termEase) : 0;
    const edX = wx + actW + sideW;
    const edY = wy + titleH + tabH + breadH;
    const edW = winW - actW - sideW;
    const edH = winH - titleH - tabH - breadH - statusH - termH;

    sceneCtx.save();
    sceneCtx.globalAlpha = winAlpha;
    sceneCtx.translate(viewWidth * 0.5, viewHeight * 0.5);
    sceneCtx.scale(winScale, winScale);

    // Subtle rim halo
    drawRoundedRect(sceneCtx, wx - 1, wy - 1, winW + 2, winH + 2, 13);
    sceneCtx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    sceneCtx.lineWidth = 1;
    sceneCtx.stroke();

    sceneCtx.save();
    drawRoundedRect(sceneCtx, wx, wy, winW, winH, 12);
    sceneCtx.clip();

    sceneCtx.fillStyle = '#0c0c10';
    sceneCtx.fillRect(wx, wy, winW, winH);

    // Title Bar
    sceneCtx.fillStyle = '#141419';
    sceneCtx.fillRect(wx, wy, winW, titleH);
    sceneCtx.fillStyle = '#22222b';
    sceneCtx.fillRect(wx, wy + titleH - 1, winW, 1);

    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      sceneCtx.beginPath();
      sceneCtx.arc(wx + 18 + i * 18, wy + titleH * 0.5, 5.5, 0, Math.PI * 2);
      sceneCtx.fillStyle = c;
      sceneCtx.fill();
    });

    const pillW = Math.min(340, winW * (winW < 460 ? 0.56 : 0.44));
    drawRoundedRect(sceneCtx, -pillW * 0.5, wy + 8, pillW, 22, 6);
    sceneCtx.fillStyle = '#1c1c23';
    sceneCtx.fill();
    sceneCtx.strokeStyle = '#2a2a35';
    sceneCtx.stroke();
    sceneCtx.font = `500 ${winW < 460 ? 9.5 : 11}px "Inter", sans-serif`;
    sceneCtx.fillStyle = '#9ca3af';
    sceneCtx.textAlign = 'center';
    sceneCtx.textBaseline = 'middle';
    sceneCtx.fillText(winW < 460 ? 'epilogue — love-letter.js' : 'epilogue — love-letter.js  ·  Cursor', 0, wy + titleH * 0.5 + 0.5);

    // Activity Bar
    if (actW > 0) {
      sceneCtx.fillStyle = '#101014';
      sceneCtx.fillRect(wx, wy + titleH, actW, winH - titleH - statusH);
      sceneCtx.fillStyle = accent;
      sceneCtx.fillRect(wx, wy + titleH + 14, 2, 22);
      sceneCtx.strokeStyle = '#e5e7eb';
      sceneCtx.lineWidth = 1.2;
      sceneCtx.strokeRect(wx + 14, wy + titleH + 17, 10, 13);
      sceneCtx.strokeRect(wx + 17, wy + titleH + 20, 10, 13);
    }

    // Explorer Sidebar
    if (sideW > 0) {
      const sx = wx + actW;
      const sy = wy + titleH;
      sceneCtx.fillStyle = '#121217';
      sceneCtx.fillRect(sx, sy, sideW, winH - titleH - statusH);
      sceneCtx.fillStyle = '#202029';
      sceneCtx.fillRect(sx + sideW - 1, sy, 1, winH - titleH - statusH);
      sceneCtx.textAlign = 'left';
      sceneCtx.font = '600 9.5px "Inter", sans-serif';
      sceneCtx.fillStyle = '#6b7280';
      sceneCtx.fillText('EXPLORER', sx + 14, sy + 18);
      sceneCtx.font = '600 10.5px "Inter", sans-serif';
      sceneCtx.fillStyle = '#d1d5db';
      sceneCtx.fillText('▾  EPILOGUE', sx + 12, sy + 42);

      const safeM = state.mediaFileName.length > 15 ? `${state.mediaFileName.slice(0, 13)}…` : state.mediaFileName;
      const safeA = state.audioFileName.length > 15 ? `${state.audioFileName.slice(0, 13)}…` : state.audioFileName;
      const tree = [
        { name: 'index.html', b: '<>', col: '#e06c75', on: false },
        { name: 'phrases.json', b: '{}', col: '#fbbf24', on: false },
        { name: 'love-letter.js', b: 'JS', col: '#facc15', on: true },
        { name: safeM, b: state.mediaType === 'video' ? '▶' : '▣', col: '#c084fc', on: false },
        { name: safeA, b: '♪', col: '#34d399', on: false },
      ];
      tree.forEach((it, idx) => {
        const iy = sy + 64 + idx * 24;
        if (it.on) {
          sceneCtx.fillStyle = '#1f202b';
          sceneCtx.fillRect(sx, iy - 11, sideW - 1, 22);
          sceneCtx.fillStyle = accent;
          sceneCtx.fillRect(sx, iy - 11, 2, 22);
        }
        sceneCtx.font = '700 8.5px "JetBrains Mono", monospace';
        sceneCtx.fillStyle = it.col;
        sceneCtx.fillText(it.b, sx + 22, iy);
        sceneCtx.font = it.on ? '500 11px "Inter", sans-serif' : '400 11px "Inter", sans-serif';
        sceneCtx.fillStyle = it.on ? '#f3f4f6' : '#8b92a2';
        sceneCtx.fillText(it.name, sx + 38, iy);
      });
    }

    // Tabs + Breadcrumb
    const tabY = wy + titleH;
    sceneCtx.fillStyle = '#121217';
    sceneCtx.fillRect(edX, tabY, edW, tabH);
    sceneCtx.fillStyle = '#0c0c10';
    sceneCtx.fillRect(edX, tabY, 146, tabH);
    sceneCtx.fillStyle = accent;
    sceneCtx.fillRect(edX, tabY, 146, 2);
    sceneCtx.textAlign = 'left';
    sceneCtx.font = '700 9px "JetBrains Mono", monospace';
    sceneCtx.fillStyle = '#facc15';
    sceneCtx.fillText('JS', edX + 13, tabY + tabH * 0.5);
    sceneCtx.font = '500 11.5px "Inter", sans-serif';
    sceneCtx.fillStyle = '#f3f4f6';
    sceneCtx.fillText('love-letter.js', edX + 31, tabY + tabH * 0.5);
    if (!typingDone) {
      sceneCtx.beginPath();
      sceneCtx.arc(edX + 132, tabY + tabH * 0.5, 3, 0, Math.PI * 2);
      sceneCtx.fillStyle = '#d1d5db';
      sceneCtx.fill();
    }

    sceneCtx.fillStyle = '#0c0c10';
    sceneCtx.fillRect(edX, tabY + tabH, edW, breadH);
    sceneCtx.font = '400 10.5px "Inter", sans-serif';
    sceneCtx.fillStyle = '#626877';
    sceneCtx.fillText('epilogue  ›  src  ›  love-letter.js', edX + 16, tabY + tabH + breadH * 0.5 + 1);

    // Code lines
    const lines = state.codeLines;
    const lineH = Math.min(22, Math.max(120, edH - 18) / Math.max(1, lines.length));
    const fontSize = clamp(Math.min(lineH * 0.62, edW / (winW < 460 ? 34 : 44)), winW < 460 ? 7.8 : 10.5, 13.5);
    sceneCtx.font = `500 ${fontSize.toFixed(1)}px "JetBrains Mono", monospace`;
    const charW = sceneCtx.measureText('M').width;
    const gutterW = Math.max(winW < 460 ? 26 : 38, charW * 4.4);
    const codeX = edX + gutterW + (winW < 460 ? 6 : 10);
    const codeY = edY + 10;

    let remCheck = charsToShow;
    let activeLine = 0;
    let activeCol = 1;
    for (let i = 0; i < lines.length; i++) {
      let len = 0;
      for (const [, t] of lines[i]) len += t.length;
      if (remCheck <= len) { activeLine = i; activeCol = remCheck + 1; break; }
      remCheck -= len + 1;
      activeLine = i;
      activeCol = len + 1;
    }

    sceneCtx.fillStyle = 'rgba(255,255,255,0.045)';
    sceneCtx.fillRect(edX, codeY + activeLine * lineH - 1, edW, lineH);

    let rem = charsToShow;
    let curX = codeX;
    let curY = codeY + lineH * 0.5;
    for (let i = 0; i < lines.length; i++) {
      const ym = codeY + (i + 0.5) * lineH;
      sceneCtx.font = `400 ${(fontSize * 0.92).toFixed(1)}px "JetBrains Mono", monospace`;
      sceneCtx.textAlign = 'right';
      sceneCtx.fillStyle = i === activeLine ? pal.lnActive : pal.ln;
      sceneCtx.fillText(String(i + 1), edX + gutterW - 10, ym);
      if (rem <= 0) continue;
      sceneCtx.font = `500 ${fontSize.toFixed(1)}px "JetBrains Mono", monospace`;
      sceneCtx.textAlign = 'left';
      let x = codeX;
      for (const [type, txt] of lines[i]) {
        if (rem <= 0) break;
        const sl = txt.length <= rem ? txt : txt.slice(0, rem);
        sceneCtx.fillStyle = pal[type] || pal.id;
        sceneCtx.fillText(sl, x, ym);
        x += sceneCtx.measureText(sl).width;
        rem -= sl.length;
      }
      if (i === activeLine) { curX = x; curY = ym; }
      if (rem > 0) rem -= 1;
    }

    if (!typingDone || Math.floor(now / 320) % 2 === 0) {
      sceneCtx.fillStyle = pal.cursor;
      sceneCtx.fillRect(curX + 1, curY - fontSize * 0.62, 1.8, fontSize * 1.24);
    }

    // Mini Terminal
    if (termH > 2) {
      const ty = wy + winH - statusH - termH;
      sceneCtx.fillStyle = '#0e0e13';
      sceneCtx.fillRect(edX, ty, edW, termH);
      sceneCtx.fillStyle = '#262632';
      sceneCtx.fillRect(edX, ty, edW, 1);
      sceneCtx.save();
      sceneCtx.beginPath();
      sceneCtx.rect(edX, ty, edW, termH);
      sceneCtx.clip();
      sceneCtx.textAlign = 'left';
      sceneCtx.font = '600 9.5px "Inter", sans-serif';
      sceneCtx.fillStyle = '#d1d5db';
      sceneCtx.fillText('TERMINAL', edX + 16, ty + 14);
      sceneCtx.fillStyle = accent;
      sceneCtx.fillRect(edX + 16, ty + 22, 48, 1.5);
      sceneCtx.font = '500 11px "JetBrains Mono", monospace';
      sceneCtx.fillStyle = pal.termOk;
      sceneCtx.fillText('❯', edX + 16, ty + 41);
      sceneCtx.fillStyle = '#e5e7eb';
      sceneCtx.fillText('node love-letter.js', edX + 32, ty + 41);
      if (termElapsed > 0.22) {
        sceneCtx.fillStyle = pal.termOk;
        sceneCtx.fillText(`✓ launching ${state.phraseSource === 'multi' ? '24-language' : 'custom'} ${state.mediaType} reel…`, edX + 16, ty + 59);
      }
      sceneCtx.restore();
    }

    // Status Bar
    const stY = wy + winH - statusH;
    sceneCtx.fillStyle = '#141419';
    sceneCtx.fillRect(wx, stY, winW, statusH);
    sceneCtx.font = `500 ${winW < 460 ? 9 : 10}px "Inter", sans-serif`;
    sceneCtx.textAlign = 'left';
    sceneCtx.fillStyle = '#9ca3af';
    sceneCtx.fillText(winW < 460 ? '⎇ main' : '⎇  main    ⊗ 0   ⚠ 0', wx + 12, stY + statusH * 0.5 + 0.5);
    sceneCtx.textAlign = 'right';
    sceneCtx.fillText(
      winW < 460
        ? `Ln ${activeLine + 1}, Col ${activeCol}   JS`
        : `Ln ${activeLine + 1}, Col ${activeCol}    UTF-8    JavaScript    Cursor Tab`,
      wx + winW - 12,
      stY + statusH * 0.5 + 0.5
    );

    sceneCtx.fillStyle = accent;
    sceneCtx.globalAlpha = 0.65;
    sceneCtx.fillRect(wx, wy + winH - 2, winW * clamp(elapsedSec / introDur, 0, 1), 2);
    sceneCtx.globalAlpha = 1;

    sceneCtx.restore();
    sceneCtx.restore();
  }

  // ---------------------------------------------------------------------------
  // Poetic One-Sentence Opening (Phase 2 — Song Starts at 0:00!)
  // ---------------------------------------------------------------------------
  function renderOpeningQuote(elapsedSec, pulse) {
    const dur = state.quoteDuration;
    const t = clamp(elapsedSec / dur, 0, 1);
    const fadeIn = clamp(t / 0.24, 0, 1);
    const fadeOut = clamp((1 - t) / 0.28, 0, 1);
    const alpha = Math.min(fadeIn, fadeOut);
    const scale = 0.96 + 0.08 * t;

    const quote = (state.openingQuote || "I wrote 'I love you' thousands of times… till the letter became you.").trim();
    const accent = THEMES[state.theme].accent;

    sceneCtx.save();
    sceneCtx.translate(viewWidth * 0.5, viewHeight * 0.5);
    sceneCtx.scale(scale, scale);
    sceneCtx.globalAlpha = alpha;

    const fSize = clamp(Math.min(viewWidth / 24, 44), 20, 46);
    sceneCtx.font = `italic 500 ${fSize.toFixed(1)}px "Cormorant Garamond", Georgia, serif`;
    sceneCtx.textAlign = 'center';
    sceneCtx.textBaseline = 'middle';

    // Word-wrap gracefully into 1–2 lines
    const maxW = Math.min(viewWidth - 80, 760);
    const words = quote.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (sceneCtx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const lh = fSize * 1.28;
    const sy = -((lines.length - 1) * lh) * 0.5;
    sceneCtx.fillStyle = state.theme === 'white' ? '#ffffff' : accent;
    lines.forEach((ln, i) => {
      sceneCtx.fillText(ln, 0, sy + i * lh + Math.sin(t * 2 + i) * pulse * 2);
    });

    sceneCtx.restore();
  }

  // ---------------------------------------------------------------------------
  // Mode 1: Upgraded LOVE LETTER (Per-Pixel Photoreal Masking + Real Color Brush)
  // ---------------------------------------------------------------------------
  function renderLoveLetterMode(bounds, now, pulse, revealFraction) {
    const media = getActiveMediaSource();
    if (!media) return;

    const { startX, startY, drawW, drawH } = bounds;
    const { fontPx } = buildLoveLetterLayout(drawW, drawH);

    const bw = Math.max(1, Math.round(drawW));
    const bh = Math.max(1, Math.round(drawH));
    if (maskCanvas.width !== bw || maskCanvas.height !== bh) {
      maskCanvas.width = bw;
      maskCanvas.height = bh;
      colorCanvas.width = bw;
      colorCanvas.height = bh;
    }

    const theme = THEMES[state.theme];
    const [mr, mg, mb] = theme.mono;
    const brushR = state.brushRadius * (1 + pulse * 0.22);
    const bxLocal = state.brush.x - startX;
    const byLocal = state.brush.y - startY;

    // 1. Draw dense, bold multilingual typography mask (crisp high-coverage strokes!)
    maskCtx.clearRect(0, 0, bw, bh);
    maskCtx.font = `800 ${(fontPx * (1 + pulse * 0.045)).toFixed(1)}px "Inter", "Segoe UI", system-ui, sans-serif`;
    maskCtx.textBaseline = 'middle';
    maskCtx.textAlign = 'left';

    let closestWord = null;
    let closestDist = brushR * 0.85;
    const items = state.wordItems;
    let visibleCount = 0;

    for (let i = 0; i < items.length; i++) {
      const wd = items[i];
      if (revealFraction < 0.999 && wd.order > revealFraction) continue;
      visibleCount++;

      const wx = wd.x + wd.w * 0.5;
      const wy = wd.y;
      let near = 0;
      if (brushR > 4 && bxLocal > -brushR && bxLocal < bw + brushR && byLocal > -brushR && byLocal < bh + brushR) {
        const d = Math.hypot(wx - bxLocal, wy - byLocal);
        if (d < brushR * 1.45) {
          near = Math.exp(-(d * d) / (brushR * brushR * 0.55));
          if (d < closestDist) {
            closestDist = d;
            closestWord = wd;
          }
        }
      }

      const lift = near * (6 + pulse * 4) * Math.sin(now * 0.0028 + wd.seed);
      maskCtx.globalAlpha = clamp(0.92 + near * 0.08, 0, 1);
      maskCtx.fillStyle = '#ffffff';
      maskCtx.fillText(wd.text, wd.x, wd.y - lift);
    }
    maskCtx.globalAlpha = 1;
    state.hoveredWord = closestWord;

    // 2. Build razor-sharp Per-Pixel Monochrome image buffer (Safari ctx.filter safe!)
    colorCtx.clearRect(0, 0, bw, bh);
    const brightBoost = Math.round(112 + pulse * 26 - state.threshold * 28);
    const contrastPct = Math.round(state.contrast * 108 + state.threshold * 75);
    if (SUPPORTS_CTX_FILTER) {
      colorCtx.filter = `grayscale(100%) contrast(${contrastPct}%) brightness(${Math.max(85, brightBoost)}%)`;
      colorCtx.drawImage(media.el, 0, 0, bw, bh);
      colorCtx.filter = 'none';
    } else {
      // Software fallback for iOS Safari / WebViews without CanvasRenderingContext2D.filter
      colorCtx.drawImage(media.el, 0, 0, bw, bh);
      try {
        const imgD = colorCtx.getImageData(0, 0, bw, bh);
        const d = imgD.data;
        const cFac = contrastPct / 100;
        const bFac = Math.max(85, brightBoost) / 100;
        for (let i = 0; i < d.length; i += 4) {
          let lum = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * bFac;
          lum = (lum - 128) * cFac + 128;
          const v = lum < 0 ? 0 : lum > 255 ? 255 : lum;
          d[i] = v; d[i + 1] = v; d[i + 2] = v;
        }
        colorCtx.putImageData(imgD, 0, 0);
      } catch (_) {}
    }

    // Subtle theme tint multiply so Velvet Rose / Warm Cream / Neon look cohesive
    if (state.theme !== 'white') {
      colorCtx.globalCompositeOperation = 'multiply';
      colorCtx.fillStyle = `rgb(${mr}, ${mg}, ${mb})`;
      colorCtx.fillRect(0, 0, bw, bh);
      colorCtx.globalCompositeOperation = 'source-over';
    }

    // 3. Paint vibrant REAL RGB photo/video color with a silky feathered radial brush!
    if (brushR > 4 && bxLocal > -brushR * 1.5 && bxLocal < bw + brushR * 1.5 && byLocal > -brushR * 1.5 && byLocal < bh + brushR * 1.5) {
      if (brushCanvas.width !== bw || brushCanvas.height !== bh) {
        brushCanvas.width = bw;
        brushCanvas.height = bh;
      }

      brushCtx.clearRect(0, 0, bw, bh);
      brushCtx.globalCompositeOperation = 'source-over';
      if (SUPPORTS_CTX_FILTER) {
        brushCtx.filter = `contrast(${Math.round(clamp(state.contrast * 94, 88, 175))}%) saturate(140%) brightness(${Math.round(110 + pulse * 26)}%)`;
        brushCtx.drawImage(media.el, 0, 0, bw, bh);
        brushCtx.filter = 'none';
      } else {
        brushCtx.drawImage(media.el, 0, 0, bw, bh);
      }

      // Feather real color smoothly outward from the brush center
      const featR = brushR * 1.4;
      const feat = brushCtx.createRadialGradient(bxLocal, byLocal, brushR * 0.15, bxLocal, byLocal, featR);
      feat.addColorStop(0, 'rgba(255,255,255,1)');
      feat.addColorStop(0.48, 'rgba(255,255,255,0.88)');
      feat.addColorStop(1, 'rgba(255,255,255,0)');
      brushCtx.globalCompositeOperation = 'destination-in';
      brushCtx.fillStyle = feat;
      brushCtx.fillRect(0, 0, bw, bh);
      brushCtx.globalCompositeOperation = 'source-over';

      colorCtx.drawImage(brushCanvas, 0, 0);

      // Soft ambient glow halo around the active color brush
      const aura = sceneCtx.createRadialGradient(
        state.brush.x, state.brush.y, 0,
        state.brush.x, state.brush.y, brushR * 1.3
      );
      aura.addColorStop(0, `rgba(${theme.scan}, ${(0.16 + pulse * 0.12).toFixed(3)})`);
      aura.addColorStop(1, `rgba(${theme.scan}, 0)`);
      sceneCtx.fillStyle = aura;
      sceneCtx.beginPath();
      sceneCtx.arc(state.brush.x, state.brush.y, brushR * 1.3, 0, Math.PI * 2);
      sceneCtx.fill();

      // Occasional gentle rising sparkle particles from the color brush
      if (Math.random() < 0.45 + pulse * 0.35) {
        spawnSparkles(state.brush.x, state.brush.y, 1, theme.accent);
      }
    }

    // 4. Optional soft photo/video underlay behind word gaps for crystal-clear facial definition
    if (state.clarity > 0.005) {
      sceneCtx.save();
      sceneCtx.globalAlpha = state.clarity * clamp(0.25 + 0.75 * revealFraction, 0, 1);
      sceneCtx.drawImage(colorCanvas, startX, startY, drawW, drawH);
      sceneCtx.restore();
    }

    // 5. Composite razor-sharp photo/video strictly INSIDE the bold floating word shapes!
    maskCtx.globalCompositeOperation = 'source-in';
    maskCtx.drawImage(colorCanvas, 0, 0);
    maskCtx.globalCompositeOperation = 'source-over';

    sceneCtx.drawImage(maskCanvas, startX, startY, drawW, drawH);

    // 6. Render delicate floating sparkles
    renderSparkles(sceneCtx);

    // Return live word count for subtle HUD pill
    return visibleCount;
  }

  // ---------------------------------------------------------------------------
  // Modes 2, 3, 4: Word Grid, Dot-Matrix & Classic ASCII
  // ---------------------------------------------------------------------------
  function mapLuminance(raw, pulse) {
    if (raw <= state.threshold) return 0;
    let v = (raw - state.threshold) / Math.max(0.05, 1 - state.threshold);
    v = Math.pow(clamp(v, 0, 1), 1 / Math.max(0.25, state.contrast * 0.78));
    if (state.contrast > 1) v = clamp((v - 0.5) * state.contrast + 0.5, 0, 1);
    return pulse > 0.01 ? clamp(v * (1 + pulse * 0.32), 0, 1.25) : v;
  }

  function renderGridModes(bounds, pulse, revealFraction) {
    const media = getActiveMediaSource();
    if (!media || state.cols <= 0) return 0;

    if (state.mediaType === 'video') {
      extractGrid(media.el, state.cols, state.rows);
    }
    if (!state.lumaGrid || !state.rgbGrid) return 0;

    const { startX, startY, drawW, drawH } = bounds;
    const cols = state.cols;
    const rows = state.rows;
    const cellW = drawW / cols;
    const cellH = drawH / rows;
    const grid = state.lumaGrid;
    const rgb = state.rgbGrid;
    const theme = THEMES[state.theme];
    const [mr, mg, mb] = theme.mono;
    const brushR = state.brushRadius * (1 + pulse * 0.22);
    const customStr = state.phraseSource === 'multi'
      ? LOVE_PHRASES.map((p) => p.text).join(' · ') + ' · '
      : state.customText || 'love · ';
    const strLen = customStr.length;
    const rampMax = ASCII_RAMP.length - 1;
    const revealRow = revealFraction < 0.999 ? revealFraction * (rows + 2) : rows + 10;

    if (state.mode === 'dots') {
      const maxR = Math.min(cellW, cellH) * 0.49;
      for (let y = 0; y < rows; y++) {
        if (y > revealRow) break;
        const cy = startY + (y + 0.5) * cellH;
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const v = mapLuminance(grid[i], pulse);
          if (v <= 0.02) continue;
          const cx = startX + (x + 0.5) * cellW;
          const near = brushR > 4 ? Math.exp(-((cx - state.brush.x) ** 2 + (cy - state.brush.y) ** 2) / (brushR * brushR * 0.6)) : 0;
          const ri = i * 3;
          let r = mr; let g = mg; let b = mb;
          if (state.theme === 'neon') {
            const t = clamp(v * 1.1 + pulse * 0.16 - 0.15, 0, 1);
            r = Math.round(lerp(theme.mid[0], mr, t));
            g = Math.round(lerp(theme.mid[1], mg, t));
            b = Math.round(lerp(theme.mid[2], mb, t));
          }
          r = Math.round(lerp(r, rgb[ri], near));
          g = Math.round(lerp(g, rgb[ri + 1], near));
          b = Math.round(lerp(b, rgb[ri + 2], near));

          const rad = Math.min(maxR * 1.16, maxR * Math.pow(clamp(v, 0, 1), 0.72) * (1 + pulse * 0.22 + near * 0.14));
          sceneCtx.fillStyle = `rgba(${r},${g},${b},${clamp(v, 0, 1).toFixed(3)})`;
          sceneCtx.beginPath();
          sceneCtx.arc(cx, cy, rad, 0, Math.PI * 2);
          sceneCtx.fill();
        }
      }
      return cols * rows;
    }

    // Word Grid or ASCII
    const isWord = state.mode === 'wordmatrix';
    const fontSize = Math.max(5.5, Math.min(cellH * 1.05, cellW * 1.62)) * (1 + pulse * 0.14);
    sceneCtx.font = `600 ${fontSize.toFixed(1)}px "JetBrains Mono", monospace`;
    sceneCtx.textAlign = 'center';
    sceneCtx.textBaseline = 'middle';
    let ci = 0;

    for (let y = 0; y < rows; y++) {
      if (y > revealRow) break;
      const cy = startY + (y + 0.5) * cellH;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const v = mapLuminance(grid[i], pulse);
        const ch = isWord ? customStr[ci % strLen] : ASCII_RAMP[Math.min(rampMax, Math.floor(clamp(v, 0, 1) * rampMax))];
        ci++;
        if (v <= 0.025 || ch === ' ') continue;
        const cx = startX + (x + 0.5) * cellW;
        const near = brushR > 4 ? Math.exp(-((cx - state.brush.x) ** 2 + (cy - state.brush.y) ** 2) / (brushR * brushR * 0.6)) : 0;
        const ri = i * 3;
        const r = Math.round(lerp(mr, rgb[ri], near));
        const g = Math.round(lerp(mg, rgb[ri + 1], near));
        const b = Math.round(lerp(mb, rgb[ri + 2], near));
        sceneCtx.fillStyle = `rgba(${r},${g},${b},${clamp(Math.pow(clamp(v, 0, 1), 0.85), 0, 1).toFixed(3)})`;
        sceneCtx.fillText(ch, cx, cy);
      }
    }
    return cols * rows;
  }

  // ---------------------------------------------------------------------------
  // Subtle Cinematic Floating Language Label + Word Counter HUD (Canvas-rendered)
  // ---------------------------------------------------------------------------
  function renderCanvasOverlays(visibleCount) {
    if (!state.hasMedia || state.mode !== 'love') return;
    const theme = THEMES[state.theme];

    // Whisper-subtle bottom-left word counter during fullscreen/reel
    if (state.sequencePhase === 'zoom' || state.sequencePhase === 'complete') {
      sceneCtx.save();
      sceneCtx.font = '500 11px "JetBrains Mono", monospace';
      sceneCtx.textAlign = 'left';
      sceneCtx.textBaseline = 'bottom';
      sceneCtx.fillStyle = 'rgba(255, 240, 248, 0.52)';
      const langTxt = state.phraseSource === 'multi' ? ' · 24 languages' : '';
      sceneCtx.fillText(`${visibleCount.toLocaleString()} words${langTxt}`, 20, viewHeight - 18);
      sceneCtx.restore();
    }

    // Floating language pill near the active color brush
    if (state.hoveredWord && state.brush.x > 0 && state.phraseSource === 'multi' && state.brushRadius > 10) {
      const wd = state.hoveredWord;
      const label = `${wd.lang}  ·  ${wd.text}`;
      sceneCtx.save();
      sceneCtx.font = '500 11px "Inter", sans-serif';
      const tw = sceneCtx.measureText(label).width;
      const px = clamp(state.brush.x + 18, 16, viewWidth - tw - 36);
      const py = clamp(state.brush.y - 34, 16, viewHeight - 40);

      drawRoundedRect(sceneCtx, px, py, tw + 20, 24, 999);
      sceneCtx.fillStyle = 'rgba(12, 8, 16, 0.72)';
      sceneCtx.fill();
      sceneCtx.strokeStyle = `rgba(${theme.scan}, 0.42)`;
      sceneCtx.lineWidth = 1;
      sceneCtx.stroke();

      sceneCtx.fillStyle = '#fff5fa';
      sceneCtx.textAlign = 'left';
      sceneCtx.textBaseline = 'middle';
      sceneCtx.fillText(label, px + 10, py + 12.5);
      sceneCtx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // Optical Bloom Composite (Fast Offscreen Blur)
  // ---------------------------------------------------------------------------
  function compositeWithBloom(pulse, bgHex) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sceneCanvas, 0, 0);

    const eff = state.glowStrength * (0.42 + pulse * 0.65);
    if (eff > 0.03) {
      glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
      if (SUPPORTS_CTX_FILTER) {
        glowCtx.filter = `blur(${clamp(3 + eff * 3.0, 2, 10).toFixed(1)}px)`;
        glowCtx.drawImage(sceneCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
        glowCtx.filter = 'none';
      } else {
        // Fast bilinear downsampled bloom fallback for iOS Safari without ctx.filter
        glowCtx.imageSmoothingEnabled = true;
        glowCtx.imageSmoothingQuality = 'high';
        glowCtx.drawImage(sceneCanvas, 0, 0, glowCanvas.width, glowCanvas.height);
      }

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(eff * (SUPPORTS_CTX_FILTER ? 0.36 : 0.24), 0, 0.85);
      ctx.drawImage(glowCanvas, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------------------
  // Start Cinematic Reel Sequence:
  // Cursor IDE (silent) → Song Starts + Opening Quote → Zoom-Out + Auto Color Brush
  // ---------------------------------------------------------------------------
  // Synchronously unlock Web Audio + media playback inside the user's tap gesture (CRITICAL for iPhone Safari & Android Chrome!)
  function unlockMediaInGesture() {
    ensureAudioContext();
    if (state.hasAudio && audioEl.src) {
      audioEl.muted = true;
      const p = audioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          // Stay paused at 0:00 until Phase 2 (only if coding intro hasn't already finished)
          if (state.sequencePhase === 'idle' || state.sequencePhase === 'coding') {
            audioEl.pause();
            try { audioEl.currentTime = 0; } catch (_) {}
          }
          audioEl.muted = false;
        }).catch(() => {
          audioEl.muted = false;
        });
      } else {
        audioEl.muted = false;
      }
    }
    if (state.mediaType === 'video' && videoEl.src) {
      videoEl.muted = true;
      const vp = videoEl.play();
      if (vp && typeof vp.then === 'function') {
        vp.then(() => {
          if (state.sequencePhase === 'idle' || state.sequencePhase === 'coding') {
            videoEl.pause();
            try { videoEl.currentTime = 0; } catch (_) {}
          }
          videoEl.muted = !state.useVideoAudio;
        }).catch(() => {
          videoEl.muted = !state.useVideoAudio;
        });
      } else {
        videoEl.muted = !state.useVideoAudio;
      }
    }
  }

  function startCinematicReel() {
    // 1. Unlock audio synchronously FIRST — before any async call loses the mobile gesture token!
    unlockMediaInGesture();

    if (!state.hasMedia) {
      if (IS_VIEWER) {
        state.pendingViewerStart = true;
        if (viewerGateHint) viewerGateHint.textContent = 'loading… one moment';
        return;
      }
      showToast('Upload a photo or video first', 2600);
      return;
    }

    // 2. Non-blocking fullscreen request (skip on iOS where element fullscreen is unsupported)
    if (!IS_MOBILE && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    setUiHidden(true, true);

    state.isPlaying = false;
    updatePlayButtonUI();

    const active = getActiveAudioElement();
    const rawDur = active.duration && Number.isFinite(active.duration) && active.duration > 2
      ? active.duration
      : (state.mediaType === 'video' && Number.isFinite(videoEl.duration) && videoEl.duration > 2 ? videoEl.duration : 12);

    state.codeIntroDuration = rawDur < 6 ? 4.8 : 6.2;
    state.quoteDuration = Math.min(2.8, Math.max(1.8, rawDur * 0.22));
    state.zoomDuration = Math.max(3.5, rawDur - state.quoteDuration);
    state.audioStartedForReel = false;
    state.maxReelElapsed = 0;
    state.autoTour = true;
    autoBrushBtn && autoBrushBtn.classList.add('active');
    autoBrushLabel && (autoBrushLabel.textContent = 'Tour');
    viewerReplayBtn && (viewerReplayBtn.hidden = true);
    state.sparkles = [];

    buildCodeLines();
    state.sequencePhase = 'coding';
    state.sequenceStartTime = performance.now();
    state.revealActive = false;
  }

  // ---------------------------------------------------------------------------
  // Main 60fps Loop
  // ---------------------------------------------------------------------------
  function renderFrame(now) {
    updateAudioEnergy();
    const pulse = state.beatPulse;
    const theme = THEMES[state.theme];

    sceneCtx.fillStyle = theme.bg;
    sceneCtx.fillRect(0, 0, viewWidth, viewHeight);

    // Never reveal the portrait behind the Viewer "Tap to Begin" screen (media still preloads in background)
    if (IS_VIEWER && state.sequencePhase === 'idle') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      requestAnimationFrame(renderFrame);
      return;
    }

    // PHASE 1: Realistic Cursor IDE Window (silent, razor-sharp no bloom wash)
    if (state.sequencePhase === 'coding') {
      const elapsed = (now - state.sequenceStartTime) / 1000;
      if (elapsed < state.codeIntroDuration) {
        renderCursorIDEIntro(elapsed, now);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(sceneCanvas, 0, 0);
        requestAnimationFrame(renderFrame);
        return;
      }

      // Coding finished → START SONG & VIDEO AT 0:00 + Transition to Opening Quote!
      state.sequencePhase = 'quote';
      state.reelStartTime = now;
      state.maxReelElapsed = 0;

      if (!state.audioStartedForReel) {
        state.audioStartedForReel = true;
        const useVidAudio = state.mediaType === 'video' && state.useVideoAudio;
        ensureAudioContext();
        if (state.mediaType === 'video') {
          try { videoEl.currentTime = 0; } catch (_) {}
          videoEl.muted = !useVidAudio;
          videoEl.play().catch(() => {});
        }
        if (useVidAudio) {
          state.isPlaying = true;
          updatePlayButtonUI();
        } else if (state.hasAudio && audioEl.src) {
          try { audioEl.currentTime = 0; } catch (_) {}
          audioEl.play().then(() => { state.isPlaying = true; updatePlayButtonUI(); }).catch(() => {});
        }
      }
    }

    // PHASE 2: Poetic One-Sentence Opening (while song starts playing!)
    if (state.sequencePhase === 'quote') {
      const active = getActiveAudioElement();
      const reelElapsed = state.isPlaying && active.currentTime > 0
        ? active.currentTime
        : (now - state.reelStartTime) / 1000;
      if (reelElapsed < state.quoteDuration) {
        renderOpeningQuote(reelElapsed, pulse);
        compositeWithBloom(pulse, theme.bg);
        requestAnimationFrame(renderFrame);
        return;
      }
      state.sequencePhase = 'zoom';
      buildLuminanceGrid(1);
    }

    if (!state.hasMedia) {
      sceneCtx.fillStyle = 'rgba(255, 224, 238, 0.5)';
      sceneCtx.font = 'italic 500 22px "Cormorant Garamond", serif';
      sceneCtx.textAlign = 'center';
      sceneCtx.textBaseline = 'middle';
      sceneCtx.fillText('Loading photo.jpg — or drop any photo or video here', viewWidth * 0.5, viewHeight * 0.5);
      ctx.drawImage(sceneCanvas, 0, 0);
      requestAnimationFrame(renderFrame);
      return;
    }

    // PHASE 3: Camera Zoom-Out (2.45x → 1.0x) + Density Emergence + Auto Color Brush Tour
    const bounds = computePortraitBounds();
    let zoomScale = 1.0;
    let revealFraction = 1.0;

    if (state.sequencePhase === 'zoom') {
      const active = getActiveAudioElement();
      const reelElapsed = state.isPlaying && active.currentTime > 0
        ? active.currentTime
        : (now - state.reelStartTime) / 1000;

      if (state.maxReelElapsed > state.quoteDuration + 1 && reelElapsed < state.maxReelElapsed - 0.5) {
        state.sequencePhase = 'complete';
        buildLuminanceGrid(state.targetCols);
        if (viewerReplayBtn) viewerReplayBtn.hidden = false;
      } else {
        state.maxReelElapsed = Math.max(state.maxReelElapsed, reelElapsed);
        const zt = clamp((reelElapsed - state.quoteDuration) / state.zoomDuration, 0, 1);
        const zEase = 1 - Math.pow(1 - zt, 2.2);
        zoomScale = lerp(2.45, 1.0, zEase);
        revealFraction = clamp(Math.pow(zt, 0.65), 0.04, 1);

        const nextCols = Math.max(1, Math.round(Math.pow(zt, 1.25) * state.targetCols));
        if (state.mode !== 'love' && nextCols !== state.lastSampledCols) {
          buildLuminanceGrid(nextCols);
        }

        if (zt >= 1) {
          state.sequencePhase = 'complete';
          buildLuminanceGrid(state.targetCols);
          if (viewerReplayBtn) viewerReplayBtn.hidden = false;
        }
      }
    } else if (state.revealActive) {
      const rt = clamp((now - state.revealStartTime) / 2200, 0, 1);
      revealFraction = 1 - Math.pow(1 - rt, 2.0);
      if (rt >= 1) state.revealActive = false;
    }

    updateBrushPosition(bounds, now);

    // Apply zoom camera transform cleanly around the portrait center
    sceneCtx.save();
    if (zoomScale > 1.001) {
      const cx = bounds.startX + bounds.drawW * 0.5;
      const cy = bounds.startY + bounds.drawH * 0.46; // gentle focus on eye/face center
      sceneCtx.translate(cx, cy);
      sceneCtx.scale(zoomScale, zoomScale);
      sceneCtx.translate(-cx, -cy);
    }

    let visibleCount = 0;
    if (state.mode === 'love') {
      visibleCount = renderLoveLetterMode(bounds, now, pulse, revealFraction) || 0;
    } else {
      visibleCount = renderGridModes(bounds, pulse, revealFraction) || 0;
    }
    sceneCtx.restore();

    renderCanvasOverlays(visibleCount);
    compositeWithBloom(pulse, theme.bg);
    requestAnimationFrame(renderFrame);
  }

  // ---------------------------------------------------------------------------
  // Exports: Save PNG & Record 60fps WebM with Audio
  // ---------------------------------------------------------------------------
  function savePngSnapshot() {
    const a = document.createElement('a');
    a.download = `epilogue-portrait-${Date.now()}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    showToast('Saved high-res PNG snapshot!');
  }

  function toggleRecording() {
    if (state.isRecording) {
      try { mediaRecorder.stop(); } catch (_) {}
      state.isRecording = false;
      recordBtn.classList.remove('recording');
      recordLabel.textContent = 'Rec';
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      showToast('WebM recording not supported in this browser', 2800);
      return;
    }
    ensureAudioContext();
    const tracks = [...canvas.captureStream(60).getVideoTracks()];
    if (audioCtx && analyser) {
      try {
        if (!mediaDest) {
          mediaDest = audioCtx.createMediaStreamDestination();
          analyser.connect(mediaDest);
        }
        tracks.push(...mediaDest.stream.getAudioTracks());
      } catch (_) {}
    }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) =>
      MediaRecorder.isTypeSupported(m)
    ) || '';
    try {
      mediaRecorder = new MediaRecorder(new MediaStream(tracks), { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 10_000_000 });
    } catch (_) {
      showToast('Failed to start recorder', 2400);
      return;
    }
    recordedChunks = [];
    mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mime || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `epilogue-reel-${Date.now()}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Saved WebM reel recording!', 2600);
    };
    mediaRecorder.start(250);
    state.isRecording = true;
    recordBtn.classList.add('recording');
    recordLabel.textContent = 'Stop';
    showToast('Recording started — press Stop to download WebM', 2200);
  }

  // ---------------------------------------------------------------------------
  // Supabase Live Sync (Viewer Fetch + Admin Auth & Publish)
  // ---------------------------------------------------------------------------
  function applyStateToAdminUI() {
    if (IS_VIEWER) return;
    modeButtons.forEach((b) => {
      const on = b.dataset.mode === state.mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    themeButtons.forEach((b) => b.classList.toggle('active', b.dataset.theme === state.theme));
    if (textOptionsRow) textOptionsRow.hidden = !(state.mode === 'love' || state.mode === 'wordmatrix');
    if (phraseMultiBtn) phraseMultiBtn.classList.toggle('active', state.phraseSource === 'multi');
    if (phraseCustomBtn) phraseCustomBtn.classList.toggle('active', state.phraseSource === 'custom');
    if (customTextInput) customTextInput.value = state.customText;
    if (openingQuoteInput) openingQuoteInput.value = state.openingQuote;
    if (densitySlider) { densitySlider.value = String(state.targetCols); densityValue.textContent = String(state.targetCols); }
    const clPct = Math.round(state.clarity * 100);
    if (claritySlider) { claritySlider.value = String(clPct); clarityValue.textContent = `${clPct}%`; }
    if (contrastSlider) { contrastSlider.value = String(state.contrast); contrastValue.textContent = state.contrast.toFixed(2); }
    if (thresholdSlider) { thresholdSlider.value = String(state.threshold); thresholdValue.textContent = state.threshold.toFixed(2); }
    if (brushSlider) { brushSlider.value = String(state.brushRadius); brushValue.textContent = String(state.brushRadius); }
    if (beatSlider) { beatSlider.value = String(state.beatSensitivity); beatValue.textContent = state.beatSensitivity.toFixed(2); }
    if (glowSlider) { glowSlider.value = String(state.glowStrength); glowValue.textContent = state.glowStrength.toFixed(2); }
    if (autoBrushBtn && autoBrushLabel) {
      autoBrushBtn.classList.toggle('active', state.autoTour);
      autoBrushLabel.textContent = state.autoTour ? 'Tour' : 'Mouse';
    }
    updateVideoAudioButtonUI();
  }

  function applyRemoteConfig(row) {
    if (!row) return;
    state.mode = row.mode || state.mode;
    state.theme = row.theme || state.theme;
    state.phraseSource = row.phrase_source || state.phraseSource;
    state.customText = typeof row.custom_text === 'string' ? row.custom_text : state.customText;
    state.openingQuote = typeof row.opening_quote === 'string' ? row.opening_quote : state.openingQuote;
    state.targetCols = Number(row.detail) || state.targetCols;
    state.clarity = clamp(Number(row.clarity ?? 24) / 100, 0, 0.65);
    state.contrast = Number(row.contrast) || state.contrast;
    state.threshold = Number(row.threshold ?? state.threshold);
    state.brushRadius = Number(row.brush_radius ?? state.brushRadius);
    state.beatSensitivity = Number(row.beat_sensitivity ?? state.beatSensitivity);
    state.glowStrength = Number(row.glow_strength ?? state.glowStrength);
    state.autoTour = row.auto_tour !== false;
    state.useVideoAudio = Boolean(row.use_video_audio);
    state.remoteMediaUrl = row.media_url || null;
    state.remoteAudioUrl = row.audio_url || null;
    state.wordLayoutKey = '';
    state.lastSampledCols = -1;

    applyStateToAdminUI();

    const bust = `?v=${encodeURIComponent(row.updated_at || Date.now())}`;
    if (row.media_url) {
      const mUrl = `${row.media_url}${row.media_url.includes('?') ? '&' : '?'}t=${encodeURIComponent(row.updated_at || Date.now())}`;
      const mName = row.media_name || (row.media_type === 'video' ? 'video.mp4' : 'photo.jpg');
      if (row.media_type === 'video') {
        loadVideoFromUrl(mUrl, mName.replace(/\.[^.]+$/, ''), false, mName);
      } else {
        loadImageFromUrl(mUrl, mName.replace(/\.[^.]+$/, ''), false, mName);
      }
    } else {
      loadImageFromUrl(`${DEFAULT_PHOTO_URL}${bust}`, 'photo.jpg', false, 'photo.jpg');
    }

    if (row.audio_url) {
      const aUrl = `${row.audio_url}${row.audio_url.includes('?') ? '&' : '?'}t=${encodeURIComponent(row.updated_at || Date.now())}`;
      const aName = row.audio_name || 'song.mp3';
      loadAudioFromUrl(aUrl, aName.replace(/\.[^.]+$/, ''), false, aName);
    } else {
      loadAudioFromUrl(`${DEFAULT_AUDIO_URL}${bust}`, 'song.mp3', false, 'song.mp3');
    }
  }

  async function fetchLiveConfig() {
    if (!sb || !SUPABASE_CFG) {
      loadImageFromUrl(DEFAULT_PHOTO_URL, 'photo.jpg', false, 'photo.jpg');
      loadAudioFromUrl(DEFAULT_AUDIO_URL, 'song.mp3', false, 'song.mp3');
      return;
    }

    try {
      const { data, error } = await sb
        .from(SUPABASE_CFG.table)
        .select('*')
        .eq('id', 1)
        .single();
      if (error || !data) throw error || new Error('No config row');
      applyRemoteConfig(data);
    } catch (err) {
      console.warn('Could not load live Supabase config, using local assets:', err);
      loadImageFromUrl(DEFAULT_PHOTO_URL, 'photo.jpg', false, 'photo.jpg');
      loadAudioFromUrl(DEFAULT_AUDIO_URL, 'song.mp3', false, 'song.mp3');
    }
  }

  function updateAuthUI() {
    if (!authStatusBtn) return;
    const signedIn = Boolean(state.currentUser);
    authStatusBtn.classList.toggle('btn-authed', signedIn);
    authStatusBtn.title = signedIn ? `Signed in as ${state.currentUser.email}` : 'Admin sign in';
    if (authSignOutBtn) authSignOutBtn.hidden = !signedIn;
    if (authSubmitBtn) authSubmitBtn.textContent = signedIn ? 'Switch / Re-login' : 'Sign In';
  }

  function openAuthModal(message = '') {
    if (!authModal) return;
    if (authErrorMsg) {
      authErrorMsg.hidden = !message;
      authErrorMsg.textContent = message;
    }
    authModal.hidden = false;
    setTimeout(() => authEmailInput?.focus(), 60);
  }

  function closeAuthModal() {
    if (!authModal) return;
    authModal.hidden = true;
    state.publishAfterLogin = false;
  }

  function extractStoragePath(publicUrl) {
    if (!publicUrl || !SUPABASE_CFG) return null;
    const marker = `/object/public/${SUPABASE_CFG.bucket}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return publicUrl.slice(idx + marker.length).split('?')[0];
  }

  async function publishToSupabase() {
    if (!sb || !SUPABASE_CFG) {
      showToast('Supabase client unavailable', 2800);
      return;
    }

    const { data: sessionData } = await sb.auth.getSession();
    state.currentUser = sessionData?.session?.user || null;
    updateAuthUI();

    if (!state.currentUser) {
      state.publishAfterLogin = true;
      openAuthModal('Sign in with your Supabase admin account to publish live.');
      return;
    }

    publishBtn.disabled = true;
    publishLabel.textContent = 'Publishing…';

    try {
      // 1. Atomically claim ownership on first publish (RLS allows only if owner_id is null or already ours)
      const { error: claimErr } = await sb
        .from(SUPABASE_CFG.table)
        .update({ owner_id: state.currentUser.id })
        .eq('id', 1);
      if (claimErr) throw new Error('Account is not authorized as owner for this project.');

      let nextMediaUrl = state.remoteMediaUrl;
      let nextAudioUrl = state.remoteAudioUrl;
      const oldMediaPath = extractStoragePath(state.remoteMediaUrl);
      const oldAudioPath = extractStoragePath(state.remoteAudioUrl);

      // 2. Upload fresh versioned media file if user changed it
      if (state.pendingMediaFile) {
        const file = state.pendingMediaFile;
        const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
        const newPath = `media-${Date.now()}.${ext}`;
        const { error: upErr } = await sb.storage
          .from(SUPABASE_CFG.bucket)
          .upload(newPath, file, { cacheControl: '3600', upsert: false, contentType: file.type || undefined });
        if (upErr) throw upErr;
        const { data: pub } = sb.storage.from(SUPABASE_CFG.bucket).getPublicUrl(newPath);
        nextMediaUrl = pub.publicUrl;
      }

      // 3. Upload fresh versioned audio file if user changed it
      if (state.pendingAudioFile) {
        const file = state.pendingAudioFile;
        const ext = (file.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '');
        const newPath = `audio-${Date.now()}.${ext}`;
        const { error: upErr } = await sb.storage
          .from(SUPABASE_CFG.bucket)
          .upload(newPath, file, { cacheControl: '3600', upsert: false, contentType: file.type || undefined });
        if (upErr) throw upErr;
        const { data: pub } = sb.storage.from(SUPABASE_CFG.bucket).getPublicUrl(newPath);
        nextAudioUrl = pub.publicUrl;
      }

      // 4. Push live settings + fresh media URLs to reel_state row 1
      const payload = {
        media_url: nextMediaUrl,
        media_type: state.mediaType,
        media_name: state.mediaFileName,
        audio_url: nextAudioUrl,
        audio_name: state.audioFileName,
        use_video_audio: state.useVideoAudio,
        mode: state.mode,
        theme: state.theme,
        phrase_source: state.phraseSource,
        custom_text: state.customText,
        opening_quote: state.openingQuote,
        detail: Math.round(state.targetCols),
        clarity: Math.round(state.clarity * 100),
        contrast: Number(state.contrast.toFixed(2)),
        threshold: Number(state.threshold.toFixed(2)),
        brush_radius: Math.round(state.brushRadius),
        beat_sensitivity: Number(state.beatSensitivity.toFixed(2)),
        glow_strength: Number(state.glowStrength.toFixed(2)),
        auto_tour: state.autoTour,
        updated_at: new Date().toISOString(),
      };

      const { error: saveErr } = await sb
        .from(SUPABASE_CFG.table)
        .update(payload)
        .eq('id', 1);
      if (saveErr) throw saveErr;

      // 5. Clean up replaced Storage files to keep bucket tidy
      const toDelete = [];
      if (state.pendingMediaFile && oldMediaPath && nextMediaUrl !== state.remoteMediaUrl) toDelete.push(oldMediaPath);
      if (state.pendingAudioFile && oldAudioPath && nextAudioUrl !== state.remoteAudioUrl) toDelete.push(oldAudioPath);
      if (toDelete.length) {
        sb.storage.from(SUPABASE_CFG.bucket).remove(toDelete).catch(() => {});
      }

      state.remoteMediaUrl = nextMediaUrl;
      state.remoteAudioUrl = nextAudioUrl;
      state.pendingMediaFile = null;
      state.pendingAudioFile = null;

      showToast('Published live! Same viewer link is now updated ✦', 3200);
    } catch (err) {
      console.error('Publish failed:', err);
      showToast(`Publish failed: ${err.message || 'Unknown error'}`, 3800);
    } finally {
      publishBtn.disabled = false;
      publishLabel.textContent = 'Publish Live';
    }
  }

  // ---------------------------------------------------------------------------
  // Event Bindings (Safe for both Viewer and Admin pages)
  // ---------------------------------------------------------------------------
  if (viewerStartBtn) {
    viewerStartBtn.addEventListener('click', () => {
      // Unlock audio immediately; only hide gate once media is ready so mobile 4G never flashes blank black!
      startCinematicReel();
      if (state.hasMedia) {
        viewerGate && viewerGate.classList.add('hidden');
      }
    });
  }
  if (viewerReplayBtn) {
    viewerReplayBtn.addEventListener('click', () => {
      viewerReplayBtn.hidden = true;
      startCinematicReel();
    });
  }

  if (startBtn) startBtn.addEventListener('click', startCinematicReel);
  if (playPauseBtn) playPauseBtn.addEventListener('click', togglePlayPause);
  if (replayBtn) replayBtn.addEventListener('click', () => startCinematicReel());

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      if (state.mode === m) return;
      state.mode = m;
      modeButtons.forEach((b) => {
        const on = b.dataset.mode === m;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
      if (textOptionsRow) textOptionsRow.hidden = !(m === 'love' || m === 'wordmatrix');
      state.sequencePhase = 'idle';
      state.lastSampledCols = -1;
      state.wordLayoutKey = '';
      buildLuminanceGrid(state.targetCols);
      triggerReveal();
    });
  });

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.theme;
      themeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  if (phraseMultiBtn) {
    phraseMultiBtn.addEventListener('click', () => {
      state.phraseSource = 'multi';
      phraseMultiBtn.classList.add('active');
      phraseCustomBtn.classList.remove('active');
      state.wordLayoutKey = '';
    });
  }

  if (phraseCustomBtn) {
    phraseCustomBtn.addEventListener('click', () => {
      state.phraseSource = 'custom';
      phraseCustomBtn.classList.add('active');
      phraseMultiBtn.classList.remove('active');
      state.wordLayoutKey = '';
      customTextInput?.focus();
    });
  }

  if (customTextInput) {
    customTextInput.addEventListener('input', () => {
      state.customText = customTextInput.value;
      if (state.phraseSource !== 'custom') {
        state.phraseSource = 'custom';
        phraseCustomBtn?.classList.add('active');
        phraseMultiBtn?.classList.remove('active');
      }
      state.wordLayoutKey = '';
    });
  }

  if (openingQuoteInput) {
    openingQuoteInput.addEventListener('input', () => {
      state.openingQuote = openingQuoteInput.value;
    });
  }

  // Sliders
  densitySlider?.addEventListener('input', () => {
    state.targetCols = Number(densitySlider.value);
    densityValue.textContent = String(state.targetCols);
    state.wordLayoutKey = '';
    if (state.sequencePhase === 'idle' || state.sequencePhase === 'complete') {
      buildLuminanceGrid(state.targetCols);
    }
  });
  claritySlider?.addEventListener('input', () => {
    state.clarity = Number(claritySlider.value) / 100;
    clarityValue.textContent = `${claritySlider.value}%`;
  });
  contrastSlider?.addEventListener('input', () => {
    state.contrast = Number(contrastSlider.value);
    contrastValue.textContent = state.contrast.toFixed(2);
  });
  thresholdSlider?.addEventListener('input', () => {
    state.threshold = Number(thresholdSlider.value);
    thresholdValue.textContent = state.threshold.toFixed(2);
  });
  brushSlider?.addEventListener('input', () => {
    state.brushRadius = Number(brushSlider.value);
    brushValue.textContent = String(state.brushRadius);
  });
  beatSlider?.addEventListener('input', () => {
    state.beatSensitivity = Number(beatSlider.value);
    beatValue.textContent = state.beatSensitivity.toFixed(2);
  });
  glowSlider?.addEventListener('input', () => {
    state.glowStrength = Number(glowSlider.value);
    glowValue.textContent = state.glowStrength.toFixed(2);
  });

  // Media Uploads & Drag-and-Drop (Admin)
  mediaInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    state.pendingMediaFile = f;
    const url = URL.createObjectURL(f);
    const short = f.name.replace(/\.[^.]+$/, '');
    if (f.type.startsWith('video/')) {
      loadVideoFromUrl(url, short, true, f.name);
      showToast(`Loaded video: ${f.name} (click Publish Live to push)`);
    } else {
      loadImageFromUrl(url, short, true, f.name);
      showToast(`Loaded image: ${f.name} (click Publish Live to push)`);
    }
  });

  audioInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    state.pendingAudioFile = f;
    loadAudioFromUrl(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, ''), true, f.name);
    showToast(`Loaded audio: ${f.name} (click Publish Live to push)`);
  });

  videoAudioBtn?.addEventListener('click', () => {
    if (state.mediaType !== 'video') return;
    state.useVideoAudio = !state.useVideoAudio;
    updateVideoAudioButtonUI();
    ensureAudioContext();
    if (state.useVideoAudio) {
      audioEl.pause();
      videoEl.muted = false;
      if (state.isPlaying) videoEl.play().catch(() => {});
      showToast('Audio synced to video sound');
    } else {
      videoEl.muted = true;
      if (state.isPlaying && state.hasAudio) audioEl.play().catch(() => {});
      showToast('Audio synced to external song');
    }
  });

  // Admin Publish & Auth Modal bindings
  publishBtn?.addEventListener('click', publishToSupabase);

  copyViewerBtn?.addEventListener('click', async () => {
    const viewerUrl = new URL('./', window.location.href).href;
    try {
      await navigator.clipboard.writeText(viewerUrl);
      showToast(`Copied viewer link: ${viewerUrl}`, 2600);
    } catch (_) {
      showToast(`Viewer link: ${viewerUrl}`, 3600);
    }
  });

  authStatusBtn?.addEventListener('click', () => openAuthModal());
  closeAuthModalBtn?.addEventListener('click', closeAuthModal);
  authModal?.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuthModal();
  });

  authForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sb) return;
    authErrorMsg.hidden = true;
    authSubmitBtn.disabled = true;

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    authSubmitBtn.disabled = false;

    if (error || !data?.user) {
      authErrorMsg.textContent = error?.message || 'Sign in failed.';
      authErrorMsg.hidden = false;
      return;
    }

    state.currentUser = data.user;
    updateAuthUI();
    const shouldPub = state.publishAfterLogin;
    closeAuthModal();
    showToast(`Signed in as ${data.user.email}`);
    if (shouldPub) publishToSupabase();
  });

  authSignOutBtn?.addEventListener('click', async () => {
    if (!sb) return;
    await sb.auth.signOut();
    state.currentUser = null;
    updateAuthUI();
    closeAuthModal();
    showToast('Signed out');
  });

  autoBrushBtn?.addEventListener('click', () => {
    state.autoTour = !state.autoTour;
    autoBrushBtn.classList.toggle('active', state.autoTour);
    autoBrushLabel.textContent = state.autoTour ? 'Tour' : 'Mouse';
  });

  savePngBtn?.addEventListener('click', savePngSnapshot);
  recordBtn?.addEventListener('click', toggleRecording);

  toggleParamsBtn?.addEventListener('click', () => {
    const hide = !paramsPanel.hidden;
    paramsPanel.hidden = hide;
    toggleParamsBtn.classList.toggle('active', !hide);
    toggleParamsBtn.setAttribute('aria-expanded', String(!hide));
  });

  fullscreenBtn?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => showToast('Press F11 for fullscreen'));
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  function setUiHidden(hidden, silent = false) {
    if (IS_VIEWER) {
      state.uiHidden = true;
      return;
    }
    state.uiHidden = hidden;
    document.body.classList.toggle('ui-hidden', hidden);
    if (hidden && !silent) showToast('UI hidden · Press H to restore', 1400);
  }

  hideUiBtn?.addEventListener('click', () => setUiHidden(true));
  document.addEventListener('fullscreenchange', () => {
    if (!IS_VIEWER && !document.fullscreenElement && state.uiHidden) setUiHidden(false, true);
  });

  // Mouse & Mobile Touch color brush tracking
  window.addEventListener('mousemove', (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
    state.mouse.active = true;
    state.mouse.lastMove = performance.now();
  });
  window.addEventListener('mouseleave', () => {
    state.mouse.active = false;
  });
  canvas.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (!t) return;
      state.mouse.x = t.clientX;
      state.mouse.y = t.clientY;
      state.mouse.active = true;
      state.mouse.lastMove = performance.now();
    },
    { passive: true }
  );
  canvas.addEventListener(
    'touchmove',
    (e) => {
      const t = e.touches[0];
      if (!t) return;
      state.mouse.x = t.clientX;
      state.mouse.y = t.clientY;
      state.mouse.active = true;
      state.mouse.lastMove = performance.now();
    },
    { passive: true }
  );
  canvas.addEventListener(
    'touchend',
    () => {
      state.mouse.lastMove = performance.now() - 1200;
    },
    { passive: true }
  );

  // Drag & drop (Admin only)
  if (!IS_VIEWER && dropOverlay) {
    let dragDepth = 0;
    window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; dropOverlay.classList.add('visible'); });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('dragleave', (e) => { e.preventDefault(); dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) dropOverlay.classList.remove('visible'); });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      dropOverlay.classList.remove('visible');
      Array.from(e.dataTransfer?.files || []).forEach((f) => {
        const short = f.name.replace(/\.[^.]+$/, '');
        if (f.type.startsWith('video/')) {
          state.pendingMediaFile = f;
          loadVideoFromUrl(URL.createObjectURL(f), short, true, f.name);
        } else if (f.type.startsWith('image/')) {
          state.pendingMediaFile = f;
          loadImageFromUrl(URL.createObjectURL(f), short, true, f.name);
        } else if (f.type.startsWith('audio/')) {
          state.pendingAudioFile = f;
          loadAudioFromUrl(URL.createObjectURL(f), short, true, f.name);
        }
      });
    });
  }

  // Audio progress scrub (Admin)
  progressTrack?.addEventListener('click', (e) => {
    const active = getActiveAudioElement();
    if (!active.duration || !Number.isFinite(active.duration)) return;
    const rect = progressTrack.getBoundingClientRect();
    active.currentTime = clamp((e.clientX - rect.left) / rect.width, 0, 1) * active.duration;
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (!IS_VIEWER && k === 'h') { e.preventDefault(); setUiHidden(!state.uiHidden); }
    else if (k === ' ') { e.preventDefault(); togglePlayPause(); }
    else if (k === 'r') { e.preventDefault(); startCinematicReel(); }
  });

  window.addEventListener('resize', resizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resizeCanvas);
  }

  // Bootstrap
  resizeCanvas();
  if (sb && !IS_VIEWER) {
    sb.auth.getSession().then(({ data }) => {
      state.currentUser = data?.session?.user || null;
      updateAuthUI();
    });
  }
  fetchLiveConfig();
  requestAnimationFrame(renderFrame);
})();
