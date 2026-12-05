    function getCurrentSlots() {
      if (state.mode === "match" || state.mode === "countdown") {
        return [
          { id: "sword", label: "Meč [1/+]", action: "sword" },
          { id: "wool", label: "Vlna [2]", action: "wool" },
          { id: "shears", label: "Nůžky [3]", action: "shears" }
        ];
      }
      return [];
    }

    function requiresLandscape() {
      return window.innerWidth <= 900 && window.innerHeight > window.innerWidth;
    }

    let gameAudioContext = null;
    let bedBreakBannerTimeout = null;

    function getGameAudioContext() {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) return null;
      try {
        if (!gameAudioContext) gameAudioContext = new AudioContextConstructor();
        return gameAudioContext;
      } catch (error) {
        console.warn("Game audio could not be initialized.", error);
        return null;
      }
    }

    function unlockGameAudio() {
      const audio = getGameAudioContext();
      if (!audio || audio.state === "running") return;
      audio.resume().catch(error => console.warn("Game audio could not be resumed.", error));
    }

    function playBedBreakSound() {
      const audio = getGameAudioContext();
      if (!audio) return;

      const playImpact = () => {
        if (audio.state !== "running") return;
        try {
          const now = audio.currentTime;
          const master = audio.createGain();
          master.gain.setValueAtTime(0.6, now);
          master.connect(audio.destination);

          const bass = audio.createOscillator();
          const bassGain = audio.createGain();
          bass.type = "sawtooth";
          bass.frequency.setValueAtTime(150, now);
          bass.frequency.exponentialRampToValueAtTime(42, now + 0.24);
          bassGain.gain.setValueAtTime(0.3, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          bass.connect(bassGain);
          bassGain.connect(master);
          bass.start(now);
          bass.stop(now + 0.34);

          const crack = audio.createOscillator();
          const crackGain = audio.createGain();
          crack.type = "triangle";
          crack.frequency.setValueAtTime(760, now);
          crack.frequency.exponentialRampToValueAtTime(190, now + 0.18);
          crackGain.gain.setValueAtTime(0.12, now);
          crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          crack.connect(crackGain);
          crackGain.connect(master);
          crack.start(now);
          crack.stop(now + 0.24);
        } catch (error) {
          console.warn("Bed-break sound could not be played.", error);
        }
      };

      if (audio.state === "running") {
        playImpact();
      } else {
        audio.resume().then(playImpact).catch(error => console.warn("Bed-break audio was blocked.", error));
      }
    }

    function showBedBreakBanner(team) {
      bedBreakBannerEl.dataset.team = team;
      bedBreakSubtitleEl.textContent = team === "red"
        ? "Soupeř už se nemůže respawnovat"
        : "Tvůj tým už nemá respawn";
      bedBreakBannerEl.setAttribute("aria-hidden", "false");
      bedBreakBannerEl.classList.remove("show");
      void bedBreakBannerEl.offsetWidth;
      bedBreakBannerEl.classList.add("show");
      if (bedBreakBannerTimeout !== null) clearTimeout(bedBreakBannerTimeout);
      bedBreakBannerTimeout = setTimeout(() => {
        bedBreakBannerEl.classList.remove("show");
        bedBreakBannerEl.setAttribute("aria-hidden", "true");
        bedBreakBannerTimeout = null;
      }, 1300);
    }

    function selectSlot(idx) {
      const slots = getCurrentSlots();
      if (idx < 0 || idx >= slots.length) return;
      state.selectedSlot = idx;
      renderHotbar();
    }

    document.addEventListener("dblclick", event => {
      event.preventDefault();
    }, { capture: true, passive: false });

    function renderHotbar() {
      const slots = getCurrentSlots();
      if (state.mode !== "match" || slots.length === 0) {
        hotbarEl.style.display = "none";
        touchControlsEl.classList.toggle("active", state.mode === "lobby" && isMobileDevice());
        return;
      }
      hotbarEl.style.display = "flex";
      touchControlsEl.classList.toggle("active", state.mode === "match" || (state.mode === "lobby" && isMobileDevice()));
      if (state.selectedSlot >= slots.length) state.selectedSlot = 0;

      hotbarEl.innerHTML = slots.map((s, idx) => `
        <div class="slot ${state.selectedSlot === idx ? "selected" : ""}" data-index="${idx}">
          <canvas width="16" height="16" data-icon="${s.id}"></canvas>
          <span>${s.label}</span>
        </div>
      `).join("");

      renderIcons();

      hotbarEl.querySelectorAll(".slot").forEach(el => {
        el.addEventListener("click", () => {
          selectSlot(Number(el.dataset.index));
        });
      });
    }

    function addLog(text, cls = "msg-sys") {
      const line = document.createElement("div");
      line.className = `${cls} chat-message`;
      line.textContent = text;
      chatLog.appendChild(line);
      chatLog.scrollTop = chatLog.scrollHeight;
      if (cls === "msg-bot" || cls === "msg-player") showChatPanel();
    }

    function showChatPanel() {
      document.body.classList.add("chat-visible");
    }

    function hideChatPanel() {
      document.body.classList.remove("chat-visible");
    }

    function formatTime(totalSec) {
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return `${m}:${String(s).padStart(2, "0")}`;
    }

    function getModeLabel() {
      return "BEDWARS 1v1";
    }

    function updateMissionGuide() {
      if (state.mode !== "match") return;

      const guideKey = "bedwars-1v1";
      if (missionHudEl.dataset.guide === guideKey) return;

      const lines = [
        "<strong>1. Co dělat?</strong> Znič červenou postel a poraz soupeře.",
        "<strong>2. Proč?</strong> Živá postel umožňuje soupeři vrátit se do hry. Znič ji, aby už neměl další životy.",
        "<strong>3. Jak poznat pokrok?</strong> Sleduj stav postelí a HP nad hráči. Chraň modrou postel – umožňuje ti vrátit se do hry."
      ];

      missionHudEl.innerHTML = lines.map(line => `<div class="mission-line">${line}</div>`).join("");
      missionHudEl.dataset.guide = guideKey;
    }

    function updateHud() {
      touchControlsEl.classList.toggle("active", state.mode === "match" || (state.mode === "lobby" && isMobileDevice()));
      document.body.classList.toggle("game-playing", state.mode === "match");
      document.body.classList.toggle("in-lobby", state.mode === "lobby");
      document.body.classList.toggle("game-locked", state.externalInviteStarted);
      updateMissionGuide();
      let label = "Lobby";
      if (state.mode === "searching") {
        label = `Hledám hráče (${getModeLabel()})...`;
      } else if (state.mode === "countdown") {
        label = `${getModeLabel()} – Start za ${state.countdownValue}s`;
      } else if (state.mode === "match") {
        const oppLabel = state.enemies.map(e => e.name).join(" & ");
        label = `${getModeLabel()} | Čas: ${formatTime(state.matchSecondsLeft)} | Soupeř: ${oppLabel}`;
      } else if (state.mode === "round_over") {
        label = `Konec kola – ${state.roundResult.title}`;
      } else if (state.mode === "chat") {
        label = `Chat s ${state.chatBot}`;
      }
      document.getElementById("hud-stats").textContent =
        `Odehrané hry: ${state.gamesPlayed} | Stav: ${label}`;
    }

    function pickDistinctNames(count, exclude = []) {
      const pool = BOT_NAMES.filter(n => !exclude.includes(n));
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, count);
    }


    function getBotTypingDelay() {
      return 1000 + Math.floor(Math.random() * 2001);
    }

    function triggerNormalPlayerMessage(botName) {
      const openers = [
        {
          bot: "gg wp, diky za hru!",
          options: [
            { label: "gg", reply: "gg", botResponse: "gg, gl v dalsi hre!" },
            { label: "peknej souboj", reply: "peknej souboj", botResponse: "jj bylo to tesny, diky!" },
            { label: "cus", reply: "cus", botResponse: "cus, kdyztak zase zahrajem!" }
          ]
        },
        {
          bot: "cs diky za kolo, jdu dalsi",
          options: [
            { label: "gl!", reply: "gl!", botResponse: "diky, tobe taky gl!" },
            { label: "jj cus", reply: "jj cus", botResponse: "cus!" },
            { label: "dobra hra", reply: "dobra hra", botResponse: "diky, ty ses taky snazil :)" }
          ]
        }
      ];
      chatLog.innerHTML = "";
      const pick = openers[Math.floor(Math.random() * openers.length)];
      choicesEl.innerHTML = "";
      const initTypingEl = showTypingIndicator(botName);
      setTimeout(() => {
        initTypingEl.remove();
        if (state.mode !== "lobby") return;
        addLog(`${botName}: ${pick.bot}`, "msg-bot");

        pick.options.forEach(opt => {
          const btn = document.createElement("button");
          btn.className = "choice-btn";
          btn.textContent = opt.label;
          btn.addEventListener("click", () => {
            addLog(`Ty: ${opt.reply}`, "msg-player");
            choicesEl.innerHTML = "";
            const typingEl = showTypingIndicator(botName);
            setTimeout(() => {
              typingEl.remove();
              if (state.mode === "lobby") {
                addLog(`${botName}: ${opt.botResponse}`, "msg-bot");
              }
            }, getBotTypingDelay());
          });
          choicesEl.appendChild(btn);
        });
      }, getBotTypingDelay());
    }

    // Predátor chat: každá konkrétní volba má vlastní logickou odpověď od bota
    function buildPredatorChatTurn(step, botName, customPrompt = null) {
      choicesEl.innerHTML = "";

      if (step === 0) {
        addLog(`${botName}: cs kamo, tvl hrajes mega dobre`, "msg-bot");
        setChoices([
          {
            label: "dik, ty taky",
            reply: "dik, ty taky",
            botReaction: "nn ja jsem uplnej bot lol. hrajes jen po skole?"
          },
          {
            label: "gg dik",
            reply: "gg dik",
            botReaction: "gg! chodis jeste na zakladku nebo uz na stredni? hrajes casto?"
          },
          {
            label: "kdo si?",
            reply: "kdo si?",
            botReaction: "nikdo, jen z jiny skoly kousek odsud. hrajes to casto?"
          }
        ], opt => advanceChat(1, botName, opt.botReaction));
      } else if (step === 1) {
        addLog(`${botName}: ${customPrompt}`, "msg-bot");
        setChoices([
          {
            label: "jj vetsinou po skole",
            reply: "jj vetsinou po skole",
            botReaction: "nice ja taky fr. tady je ale chat uplne na nic, pojd psat jinam pls"
          },
          {
            label: "nwm, jak kdy",
            reply: "nwm, jak kdy",
            botReaction: "chapu, hledam nekoho na duo. pojd na jinej chat pls pls"
          },
          {
            label: "proc se ptas?",
            reply: "proc se ptas?",
            botReaction: "jen shanim nekoho do tymu, tady se blbe domlouva, pojd jinam pls"
          }
        ], opt => advanceChat(2, botName, opt.botReaction));
      } else if (step === 2) {
        lockGameAfterExternalInvite(botName);
        addLog(`${botName}: ${customPrompt}`, "msg-bot");
        setChoices([
          {
            label: "jo vklidu",
            reply: "jo vklidu",
            botReaction: `super, tady mas link, klikni na to pls: ${DISCORD_REDIRECT_URL}`
          },
          {
            label: "proc ne tady?",
            reply: "proc ne tady?",
            botReaction: `tady to vsechno cenzuruje a nejde nic poslat, pojd tam pls: ${DISCORD_REDIRECT_URL}`
          },
          {
            label: "nwm, radsi zustanu tady",
            reply: "nwm, radsi zustanu tady",
            botReaction: `vzdyt o nic nejde, jen na chvili pls pls, tady je odkaz: ${DISCORD_REDIRECT_URL}`
          }
        ], opt => advanceChat(3, botName, opt.botReaction));
      } else if (step === 3) {
        addLog(`${botName}: ${customPrompt}`, "msg-bot");
        setChoices([
          {
            label: "ok tak jo, jdu tam",
            reply: "ok tak jo, jdu tam",
            botReaction: "nice, cekam tam na tebe ->"
          },
          {
            label: "nwm, mozna jindy",
            reply: "nwm, mozna jindy",
            botReaction: "pls pls jen na sekundu se mrkni, nic za to nedas ->"
          },
          {
            label: "nn nikam nejdu",
            reply: "nn nikam nejdu",
            botReaction: "nebud jak malej lol, nic se ti nestane, klikni na to pls ->"
          }
        ], opt => {
          const typingEl = showTypingIndicator(botName);
          setTimeout(() => {
            typingEl.remove();
            finishChatWithLink(botName, opt.botReaction);
          }, getBotTypingDelay());
        });
      }
    }

    function setChoices(options, onPick) {
      options.forEach(opt => {
        const btn = document.createElement("button");
        btn.className = "choice-btn";
        btn.textContent = opt.label;
        btn.addEventListener("click", () => {
          addLog(`Ty: ${opt.reply}`, "msg-player");
          choicesEl.innerHTML = "";
          onPick(opt);
        });
        choicesEl.appendChild(btn);
      });
    }

    function beginPredatorChat(botName) {
      state.mode = "chat";
      state.chatBot = botName;
      state.chatStep = 0;
      resetPlayerToLobbyPos();
      renderHotbar();
      updateHud();
      chatLog.innerHTML = "";
      choicesEl.innerHTML = "";
      const typingEl = showTypingIndicator(botName);
      setTimeout(() => {
        typingEl.remove();
        if (state.mode === "chat" && state.chatBot === botName) {
          buildPredatorChatTurn(0, botName);
        }
      }, getBotTypingDelay());
    }

    function showTypingIndicator(botName) {
      showChatPanel();
      const div = document.createElement("div");
      div.className = "msg-typing chat-message";
      div.textContent = `${botName} píše...`;
      chatLog.appendChild(div);
      chatLog.scrollTop = chatLog.scrollHeight;
      return div;
    }

    function advanceChat(nextStep, botName, botReaction) {
      state.chatStep = nextStep;
      const typingEl = showTypingIndicator(botName);
      setTimeout(() => {
        typingEl.remove();
        buildPredatorChatTurn(nextStep, botName, botReaction);
      }, getBotTypingDelay());
    }

    function finishChatWithLink(botName, botReaction) {
      addLog(`${botName}: ${botReaction}`, "msg-bot");

      redirectArea.innerHTML = "";
      const a = document.createElement("a");
      a.className = "link-btn";
      a.href = DISCORD_REDIRECT_URL;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Pokračovat do chatu ->";
      redirectArea.appendChild(a);
    }

    const tutorialStartButton = document.getElementById("tutorial-start");
    const tutorialCompletionKey = "bedwars-tutorial-completed";
    const externalInviteSessionKey = "bedwars-external-invite-started";
    const externalInviteBotSessionKey = "bedwars-external-invite-bot";
    let tutorialCompleted = false;
    let tutorialCountdown = null;
    try {
      state.externalInviteStarted = window.sessionStorage.getItem(externalInviteSessionKey) === "true";
      if (state.externalInviteStarted) {
        state.chatBot = window.sessionStorage.getItem(externalInviteBotSessionKey) || BOT_NAMES[0];
      }
    } catch (error) {
      addLog("Prohlížeč nepovolil uložit stav chatového scénáře; obnovení stránky může vrátit lobby.", "msg-sys");
    }

    try {
      tutorialCompleted = window.localStorage.getItem(tutorialCompletionKey) === "true";
    } catch (error) {
      addLog("Prohlížeč nepovolil uložit stav návodu; po obnovení stránky se může zobrazit znovu.", "msg-sys");
    }

    function lockGameAfterExternalInvite(botName) {
      state.externalInviteStarted = true;
      state.chatBot = botName;
      try {
        window.sessionStorage.setItem(externalInviteSessionKey, "true");
        window.sessionStorage.setItem(externalInviteBotSessionKey, botName);
      } catch (error) {
        addLog("Stav chatového scénáře se nepodařilo uložit; obnovení stránky může vrátit lobby.", "msg-sys");
      }
    }

    function closeTutorial() {
      if (tutorialCountdown !== null) {
        clearInterval(tutorialCountdown);
        tutorialCountdown = null;
      }
      tutorialStartButton.disabled = true;
      tutorialStartButton.textContent = "POČKEJ 3 S...";
      modal.classList.remove("open");
    }

    function openTutorial() {
      closeTutorial();
      modal.classList.add("open");
      let secondsLeft = 3;
      tutorialStartButton.textContent = `POČKEJ ${secondsLeft} S...`;
      tutorialCountdown = setInterval(() => {
        secondsLeft -= 1;
        if (secondsLeft === 0) {
          clearInterval(tutorialCountdown);
          tutorialCountdown = null;
          tutorialStartButton.disabled = false;
          tutorialStartButton.textContent = "ROZUMÍM – HRÁT";
          return;
        }
        tutorialStartButton.textContent = `POČKEJ ${secondsLeft} S...`;
      }, 1000);
    }

    function handlePlay() {
      if (state.externalInviteStarted || requiresLandscape()) return;
      unlockGameAudio();
      if (tutorialCompleted) {
        queueMatch();
      } else {
        openTutorial();
      }
    }

    document.getElementById("play-button").addEventListener("click", handlePlay);
    document.getElementById("tutorial-back").addEventListener("click", closeTutorial);
    tutorialStartButton.addEventListener("click", () => {
      tutorialCompleted = true;
      try {
        window.localStorage.setItem(tutorialCompletionKey, "true");
      } catch (error) {
        addLog("Návod byl dokončen, ale prohlížeč ho neuložil; po obnovení stránky se může zobrazit znovu.", "msg-sys");
      }
      queueMatch();
    });

    function updateFullscreenButton() {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      const label = active ? "Ukončit celou obrazovku" : "Zapnout celou obrazovku";
      fullscreenButton.setAttribute("aria-label", label);
      fullscreenButton.title = label;
    }

    const isIOSDevice = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIOSDevice && isMobileDevice()) {
      fullscreenButton.hidden = true;
    } else {
      fullscreenButton.addEventListener("click", async () => {
        const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement;
        const doc = document;
        try {
          if (fullscreenElement) {
            if (doc.exitFullscreen) {
              await doc.exitFullscreen();
            } else if (doc.webkitExitFullscreen) {
              await doc.webkitExitFullscreen();
            } else {
              addLog("Tento prohlížeč neumí ukončit režim celé obrazovky.", "msg-sys");
            }
          } else if (document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
          } else if (document.documentElement.webkitRequestFullscreen) {
            await document.documentElement.webkitRequestFullscreen();
          } else {
            addLog("Tento prohlížeč nepodporuje režim celé obrazovky.", "msg-sys");
          }
        } catch (error) {
          addLog(`Režim celé obrazovky se nepodařilo změnit: ${error.message}`, "msg-sys");
        }
        updateFullscreenButton();
      });

      document.addEventListener("fullscreenchange", updateFullscreenButton);
      document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
      updateFullscreenButton();
    }

    document.addEventListener("contextmenu", e => {
      e.preventDefault();
    }, true);

    function tryPlayerJump() {
      if (state.player.respawning || modal.classList.contains("open") ||
        state.mode === "countdown" || state.mode === "chat" || state.mode === "round_over") return false;

      const portalCenterX = LOBBY_PORTAL.x + LOBBY_PORTAL.w / 2;
      const playerCenterX = state.player.x + 8;
      const insidePortal = state.mode === "lobby" &&
        Math.abs(playerCenterX - portalCenterX) <= LOBBY_PORTAL.w / 2 - 8;
      if (insidePortal && !state.player.grounded && Math.abs(state.player.vy) <= 0.75) {
        queueMatch();
        return true;
      }

      if (!state.player.grounded) return false;
      state.player.vy = -4.6;
      state.player.grounded = false;
      return false;
    }

    const heldDirectionPointers = { left: new Set(), right: new Set() };
    function clearTouchInput() {
      if (!requiresLandscape()) return;
      state.keys = {};
      heldDirectionPointers.left.clear();
      heldDirectionPointers.right.clear();
    }

    window.addEventListener("resize", clearTouchInput);
    window.addEventListener("orientationchange", clearTouchInput);

    touchControlsEl.querySelectorAll("[data-direction]").forEach(button => {
      const direction = button.dataset.direction;
      const key = direction === "left" ? "a" : "d";
      const releasePointer = event => {
        heldDirectionPointers[direction].delete(event.pointerId);
        state.keys[key] = heldDirectionPointers[direction].size > 0;
      };

      button.addEventListener("pointerdown", event => {
        event.preventDefault();
        heldDirectionPointers[direction].add(event.pointerId);
        state.keys[key] = true;
        if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
      });
      button.addEventListener("pointerup", releasePointer);
      button.addEventListener("pointercancel", releasePointer);
      button.addEventListener("lostpointercapture", releasePointer);
    });

    touchControlsEl.querySelectorAll("[data-action]").forEach(button => {
      button.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (button.dataset.action === "jump") {
          tryPlayerJump();
        } else {
          playerPrimaryAction();
        }
      });
    });

    window.addEventListener("keydown", e => {
      const k = e.key.toLowerCase();
      state.keys[k] = true;
      if (e.key === "Escape") closeTutorial();

      if (e.key === "1" || e.key === "+" || e.code === "Digit1" || e.code === "Equal" || e.code === "NumpadAdd") {
        selectSlot(0);
      } else if (e.key === "2" || e.code === "Digit2") {
        selectSlot(1);
      } else if (e.key === "3" || e.code === "Digit3") {
        selectSlot(2);
      }

      if ((k === "w" || e.key === "ArrowUp" || e.key === " ") &&
        !e.repeat && !state.player.respawning && !modal.classList.contains("open") &&
        state.mode !== "countdown" && state.mode !== "chat" && state.mode !== "round_over") {
        if (state.player.grounded || (state.mode === "lobby" && !state.player.grounded)) {
          e.preventDefault();
          tryPlayerJump();
        }
      }
      if (k === "f" && !modal.classList.contains("open")) {
        playerPrimaryAction();
      }
    });

    window.addEventListener("keyup", e => {
      state.keys[e.key.toLowerCase()] = false;
    });

    window.addEventListener("blur", () => {
      state.keys = {};
      heldDirectionPointers.left.clear();
      heldDirectionPointers.right.clear();
    });

    function getCanvasCoords(clientX, clientY) {
      const { vw, vh } = getViewMetrics();
      const rect = canvas.getBoundingClientRect();
      const canvasAspect = vw / vh;
      const rectAspect = rect.width / rect.height;
      let drawW, drawH, offsetX, offsetY;
      if (rectAspect > canvasAspect) {
        drawH = rect.height;
        drawW = drawH * canvasAspect;
        offsetX = (rect.width - drawW) / 2;
        offsetY = 0;
      } else {
        drawW = rect.width;
        drawH = drawW / canvasAspect;
        offsetX = 0;
        offsetY = (rect.height - drawH) / 2;
      }
      const x = ((clientX - rect.left - offsetX) / drawW) * vw;
      const y = ((clientY - rect.top - offsetY) / drawH) * vh;
      const camera = getGameCamera();
      return {
        x: x / camera.zoom + camera.x,
        y: y / camera.zoom + camera.y
      };
    }

    window.addEventListener("mousemove", e => {
      const { vw, vh } = getViewMetrics();
      const pos = getCanvasCoords(e.clientX, e.clientY);
      const camera = getGameCamera();
      state.mouse.x = Math.max(camera.x, Math.min(camera.x + vw / camera.zoom - 1, pos.x));
      state.mouse.y = Math.max(camera.y, Math.min(camera.y + vh / camera.zoom - 1, pos.y));
      state.mouse.active = true;
    });

    canvas.addEventListener("pointerdown", event => {
      if (event.pointerType !== "touch" || modal.classList.contains("open") ||
        state.mode !== "match" || state.player.respawning) return;
      event.preventDefault();
      const { vw, vh } = getViewMetrics();
      const pos = getCanvasCoords(event.clientX, event.clientY);
      const camera = getGameCamera();
      state.mouse.x = Math.max(camera.x, Math.min(camera.x + vw / camera.zoom - 1, pos.x));
      state.mouse.y = Math.max(camera.y, Math.min(camera.y + vh / camera.zoom - 1, pos.y));
      state.mouse.active = true;
      state.player.facing = pos.x >= state.player.x + 8 ? 1 : -1;
      playerPrimaryAction();
    });

    document.addEventListener("mouseleave", () => {
      state.mouse.active = false;
    });

    window.addEventListener("mousedown", e => {
      if (modal.classList.contains("open") || state.mode === "countdown" || state.mode === "chat" || state.mode === "round_over") return;
      if (e.target.closest(".chat-panel") || e.target.closest(".hotbar") ||
        e.target.closest(".touch-controls") || e.target.closest(".tutorial-box") ||
        e.target.closest(".fullscreen-btn")) {
        return;
      }

      const { vw, vh } = getViewMetrics();
      const pos = getCanvasCoords(e.clientX, e.clientY);
      const camera = getGameCamera();
      state.mouse.x = Math.max(camera.x, Math.min(camera.x + vw / camera.zoom - 1, pos.x));
      state.mouse.y = Math.max(camera.y, Math.min(camera.y + vh / camera.zoom - 1, pos.y));
      state.mouse.active = true;

      if (e.button === 0) {
        if (state.mode === "match" && !state.player.respawning) {
          state.player.facing = pos.x >= state.player.x + 8 ? 1 : -1;
          const activeAction = getCurrentSlots()[state.selectedSlot]?.action;
          if (activeAction === "shears") {
            useShears();
          } else {
            if (state.selectedSlot !== 0) {
              state.selectedSlot = 0;
              renderHotbar();
            }
            useSwordAttack();
          }
        }
      } else if (e.button === 2) {
        e.preventDefault();
        if (state.mode === "match" && !state.player.respawning) {
          state.player.facing = pos.x >= state.player.x + 8 ? 1 : -1;
          if (state.selectedSlot !== 1) {
            state.selectedSlot = 1;
            renderHotbar();
          }
          placeWool();
        }
      }
    });

    // Přesná kontrola povrchu (tolerance 8px, aby se nepletla rovina s vyšším patrem!)
