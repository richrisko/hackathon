const DISCORD_REDIRECT_URL = "discord.html";

    const MAX_MATCH_SECONDS = 120;
    const RESPAWN_MS = 3000;
    const ROUND_OVER_MS = 3200;

    const BOT_NAMES = [
      "Kuba_CZ",
      "VojtaPvP",
      "Marek_Sk",
      "Filip99",
      "Tomas_MC",
      "Adam_Pro",
      "Lukas_123",
      "David_Craft"
    ];

    const canvas = document.getElementById("screen");
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;


    const ITEM_PALETTES = {
      compass: { "1": "#ffd166", "2": "#ff4d6d", "3": "#435378", "4": "#1c2541" },
      sword: { "1": "#72efdd", "2": "#e0fbfc", "3": "#3a506b", "4": "#ffd166" },
      bed: { "1": "#d94e4e", "2": "#ffffff", "3": "#ff8787", "4": "#6e472b" },
      wool: { "1": "#d8e0eb", "2": "#ffffff", "3": "#99a7bd" },
      shears: { "1": "#eef4fc", "2": "#9aa6b8", "3": "#5c677d", "4": "#ffd166" },
      grassBlock: { "1": "#45a14d", "2": "#63c76b", "3": "#6e472b", "4": "#4f321d" },
      dirtBlock: { "1": "#6e472b", "2": "#845736", "3": "#4f321d" },
      stoneBlock: { "1": "#69758c", "2": "#8d99ae", "3": "#434c5e" },
      chest: { "1": "#9e622b", "2": "#bf7e3b", "3": "#4f2e12", "4": "#ffd166" }
    };
    const BEDWARS_ISLANDS = [
      { x: 16,  y: 288, w: 144, h: 32, kind: "base-blue" },
      { x: 192, y: 256, w: 48,  h: 32, kind: "step" },
      { x: 272, y: 240, w: 96,  h: 32, kind: "mid" },
      { x: 400, y: 256, w: 48,  h: 32, kind: "step" },
      { x: 480, y: 288, w: 144, h: 32, kind: "base-red" }
    ];

    const BLUE_BED_POS = { x: 32, y: 272 };
    const RED_BED_POS = { x: 592, y: 272 };
    const LOBBY_PORTAL = { x: 206, y: 134, w: 68, h: 90 };
    const GO_BANNER_STORAGE_KEY = "quizvy-go-banner-count";

    function loadGoBannerCount() {
      try {
        const savedCount = Number(window.sessionStorage.getItem(GO_BANNER_STORAGE_KEY) || 0);
        return Number.isFinite(savedCount) ? Math.max(0, Math.min(3, Math.floor(savedCount))) : 0;
      } catch (error) {
        console.warn("JEDEME counter could not be loaded.", error);
        return 0;
      }
    }

    const LOBBY_PLATFORMS = [
      { x: 0,   y: 224, w: 480, h: 46, kind: "lobby-ground" },
      { x: 80,  y: 192, w: 48,  h: 16, kind: "stone-ledge" },
      { x: 352, y: 192, w: 48,  h: 16, kind: "stone-ledge" }
    ];

    const STARS = Array.from({ length: 48 }, (_, i) => ({
      x: (i * 73 + 19) % 480,
      y: (i * 37 + 11) % 135,
      phase: i * 0.7
    }));


    function createBot(name, x, y, team, spawnX, spawnY) {
      return {
        name,
        team,
        x,
        y,
        spawnX,
        spawnY,
        vx: 0,
        vy: 0,
        facing: team === "blue" ? 1 : -1,
        grounded: true,
        isMoving: false,
        jumpingGap: false,
        combatStyle: null,
        hp: 20,
        maxHp: 20,
        attackCooldown: 0,
        swingTimer: 0,
        hurtTimer: 0,
        bridgeCooldown: 0,
        gapAction: null,
        gapBridgeCount: 0,
        gapBridgeTarget: 1,
        respawning: false,
        respawnMs: 0,
        eliminated: false
      };
    }

    const state = {
      mode: "lobby", // "lobby" | "searching" | "countdown" | "match" | "round_over" | "chat"
      animTime: 0,
      hitStopUntil: 0,
      searchMs: 0,
      countdownMs: 0,
      countdownValue: 0,
      goBannerCount: loadGoBannerCount(),
      showGoBanner: false,
      cameraIntroStartedAt: 0,
      matchElapsedMs: 0,
      matchSecondsLeft: MAX_MATCH_SECONDS,
      roundOverMs: 0,
      roundResult: { title: "", subtitle: "", color: "#ffd166", outcome: "win" },
      selectedSlot: 0,
      gamesPlayed: 0,
      lastBotStyleId: null,
      pastOpponents: [],
      currentBot: null,
      chatBot: null,
      chatStep: 0,
      externalInviteStarted: false,
      beds: {
        blueAlive: true,
        redAlive: true,
        blueHp: 5,
        redHp: 5,
        redFlash: 0,
        blueFlash: 0
      },
      player: {
        x: 72,
        y: 202,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        isMoving: false,
        hp: 20,
        maxHp: 20,
        attackCooldown: 0,
        swingTimer: 0,
        hurtTimer: 0,
        respawning: false,
        respawnMs: 0,
        eliminated: false
      },
      enemies: [],
      woolBlocks: [],
      particles: [],
      mouse: { x: 240, y: 135, active: false },
      keys: {}
    };

    function getViewMetrics() {
      if (state.mode === "countdown" || state.mode === "match" || state.mode === "round_over") {
        return { vw: 640, vh: 360, scale: 3 };
      }
      return { vw: 480, vh: 270, scale: 4 };
    }

    const coarsePointerQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)")
      : null;

    function isMobileDevice() {
      return window.innerWidth <= 760 || Boolean(coarsePointerQuery && coarsePointerQuery.matches);
    }

    function getGameCamera() {
      const inGame = state.mode === "countdown" || state.mode === "match" || state.mode === "round_over";
      const mobileLandscape = isMobileDevice() &&
        window.matchMedia("(orientation: landscape)").matches;
      if (!inGame || !mobileLandscape || state.mode === "countdown") {
        return { x: 0, y: 0, zoom: 1 };
      }

      const targetZoom = 1.7;
      const introProgress = state.mode === "match" && state.cameraIntroStartedAt
        ? Math.max(0, Math.min(1, (performance.now() - state.cameraIntroStartedAt) / 1200))
        : 1;
      const easedProgress = 1 - Math.pow(1 - introProgress, 3);
      const zoom = 1 + (targetZoom - 1) * easedProgress;
      const { vw, vh } = getViewMetrics();
      const worldWidth = 640;
      const worldHeight = 360;
      const viewWidth = vw / zoom;
      const viewHeight = vh / zoom;
      const targetX = state.player.x + 8 - viewWidth / 2;
      const minX = Math.min(0, targetX * easedProgress);
      const x = Math.max(minX, Math.min(worldWidth - viewWidth, targetX));
      const targetY = state.player.y + 11 - viewHeight / 2;
      const maxY = worldHeight - viewHeight / 2;
      const y = Math.max(0, Math.min(maxY, targetY * easedProgress));
      return { x, y, zoom };
    }

    const hotbarEl = document.getElementById("hotbar");
    const chatLog = document.getElementById("chat-log");
    const choicesEl = document.getElementById("choices");
    const redirectArea = document.getElementById("redirect-area");
    const modal = document.getElementById("tutorial-modal");
    const touchControlsEl = document.getElementById("touch-controls");
    const bedBreakBannerEl = document.getElementById("bed-break-banner");
    const bedBreakSubtitleEl = document.getElementById("bed-break-subtitle");
    const fullscreenButton = document.getElementById("fullscreen-toggle");
    const lockCardEl = document.getElementById("game-lock-card");
    const lockResumeButton = document.getElementById("lock-resume-chat");

