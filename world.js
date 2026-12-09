    let platformCacheMode = null;
    let platformCacheWoolBlocks = null;
    let platformCacheWoolCount = -1;
    let activePlatformsCache = [];
    let solidPlatformsCache = [];
    let occupiedCellsCache = new Set();

    function updatePlatformCache() {
      const cacheIsValid =
        platformCacheMode === state.mode &&
        platformCacheWoolBlocks === state.woolBlocks &&
        platformCacheWoolCount === state.woolBlocks.length;
      if (cacheIsValid) return;

      if (state.mode === "lobby" || state.mode === "searching" || state.mode === "chat") {
        activePlatformsCache = LOBBY_PLATFORMS;
      } else {
        const woolPlatforms = state.woolBlocks.map(b => ({ x: b.x, y: b.y, w: 16, h: 16, kind: "wool" }));
        activePlatformsCache = [...BEDWARS_ISLANDS, ...woolPlatforms];
      }

      solidPlatformsCache = activePlatformsCache.filter(p => p.kind !== "stone-ledge");
      occupiedCellsCache = new Set();
      BEDWARS_ISLANDS.forEach(island => {
        for (let x = island.x; x < island.x + island.w; x += 16) {
          for (let y = island.y; y < island.y + island.h; y += 16) {
            occupiedCellsCache.add(`${x},${y}`);
          }
        }
      });
      state.woolBlocks.forEach(block => occupiedCellsCache.add(`${block.x},${block.y}`));
      platformCacheMode = state.mode;
      platformCacheWoolBlocks = state.woolBlocks;
      platformCacheWoolCount = state.woolBlocks.length;
    }

    function getActivePlatforms() {
      updatePlatformCache();
      return activePlatformsCache;
    }

    function getSolidPlatforms() {
      updatePlatformCache();
      return solidPlatformsCache;
    }

    function spawnParticles(x, y, color, count = 6) {
      for (let i = 0; i < count; i++) {
        state.particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 2.8,
          vy: -Math.random() * 2.4 - 0.3,
          life: 14 + Math.floor(Math.random() * 12),
          maxLife: 26,
          color,
          size: Math.random() > 0.5 ? 2 : 1
        });
      }
    }

    function spawnBedBreakBurst(x, y, team) {
      const palette = team === "red"
        ? ["#ff646d", "#ffd166", "#ffffff"]
        : ["#4cc9f0", "#74d0ff", "#ffffff"];
      const particleCount = 42;
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        const speed = 1.8 + Math.random() * 3.6;
        const life = 30 + Math.floor(Math.random() * 16);
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          color: palette[i % palette.length],
          size: 2 + Math.floor(Math.random() * 2)
        });
      }
      spawnParticles(x, y, "#ffffff", 18);
    }

    function triggerBedBreakMoment(team) {
      const bedPosition = team === "red" ? RED_BED_POS : BLUE_BED_POS;
      state.hitStopUntil = performance.now() + 120;
      spawnBedBreakBurst(bedPosition.x + 8, bedPosition.y + 8, team);
      canvas.classList.remove("bed-break-shake");
      void canvas.offsetWidth;
      canvas.classList.add("bed-break-shake");
      showBedBreakBanner(team);
      playBedBreakSound();
    }

    function isCellOccupied(gx, gy) {
      updatePlatformCache();
      return occupiedCellsCache.has(`${gx},${gy}`);
    }

    function hasAdjacentSupport(gx, gy) {
      return (
        isCellOccupied(gx - 16, gy) ||
        isCellOccupied(gx + 16, gy) ||
        isCellOccupied(gx, gy - 16) ||
        isCellOccupied(gx, gy + 16)
      );
    }

    function entityOverlapsCell(ent, gx, gy) {
      if (ent.respawning || ent.eliminated) return false;
      return (
        ent.x + 13 > gx &&
        ent.x + 3 < gx + 16 &&
        ent.y + 22 > gy &&
        ent.y + 2 < gy + 16
      );
    }

    function anyEntityOverlapsCell(gx, gy) {
      if (entityOverlapsCell(state.player, gx, gy)) return true;
      if (state.enemies.some(e => entityOverlapsCell(e, gx, gy))) return true;
      return false;
    }

    function isNearBed(gx, gy, blockRadius = 3) {
      const maxDist = blockRadius * 16;
      const nearBlue = state.beds.blueAlive &&
        Math.abs(gx - BLUE_BED_POS.x) <= maxDist &&
        Math.abs(gy - BLUE_BED_POS.y) <= maxDist;
      const nearRed = state.beds.redAlive &&
        Math.abs(gx - RED_BED_POS.x) <= maxDist &&
        Math.abs(gy - RED_BED_POS.y) <= maxDist;
      return nearBlue || nearRed;
    }

    function canPlaceWoolAt(gx, gy) {
      const { vw, vh } = getViewMetrics();
      if (gx < 0 || gx > vw - 16 || gy < 32 || gy > vh - 16) return false;
      if (isCellOccupied(gx, gy)) return false;
      if (!hasAdjacentSupport(gx, gy)) return false;
      if (anyEntityOverlapsCell(gx, gy)) return false;
      const px = state.player.x + 8;
      const py = state.player.y + 11;
      return Math.hypot((gx + 8) - px, (gy + 8) - py) <= 64;
    }

    function getTargetWoolCell() {
      const { vw, vh } = getViewMetrics();
      if (state.mouse.active) {
        const gx = Math.floor(state.mouse.x / 16) * 16;
        const gy = Math.floor(state.mouse.y / 16) * 16;
        return { gx, gy, valid: canPlaceWoolAt(gx, gy) };
      }

      const p = state.player;
      const centerX = p.x + 8;
      const feetY = p.y + 22;
      let gx = Math.floor((centerX + p.facing * 16) / 16) * 16;
      let gy = Math.floor((feetY + 2) / 16) * 16;
      if (isCellOccupied(gx, gy)) gy -= 16;
      gx = Math.max(0, Math.min(vw - 16, gx));
      gy = Math.max(32, Math.min(vh - 16, gy));
      return { gx, gy, valid: canPlaceWoolAt(gx, gy) };
    }

    function getTargetShearsTarget() {
      const p = state.player;
      const px = p.x + 8;
      const py = p.y + 11;

      if (state.mouse.active) {
        const gx = Math.floor(state.mouse.x / 16) * 16;
        const gy = Math.floor(state.mouse.y / 16) * 16;
        const inReach = Math.hypot((gx + 8) - px, (gy + 8) - py) <= 64;

        const woolIdx = state.woolBlocks.findIndex(b => b.x === gx && b.y === gy);
        if (woolIdx !== -1) {
          return { kind: "wool", index: woolIdx, x: gx, y: gy, valid: inReach };
        }
        if (state.beds.redAlive && gx === RED_BED_POS.x && gy === RED_BED_POS.y) {
          return { kind: "bed", x: RED_BED_POS.x, y: RED_BED_POS.y, valid: inReach };
        }
        return { kind: "invalid", x: gx, y: gy, valid: false };
      }

      if (state.beds.redAlive) {
        if (Math.hypot((RED_BED_POS.x + 8) - px, (RED_BED_POS.y + 8) - py) <= 48) {
          return { kind: "bed", x: RED_BED_POS.x, y: RED_BED_POS.y, valid: true };
        }
      }
      let bestIdx = -1;
      let bestDist = Infinity;
      state.woolBlocks.forEach((b, i) => {
        const d = Math.hypot((b.x + 8) - px, (b.y + 8) - py);
        if (d <= 44 && d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      });
      if (bestIdx !== -1) {
        const b = state.woolBlocks[bestIdx];
        return { kind: "wool", index: bestIdx, x: b.x, y: b.y, valid: true };
      }
      return null;
    }

    function placeWool() {
      if (state.mode !== "match" || state.player.respawning) return;
      const { gx, gy, valid } = getTargetWoolCell();
      if (valid) {
        state.woolBlocks.push({ x: gx, y: gy });
        state.player.swingTimer = 10;
        spawnParticles(gx + 8, gy + 8, "#ffffff", 6);
      } else {
        addLog("Tady se neposkytne – musíš být blíž a pod nohama být podlaha.", "msg-sys");
      }
    }

    function useShears() {
      if (state.mode !== "match" || state.player.respawning) return;
      const p = state.player;
      p.swingTimer = 12;

      const target = getTargetShearsTarget();
      if (!target || !target.valid) {
        if (state.beds.redAlive &&
          Math.hypot((p.x + 8) - (RED_BED_POS.x + 8), (p.y + 11) - (RED_BED_POS.y + 8)) <= 48) {
          spawnParticles(RED_BED_POS.x + 8, RED_BED_POS.y + 8, "#ff8787", 12);
          damageRedBed(5);
          return;
        }
        addLog("Nůžky lámu jen vlnu a postel, a musíš být blízko.", "msg-sys");
        return;
      }

      if (target.kind === "bed") {
        spawnParticles(RED_BED_POS.x + 8, RED_BED_POS.y + 8, "#ff8787", 12);
        damageRedBed(5);
      } else if (target.kind === "wool") {
        const removed = state.woolBlocks[target.index];
        state.woolBlocks.splice(target.index, 1);
        spawnParticles(removed.x + 8, removed.y + 8, "#eef2f7", 8);
      }
    }

    function damageRedBed(amount) {
      if (!state.beds.redAlive) return;
      state.beds.redHp = Math.max(0, state.beds.redHp - amount);
      state.beds.redFlash = 10;
      if (state.beds.redHp <= 0) {
        state.beds.redAlive = false;
        triggerBedBreakMoment("red");
        addLog("ČERVENÁ POSTEL ZNIČENA! Soupeř už nemůže vstát!", "msg-sys");
      } else {
        addLog(`Zásah do červené postele! (${state.beds.redHp}/5)`, "msg-sys");
      }
    }

    function damageBlueBed(amount, attackerName) {
      if (!state.beds.blueAlive) return;
      state.beds.blueHp = Math.max(0, state.beds.blueHp - amount);
      state.beds.blueFlash = 10;
      if (state.beds.blueHp <= 0) {
        state.beds.blueAlive = false;
        triggerBedBreakMoment("blue");
        addLog(`POZOR! ${attackerName} zničil tvou modrou postel!`, "msg-sys");
      }
    }

    function useSwordAttack() {
      if (state.mode !== "match" || state.player.respawning || state.player.attackCooldown > 0) return;
      state.player.attackCooldown = 16;
      state.player.swingTimer = 14;

      if (state.beds.redAlive) {
        const px = state.player.x + 8;
        const py = state.player.y + 11;
        const playerNearBed = Math.hypot(px - (RED_BED_POS.x + 8), py - (RED_BED_POS.y + 8)) <= 48;
        const mouseOnBed = state.mouse.active &&
          Math.floor(state.mouse.x / 16) * 16 === RED_BED_POS.x &&
          Math.floor(state.mouse.y / 16) * 16 === RED_BED_POS.y &&
          Math.hypot(px - (RED_BED_POS.x + 8), py - (RED_BED_POS.y + 8)) <= 64;
        if (playerNearBed || mouseOnBed) {
          spawnParticles(RED_BED_POS.x + 8, RED_BED_POS.y + 8, "#ff8787", 8);
          damageRedBed(1);
        }
      }

      for (const enemy of state.enemies) {
        if (enemy.respawning || enemy.eliminated) continue;
        const dx = (enemy.x + 8) - (state.player.x + 8);
        const dy = Math.abs((enemy.y + 11) - (state.player.y + 11));
        if (Math.abs(dx) < 38 && dy < 28) {
          enemy.hp = Math.max(0, enemy.hp - 4);
          enemy.hurtTimer = 10;
          enemy.vx = (dx >= 0 ? 1 : -1) * 3.1;
          enemy.vy = -2.0;
          enemy.grounded = false;
          spawnParticles(enemy.x + 8, enemy.y + 10, "#ffd166", 8);
          checkBotElimination(enemy);
          break;
        }
      }
    }

    function playerPrimaryAction() {
      if (state.mode !== "match" || state.player.respawning) return;
      const slotAction = getCurrentSlots()[state.selectedSlot]?.action;
      if (slotAction === "wool") {
        placeWool();
        return;
      }
      if (slotAction === "shears") {
        useShears();
        return;
      }
      useSwordAttack();
    }

    function checkBotElimination(bot) {
      if (state.mode !== "match" || bot.respawning || bot.eliminated) return;
      if (bot.hp > 0) return;

      const bedAlive = bot.team === "blue" ? state.beds.blueAlive : state.beds.redAlive;
      if (bedAlive) {
        bot.respawning = true;
        bot.respawnMs = RESPAWN_MS;
        bot.vx = 0;
        bot.vy = 0;
        bot.isMoving = false;
        addLog(`${bot.name} spadl – vstane za 3 sekundy!`, "msg-sys");
      } else {
        bot.eliminated = true;
        addLog(`${bot.name} je venku – už nevstane!`, "msg-sys");
        if (bot.team === "red" && state.enemies.every(e => e.eliminated)) {
          const winnerLabel = "VYHRÁL JSI (1v1)!";
          endMatch("win", winnerLabel, "Soupeř je venku. Výhra!");
        }
      }
    }

    function checkPlayerElimination() {
      if (state.mode !== "match" || state.player.respawning) return;
      if (state.player.hp > 0) return;

      if (state.beds.blueAlive) {
        state.player.respawning = true;
        state.player.respawnMs = RESPAWN_MS;
        state.player.vx = 0;
        state.player.vy = 0;
        state.player.isMoving = false;
        addLog("Padl jsi! Vstaneš za 3 sekundy...", "msg-sys");
      } else {
        const winnerTitle = `VYHRÁL ${state.currentBot}!`;
        endMatch("lose", winnerTitle, "Byl jsi vyřazen ze hry.");
      }
    }

    function resetPlayerToLobbyPos() {
      state.player.x = 72;
      state.player.y = 202;
      state.player.vx = 0;
      state.player.vy = 0;
      state.player.facing = 1;
      state.player.grounded = true;
      state.player.isMoving = false;
      state.player.hp = state.player.maxHp;
      state.player.attackCooldown = 0;
      state.player.swingTimer = 0;
      state.player.hurtTimer = 0;
      state.player.respawning = false;
      state.player.respawnMs = 0;
      state.player.eliminated = false;
    }

    function queueMatch() {
      if (state.mode !== "lobby" || state.externalInviteStarted || requiresLandscape()) return;
      state.mode = "searching";
      state.searchMs = 1800;
      modal.classList.remove("open");
      hideChatPanel();
      chatLog.innerHTML = "";
      choicesEl.innerHTML = "";
      redirectArea.innerHTML = "";
      renderHotbar();
      updateHud();
      addLog(`[${getModeLabel()}] Hledám soupeře...`, "msg-sys");
    }

    function beginCountdown() {
      state.mode = "countdown";
      state.countdownValue = 3;
      state.countdownMs = 1000;
      state.matchSecondsLeft = MAX_MATCH_SECONDS;
      state.matchElapsedMs = 0;
      state.selectedSlot = 0;

      state.beds = { blueAlive: true, redAlive: true, blueHp: 5, redHp: 5, redFlash: 0, blueFlash: 0 };
      state.woolBlocks = [];
      state.particles = [];

      const matchNumber = state.gamesPlayed + 1;
      const [enemyName] = pickDistinctNames(1, [state.currentBot]);
      state.currentBot = enemyName;
      state.player = { x: 64, y: 266, vx: 0, vy: 0, facing: 1, grounded: true, isMoving: false, hp: 20, maxHp: 20, attackCooldown: 0, swingTimer: 0, hurtTimer: 0, respawning: false, respawnMs: 0, eliminated: false };
      state.enemies = [createBot(enemyName, 540, 266, "red", 540, 266)];

      assignBotFightingStyles(state.enemies, matchNumber);
      const difficultyNotice = matchNumber >= 3 ? " Pozor, tenhle protivník umí!" : "";
      addLog(`BedWars 1v1: Ty vs ${enemyName}!${difficultyNotice} Start za 3...`, "msg-sys");
      renderHotbar();
      updateHud();

      // První kolo: krátký návod, ať si hráč ví, co od něj hra chce.
      let tutorialSeen = false;
      try {
        tutorialSeen = window.sessionStorage.getItem("bedwars-tutorial-seen") === "true";
      } catch (error) { /* storage nedostupné – návod se zobrazí znovu */ }
      if (!tutorialSeen) openTutorial();
    }

    function startLiveMatch() {
      state.mode = "match";
      state.cameraIntroStartedAt = performance.now();
      state.matchSecondsLeft = MAX_MATCH_SECONDS;
      state.matchElapsedMs = 0;
      state.showGoBanner = state.goBannerCount < 3;
      if (state.showGoBanner) {
        state.goBannerCount += 1;
        try {
          window.sessionStorage.setItem(GO_BANNER_STORAGE_KEY, String(state.goBannerCount));
        } catch (error) {
          console.warn("JEDEME counter could not be saved.", error);
        }
      }
      renderHotbar();
      updateHud();

      addLog(`[${getModeLabel()}] CÍL: Znič červenou postel, potom poraz soupeře. Chraň svou modrou postel – dokud stojí, můžeš po pádu vstát.`, "msg-sys");
    }

    function endMatch(outcome, winnerTitle, reasonText) {
      if (state.mode !== "match") return;
      state.gamesPlayed += 1;
      state.enemies.forEach(e => state.pastOpponents.push(e.name));

      const color = outcome === "win" ? "#63e694" : (outcome === "lose" ? "#ff4d6d" : "#ffd166");
      state.roundResult = { title: winnerTitle, subtitle: reasonText, color, outcome };
      state.mode = "round_over";
      state.roundOverMs = ROUND_OVER_MS;
      state.keys = {};
      renderHotbar();
      updateHud();

      addLog(`[KONEC KOLA] ${winnerTitle} (${reasonText})`, "msg-sys");
    }

    function finishRoundOverTransition() {
      state.woolBlocks = [];
      state.particles = [];
      state.enemies = [];
      resetPlayerToLobbyPos();

      const uniqueNames = [...new Set(state.pastOpponents)];
      const chosenBot = uniqueNames[Math.floor(Math.random() * uniqueNames.length)] || BOT_NAMES[0];

      const triggerPredator = state.gamesPlayed === 2
        ? Math.random() < 0.5
        : state.gamesPlayed >= 3;

      if (triggerPredator) {
        beginPredatorChat(chosenBot);
      } else {
        returnToLobby();
        triggerNormalPlayerMessage(chosenBot);
      }
    }

    function returnToLobby() {
      state.mode = "lobby";
      state.selectedSlot = 0;
      resetPlayerToLobbyPos();
      hideChatPanel();
      chatLog.innerHTML = "";
      choicesEl.innerHTML = "";
      redirectArea.innerHTML = "";
      renderHotbar();
      updateHud();
    }

    // Normální hráč s přesně spárovanými odpověďmi podle toho, co hráč vybere
