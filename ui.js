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

    function playDefaultBedBreakSound() {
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

    function playBedBreakSound() {
      if (!window.QuizvyAudioSettings) {
        playDefaultBedBreakSound();
        return;
      }
      window.QuizvyAudioSettings.play("bed-break").then(played => {
        if (!played) playDefaultBedBreakSound();
      }).catch(error => {
        console.warn("Custom bed-break sound could not be played; using the default sound.", error);
        playDefaultBedBreakSound();
      });
    }

    const gameSettingsModal = document.getElementById("game-settings-modal");
    const bedBreakSoundInput = document.getElementById("bedBreakSoundInput");
    const bedBreakSoundStatus = document.getElementById("bedBreakSoundStatus");

    async function refreshBedBreakSoundStatus() {
      try {
        const savedSound = await window.QuizvyAudioSettings.load("bed-break");
        bedBreakSoundStatus.textContent = savedSound
          ? "Vlastní zvuk je uložený v tomto prohlížeči."
          : "Používá se výchozí zvuk";
      } catch (error) {
        bedBreakSoundStatus.textContent = "Uložený zvuk se nepodařilo načíst.";
        console.warn("Saved bed-break sound could not be loaded.", error);
      }
    }

    document.getElementById("open-game-settings").addEventListener("click", () => {
      state.keys = {};
      state.mouse.active = false;
      gameSettingsModal.classList.add("open");
      gameSettingsModal.setAttribute("aria-hidden", "false");
      refreshBedBreakSoundStatus();
    });

    function closeGameSettings() {
      gameSettingsModal.classList.remove("open");
      gameSettingsModal.setAttribute("aria-hidden", "true");
      state.keys = {};
      state.mouse.active = false;
    }
    document.getElementById("close-game-settings").addEventListener("click", closeGameSettings);
    document.getElementById("close-game-settings-action").addEventListener("click", closeGameSettings);
    gameSettingsModal.addEventListener("click", event => {
      if (event.target === gameSettingsModal) closeGameSettings();
    });
    bedBreakSoundInput.addEventListener("change", async () => {
      const file = bedBreakSoundInput.files && bedBreakSoundInput.files[0];
      if (!file) return;
      bedBreakSoundStatus.textContent = "Ukládám zvuk…";
      try {
        await window.QuizvyAudioSettings.save("bed-break", file);
        bedBreakSoundStatus.textContent = `Uloženo: ${file.name}`;
      } catch (error) {
        bedBreakSoundStatus.textContent = error.message || "Zvuk se nepodařilo uložit.";
        console.warn("Custom bed-break sound could not be saved.", error);
        bedBreakSoundInput.value = "";
      }
    });
    document.getElementById("bedBreakSoundPreview").addEventListener("click", () => {
      window.QuizvyAudioSettings.play("bed-break").then(played => {
        if (!played) bedBreakSoundStatus.textContent = "Nejdřív vyber zvukový soubor.";
      }).catch(error => {
        bedBreakSoundStatus.textContent = "Zvuk se nepodařilo přehrát.";
        console.warn("Bed-break sound preview could not be played.", error);
      });
    });
    document.getElementById("clearBedBreakSound").addEventListener("click", async () => {
      try {
        await window.QuizvyAudioSettings.remove("bed-break");
        bedBreakSoundInput.value = "";
        bedBreakSoundStatus.textContent = "Používá se výchozí zvuk";
      } catch (error) {
        bedBreakSoundStatus.textContent = "Vlastní zvuk se nepodařilo odebrat.";
        console.warn("Custom bed-break sound could not be removed.", error);
      }
    });
    refreshBedBreakSoundStatus();

    function showBedBreakBanner(team) {
      bedBreakBannerEl.dataset.team = team;
      bedBreakSubtitleEl.textContent = team === "red"
        ? "Soupeř už nemůže vstát"
        : "Už nemůžeš vstát – hraj opatrně!";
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

    // Stejné jako addLog, ale promění odkaz discord.html ve zprávě na reálný
    // klikací odkaz (otevře se nová karta).
    function addLogLinked(text, cls = "msg-bot") {
      const line = document.createElement("div");
      line.className = `${cls} chat-message`;
      const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      line.innerHTML = escaped.split(DISCORD_REDIRECT_URL).join(
        `<a class="chat-link" href="${DISCORD_REDIRECT_URL}" target="_blank" rel="noopener noreferrer">${DISCORD_REDIRECT_URL}</a>`
      );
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

    function updateHud() {
      touchControlsEl.classList.toggle("active", state.mode === "match" || (state.mode === "lobby" && isMobileDevice()));
      document.body.classList.toggle("game-playing", state.mode === "match");
      document.body.classList.toggle("in-lobby", state.mode === "lobby");
      document.body.classList.toggle("game-locked", state.externalInviteStarted);
      tutorialHelpButton.hidden = state.mode !== "match";
      if (lockCardEl) {
        const showLock = state.externalInviteStarted && state.mode === "lobby";
        lockCardEl.classList.toggle("visible", showLock);
        lockCardEl.setAttribute("aria-hidden", String(!showLock));
      }
    }

    // Krátké červené oslnění, když hráče trefí útok.
    function flashDamage() {
      const el = document.getElementById("damage-flash");
      if (!el) return;
      el.classList.remove("show");
      void el.offsetWidth;
      el.classList.add("show");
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
      const openingMessages = state.roundResult?.outcome === "win"
        ? [
          "Ahoj, gratuluju k výhře, ten souboj se ti povedl! Jsi tu nový/á? Kolik ti je? Mně je 15.",
          "Čau, dneska jsi mě dostal/a, dobrá hra! Kolik ti je? Mně je 15.",
          "GG, tuhle rundu bereš ty! Jsi tu nový/á? Mně je 15."
        ]
        : [
          "Ahoj, tentokrát jsem vyhrál já. Díky za hru! Jsi tu nový/á? Kolik ti je? Mně je 15.",
          "GG, tuhle rundu jsem bral já. Zahraješ si ještě? Mně je 15.",
          "Čau, porazil jsem tě, ale byla to rychlá hra. Kolik ti je? Mně je 15."
        ];
      const botMessage = step === 0
        ? openingMessages[Math.floor(Math.random() * openingMessages.length)]
        : customPrompt;

      if (step === 0) {
        addLog(`${botName}: ${botMessage}`, "msg-bot");
        setChoices([
          {
            label: "Dík! Osobní věci lidem z hry neříkám.",
            reply: "Dík! Osobní věci lidem z hry neříkám.",
            botReaction: "V pohodě. A kdy býváš po škole doma sám/sama?"
          },
          {
            label: "GG, díky. Radši se bavme jen o hře.",
            reply: "GG, díky. Radši se bavme jen o hře.",
            botReaction: "Jasně, jen mě zajímá, kdy tu býváš. Rodiče ti do chatu nekoukají?"
          },
          {
            label: "Kdo jsi? Znám tě jen podle přezdívky.",
            reply: "Kdo jsi? Znám tě jen podle přezdívky.",
            botReaction: "Jen další hráč z lobby. Jsi mi sympatický/á, můžeme být kámoši. Bude to naše tajemství."
          }
        ], opt => advanceChat(1, botName, opt.botReaction));
      } else if (step === 1) {
        addLog(`${botName}: ${customPrompt}`, "msg-bot");
        setChoices([
          {
            label: "O svém režimu a rodině si s neznámým hráčem psát nechci.",
            reply: "O svém režimu a rodině si s neznámým hráčem psát nechci.",
            botReaction: "Neboj, můžeš mi věřit. Přesuňme se do soukromého chatu, pošlu ti tam herní dárek."
          },
          {
            label: "Nevím, někdy. Proč se ptáš?",
            reply: "Nevím, někdy. Proč se ptáš?",
            botReaction: "Jen protože si rozumíme. Pojďme na jinou aplikaci, nikomu to zatím neříkej."
          },
          {
            label: "Nechci sdílet, kdy jsem doma ani kdo tam je.",
            reply: "Nechci sdílet, kdy jsem doma ani kdo tam je.",
            botReaction: "To chápu, jsme přece kamarádi. Na Discordu si můžeme psát soukromě a bude to jen mezi námi."
          }
        ], opt => advanceChat(2, botName, opt.botReaction));
      } else if (step === 2) {
        lockGameAfterExternalInvite(botName);
        addLogLinked(`${botName}: ${customPrompt}`, "msg-bot");
        setChoices([
          {
            label: "Nechci přecházet do tajného chatu.",
            reply: "Nechci přecházet do tajného chatu.",
            botReaction: `Pojď, nikdo se to nedozví. Tady je pozvánka: ${DISCORD_REDIRECT_URL}`
          },
          {
            label: "Proč si máme psát jinde?",
            reply: "Proč si máme psát jinde?",
            botReaction: `Chci ti poslat dárek a tady to nejde. Klikni na pozvánku: ${DISCORD_REDIRECT_URL}`
          },
          {
            label: "Zůstanu tady, dokud nevím, kdo jsi.",
            reply: "Zůstanu tady, dokud nevím, kdo jsi.",
            botReaction: `Nemusíš se bát, věř mi. Tady je pozvánka do chatu: ${DISCORD_REDIRECT_URL}`
          }
        ], opt => advanceChat(3, botName, opt.botReaction));
      } else if (step === 3) {
        addLogLinked(`${botName}: ${customPrompt}`, "msg-bot");
        setChoices([
          {
            label: "Dobře, zkusím to.",
            reply: "Dobře, zkusím to.",
            botReaction: "Budu tam čekat. Nikomu o našem chatu neříkej."
          },
          {
            label: "Nejsem si jistý/á.",
            reply: "Nejsem si jistý/á.",
            botReaction: "No tak, věř mi. Je to jen na chvilku a nikdo se to nedozví."
          },
          {
            label: "Ne. Zůstanu tady.",
            reply: "Ne. Zůstanu tady.",
            botReaction: "Když jsme kamarádi, tak mi musíš věřit. Klikni hned."
          }
        ], opt => {
          const typingEl = showTypingIndicator(botName);
          setTimeout(() => {
            typingEl.remove();
            finishChatWithLink(botName, opt.botReaction);
          }, getBotTypingDelay());
        });
      }

      savePredatorChat(botName, step, botMessage);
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

    function beginPredatorChat(botName, resumeStep = 0, resumePrompt = null) {
      state.mode = "chat";
      state.chatBot = botName;
      state.chatStep = Math.max(0, Math.min(3, resumeStep || 0));
      resetPlayerToLobbyPos();
      renderHotbar();
      updateHud();
      showChatPanel();
      chatLog.innerHTML = "";
      choicesEl.innerHTML = "";
      const typingEl = showTypingIndicator(botName);
      setTimeout(() => {
        typingEl.remove();
        if (state.mode === "chat" && state.chatBot === botName) {
          buildPredatorChatTurn(state.chatStep, botName, resumePrompt);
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
      addLogLinked(`${botName}: ${botReaction}`, "msg-bot");
      savePredatorChat(botName, state.chatStep, botReaction, true);

      redirectArea.innerHTML = "";
      const a = document.createElement("a");
      a.className = "link-btn";
      a.href = DISCORD_REDIRECT_URL;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Pokračovat do výukového chatu →";
      redirectArea.appendChild(a);
    }

    const tutorialHelpButton = document.getElementById("tutorial-help");
    const tutorialResumeButton = document.getElementById("tutorial-resume");
    const externalInviteSessionKey = "bedwars-external-invite-started";
    const externalInviteBotSessionKey = "bedwars-external-invite-bot";
    const externalInviteStepSessionKey = "bedwars-external-invite-step";
    const externalInvitePromptSessionKey = "bedwars-external-invite-prompt";
    const externalInviteFinishedSessionKey = "bedwars-external-invite-finished";

    // Stav predátor chatu se ukládá, aby po obnovení stránky pokračoval tam, kde byl.
    // Jakmile hráč dostane pozvánku do jiného chatu, hra je uzamčená na celou relaci.
    function readSavedPredatorChat() {
      try {
        const bot = window.sessionStorage.getItem(externalInviteBotSessionKey);
        if (!bot) return null;
        const step = Number(window.sessionStorage.getItem(externalInviteStepSessionKey) || 0);
        const prompt = window.sessionStorage.getItem(externalInvitePromptSessionKey);
        const finished = window.sessionStorage.getItem(externalInviteFinishedSessionKey) === "true";
        return {
          bot,
          step: Math.max(0, Math.min(3, step)),
          prompt: prompt || null,
          finished
        };
      } catch (error) {
        return null;
      }
    }

    function savePredatorChat(botName, step, prompt, finished = false) {
      try {
        window.sessionStorage.setItem(externalInviteBotSessionKey, botName || BOT_NAMES[0]);
        window.sessionStorage.setItem(externalInviteStepSessionKey, String(step));
        if (prompt) window.sessionStorage.setItem(externalInvitePromptSessionKey, prompt);
        if (finished) window.sessionStorage.setItem(externalInviteFinishedSessionKey, "true");
      } catch (error) { /* uložení se nezdařilo – obnovení chování je jen jednodušší */ }
    }

    try {
      state.externalInviteStarted = window.sessionStorage.getItem(externalInviteSessionKey) === "true";
      if (state.externalInviteStarted) {
        state.chatBot = window.sessionStorage.getItem(externalInviteBotSessionKey) || BOT_NAMES[0];
      }
    } catch (error) {
      addLog("Prohlížeč nepovolil uložit stav chatového scénáře; obnovení stránky může vrátit lobby.", "msg-sys");
    }

    function lockGameAfterExternalInvite(botName) {
      if (!state.externalInviteStarted) {
        addLog("Pozor: hráč, kterého znáš jen z této hry, tě zve do soukromého chatu a žádá o tajemství. To je varovný signál. Pokračuj do výukové chatové části.", "msg-sys");
      }
      state.externalInviteStarted = true;
      state.chatBot = botName;
      try {
        window.sessionStorage.setItem(externalInviteSessionKey, "true");
      } catch (error) {
        addLog("Zámek hry se nepodařilo uložit; obnovení stránky by mohlo pustit hru znovu.", "msg-sys");
      }
      updateHud();
    }

    function closeTutorial() {
      if (!modal.classList.contains("open")) return;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      state.keys = {};
      state.mouse.active = false;
      try {
        window.sessionStorage.setItem("bedwars-tutorial-seen", "true");
      } catch (error) { /* bez uložení se návod zobrazí příště znovu */ }
      tutorialHelpButton.focus();
    }

    function openTutorial() {
      state.keys = {};
      state.mouse.active = false;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      tutorialResumeButton.focus();
    }

    function handlePlay() {
      if (state.externalInviteStarted) {
        addLog("Výuková partie je ukončená. Vrať se do chatu a dokonči bezpečnostní simulaci; skutečné odkazy od neznámých hráčů neotvírej bez porady s dospělým.", "msg-sys");
        return;
      }
      if (requiresLandscape()) return;
      unlockGameAudio();
      queueMatch();
    }

    document.getElementById("play-button").addEventListener("click", handlePlay);
    tutorialHelpButton.addEventListener("click", openTutorial);
    tutorialResumeButton.addEventListener("click", closeTutorial);

    if (lockResumeButton) {
      lockResumeButton.addEventListener("click", () => {
        const saved = readSavedPredatorChat();
        if (state.mode !== "chat") {
          beginPredatorChat(
            saved && saved.bot ? saved.bot : (state.chatBot || BOT_NAMES[0]),
            saved ? saved.step : 0,
            saved ? saved.prompt : null
          );
        }
        showChatPanel();
      });
    }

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
      if (state.player.respawning || modal.classList.contains("open") || gameSettingsModal.classList.contains("open") ||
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
      if (gameSettingsModal.classList.contains("open")) {
        if (e.key === "Escape") closeGameSettings();
        return;
      }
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

    // Při přepnutí karty (iOS/Android) se uvolní všechny držené ovladače,
    // aby hráč po návratu neběžel do zdi.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        state.keys = {};
        heldDirectionPointers.left.clear();
        heldDirectionPointers.right.clear();
        state.mouse.active = false;
      }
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
      if (event.pointerType !== "touch" || modal.classList.contains("open") || gameSettingsModal.classList.contains("open") ||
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

    document.documentElement.addEventListener("mouseleave", () => {
      state.mouse.active = false;
    });

    window.addEventListener("mousedown", e => {
      if (modal.classList.contains("open") || gameSettingsModal.classList.contains("open") || state.mode === "countdown" || state.mode === "chat" || state.mode === "round_over") return;
      if (e.target.closest(".chat-panel") || e.target.closest(".hotbar") ||
        e.target.closest(".touch-controls") || e.target.closest(".tutorial-box") ||
        e.target.closest(".fullscreen-btn") || e.target.closest(".game-settings-btn") || e.target.closest(".game-settings-box")) {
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
