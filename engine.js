// =========================================================
// 4. RENDERING & STRUKTUROVANA ZPETNA VAZBA
// =========================================================
function updateSafetyUI(delta = 0) {
  safetyScore = Math.max(0, Math.min(100, safetyScore + delta));
  const bar = document.getElementById('safetyBar');
  const txt = document.getElementById('safetyText');
  bar.style.width = safetyScore + '%';
  txt.textContent = safetyScore + ' %';

  if (safetyScore >= 70) bar.style.backgroundColor = 'var(--green)';
  else if (safetyScore >= 40) bar.style.backgroundColor = 'var(--yellow)';
  else bar.style.backgroundColor = 'var(--red)';

  currentRunRecord.safety = safetyScore;
  pushRunToServer();
}

const LOCAL_SOUND_FILES = {
  shadowking: ['Shadowking.mp3', 'Shadowking.ogg'],
  serverNotification: ['Servernotification.mp3', 'Servernotification.ogg']
};

function playLocalSound(soundName) {
  const files = LOCAL_SOUND_FILES[soundName];
  if (!files) throw new Error(`Neznámý zvuk: ${soundName}`);

  let fileIndex = 0;
  const tryNextFile = () => {
    if (fileIndex >= files.length) {
      console.warn(`Nepodařilo se načíst zvuk ${files.join(' ani ')}.`);
      return;
    }

    const file = files[fileIndex++];
    const audio = new Audio(new URL(file, document.baseURI));
    audio.preload = 'auto';
    let fallbackStarted = false;
    const tryFallback = () => {
      if (fallbackStarted) return;
      fallbackStarted = true;
      tryNextFile();
    };
    audio.addEventListener('error', tryFallback, { once: true });
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(error => {
        if (audio.error) {
          tryFallback();
          return;
        }
        console.warn(`Zvuk ${file} se nepodařilo přehrát.`, error);
      });
    }
  };

  tryNextFile();
}

function addBadge(name) {
  if (earnedBadges.has(name)) return;
  earnedBadges.add(name);
  currentRunRecord.badges = [...earnedBadges];
  const list = document.getElementById('badgesList');
  if (earnedBadges.size === 1) list.innerHTML = '';
  const span = document.createElement('span');
  span.className = 'shield-badge';
  span.innerHTML = `${uiIcon('award')}<span>${name}</span>`;
  list.appendChild(span);
  logClassEvent(`Získal odznak „${name}“`, 'ok');
}

function addLeak(item) {
  if (!leakedItems.includes(item)) {
    leakedItems.push(item);
    currentRunRecord.leakedItems = [...leakedItems];
    const ul = document.getElementById('leakedList');
    if (leakedItems.length === 1) ul.innerHTML = '';
    const li = document.createElement('li');
    li.textContent = '• ' + item;
    ul.appendChild(li);
  }
}

let voicePlaying = false;
let voiceMessageAudio = null;
let voiceMessageBox = null;
let voiceFileBroken = false;
let voiceFallback = null;

function finishVoiceMessage() {
  if (voiceMessageBox) {
    voiceMessageBox.classList.remove('playing');
    const button = voiceMessageBox.querySelector('.voice-play-btn');
    if (button) button.textContent = '▶';
  }
  voiceMessageBox = null;
  voicePlaying = false;
  if (voiceMessageAudio) {
    try { voiceMessageAudio.pause(); } catch (error) {}
    voiceMessageAudio = null;
  }
  stopVoiceFallback();
}

function stopVoiceFallback() {
  if (voiceFallback) {
    const node = voiceFallback;
    voiceFallback = null;
    try { node.finish(); } catch (error) {}
  }
}

// Syntetizovaná ukázka „Voice Changer“ – hluboký, chrastavý tón se rytmem „mluvení“.
// Používá se jen tehdy, když audio soubor VoiceMessage.ogg neexistuje,
// aby scéna s falešným hlubokým hlasem fungovala i bez souboru.
function playVoiceFallback(onEnded) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  try {
    if (AudioCtx) ctx = new AudioCtx();
  } catch (error) { ctx = null; }
  if (!ctx) {
    setTimeout(onEnded, 1500);
    return;
  }

  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);

  const oscillators = [];
  [58, 87].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 4.5 + i * 1.7;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 12 + i * 5;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.4;
    osc.connect(oscGain);
    oscGain.connect(master);
    osc.start();
    lfo.start();
    oscillators.push(osc, lfo);
  });

  const duration = 2.6;
  const now = ctx.currentTime;
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.22, now + 0.1);
  [0.2, 0.5, 0.8, 1.1, 1.4, 1.75, 2.0, 2.25].forEach((t, i) => {
    const level = i % 3 === 2 ? 0.1 : 0.45;
    master.gain.exponentialRampToValueAtTime(level, now + t);
    master.gain.exponentialRampToValueAtTime(0.07, now + t + 0.08);
  });
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    oscillators.forEach(o => { try { o.stop(); } catch (error) {} });
    try { ctx.close(); } catch (error) {}
    if (voiceFallback && voiceFallback.finish === finish) voiceFallback = null;
    onEnded();
  };
  const timer = setTimeout(finish, duration * 1000);
  voiceFallback = { finish };
}

function playVoiceMessage(boxEl) {
  if (voicePlaying && voiceMessageBox === boxEl) {
    finishVoiceMessage();
    return;
  }
  if (voicePlaying) finishVoiceMessage();

  voiceMessageBox = boxEl;
  voicePlaying = true;
  boxEl.classList.add('playing');
  const button = boxEl.querySelector('.voice-play-btn');
  if (button) button.textContent = 'Ⅱ';
  const status = boxEl.querySelector('.voice-status');

  const startFallback = () => {
    voiceFileBroken = true;
    voiceMessageAudio = null;
    if (voiceMessageBox === boxEl) {
      if (status) status.textContent = 'Přehrává se hlasová zpráva (ukázka)…';
      playVoiceFallback(() => {
        finishVoiceMessage();
        addBadge('Zvukový detektiv');
      });
    }
  };

  if (voiceFileBroken) {
    startFallback();
    return;
  }

  let audio = null;
  try {
    audio = new Audio(new URL('VoiceMessage.ogg', document.baseURI));
    audio.preload = 'auto';
  } catch (error) {
    audio = null;
  }
  if (!audio) {
    startFallback();
    return;
  }

  voiceMessageAudio = audio;
  if (status) status.textContent = 'Přehrává se hlasová zpráva…';
  audio.addEventListener('ended', () => {
    finishVoiceMessage();
    addBadge('Zvukový detektiv');
  });
  audio.addEventListener('error', () => {
    console.warn('VoiceMessage.ogg se nepodařilo načíst – přepínám na syntetizovanou ukázku.', audio.error);
    const activeBox = voiceMessageBox;
    finishVoiceMessage();
    if (activeBox) playVoiceMessage(activeBox);
  });
  try {
    audio.currentTime = 0;
  } catch (error) {}
  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(error => {
      console.warn('Přehrání VoiceMessage.ogg se nepodařilo – přepínám na ukázku.', error);
      const activeBox = voiceMessageBox;
      finishVoiceMessage();
      if (activeBox) playVoiceMessage(activeBox);
    });
  }
}

function openPhishingTrap(onEscape, onCompromised) {
  const overlay = document.getElementById('phishOverlay');
  const browser = document.getElementById('phishBrowser');
  const formView = document.getElementById('phishFormView');
  const compView = document.getElementById('phishCompromisedView');

  if (!overlay || !browser) {
    if (onCompromised) onCompromised();
    return;
  }

  formView.style.display = 'block';
  compView.style.display = 'none';
  document.getElementById('phishEmail').value = '';
  document.getElementById('phishPass').value = '';
  overlay.classList.add('active');

  document.getElementById('phishCloseBtn').onclick = () => {
    overlay.classList.remove('active');
    if (onEscape) onEscape();
  };

  document.getElementById('phishSubmitBtn').onclick = () => {
    browser.classList.add('glitch-active');
    setTimeout(() => {
      browser.classList.remove('glitch-active');
      formView.style.display = 'none';
      compView.style.display = 'block';
    }, 850);
  };

  document.getElementById('phishContinueBtn').onclick = () => {
    overlay.classList.remove('active');
    if (onCompromised) onCompromised();
  };
}

function renderRadarChart(containerId, scores) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const labels = ['Odkazy', 'Soukromí', 'Rozpoznání nátlaku', 'Pomoc', 'Rozhodování'];
  const values = [
    scores.phishing ?? 50,
    scores.privacy ?? 50,
    scores.manipulation ?? 50,
    scores.help ?? 50,
    scores.speed ?? 50
  ];

  const size = 300;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 92;
  const count = labels.length;

  const getPoint = (index, ratio) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio
    };
  };

  let gridSvg = '';
  [0.25, 0.5, 0.75, 1].forEach(level => {
    const pts = labels.map((_, i) => {
      const p = getPoint(i, level);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    gridSvg += `<polygon points="${pts}" fill="none" stroke="#3f4147" stroke-width="1" />`;
  });

  let axesSvg = '';
  labels.forEach((label, i) => {
    const p = getPoint(i, 1);
    const lp = getPoint(i, 1.28);
    axesSvg += `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#3f4147" stroke-width="1" />`;
    axesSvg += `
      <text x="${lp.x.toFixed(1)}" y="${lp.y.toFixed(1)}" fill="#dbdee1" font-size="11.5"
            font-weight="600" text-anchor="middle" dominant-baseline="middle">
        ${label} (${values[i]}%)
      </text>`;
  });

  const dataPoints = values.map((v, i) => getPoint(i, Math.max(0.08, v / 100)));
  const dataPoly = dataPoints.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dotsSvg = dataPoints.map(p =>
    `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#5865f2" stroke="#ffffff" stroke-width="1.5" />`
  ).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${size} ${size}" style="width:100%; max-width:320px; display:block; margin:0 auto; overflow:visible;">
      ${gridSvg}
      ${axesSvg}
      <polygon points="${dataPoly}" fill="rgba(88, 101, 242, 0.35)" stroke="#5865f2" stroke-width="2.5" />
      ${dotsSvg}
    </svg>
  `;
}

function buildAttackerInference(leakText) {
  const low = leakText.toLowerCase();
  if (low.includes('věk') || low.includes('ročník') || low.includes('let') || low.includes('narození')) {
    return 'Neznámý hráč může upravit, jak s tebou mluví, nebo předstírat podobný věk, aby rychleji získal důvěru.';
  }
  if (low.includes('měst') || low.includes('škol') || low.includes('tříd') || low.includes('bakalář')) {
    return 'Město, škola a přezdívka mohou cizímu člověku pomoct dohledat tvoje veřejné profily nebo spolužáky.';
  }
  if (low.includes('fotk') || low.includes('okn') || low.includes('pokoj')) {
    return 'Z detailů na fotce může jít poznat škola, okolí nebo jiné soukromé informace. Fotku může příjemce uložit nebo poslat dál.';
  }
  if (low.includes('instagram') || low.includes('snap') || low.includes('telefon') || low.includes('čísl')) {
    return 'Telefon nebo jiný kontakt umožní neznámému člověku oslovit tě i mimo hru. Nemusíš mu ho dát a můžeš požádat dospělého o pomoc.';
  }
  if (low.includes('hesl') || low.includes('přihlaš') || low.includes('účet') || low.includes('phishing') || low.includes('e-mail')) {
    return 'Přístup k účtu může cizímu člověku odhalit soukromé zprávy a kontakty. Přihlašovací údaje nikomu neposílej.';
  }
  return 'I malá stopa může spolu s dalšími údaji pomoci cizímu člověku získat důvěru nebo na tebe tlačit.';
}

function renderAttackerDossier() {
  const box = document.getElementById('attackerDossierBox');
  if (!box) return;

  const nick = shortLabel || 'Hrac_CZ';
  const hasPhishing = Boolean(currentRunRecord.clickedPhishing);
  const allLeaks = [...leakedItems];
  if (hasPhishing && !allLeaks.some(i => i.toLowerCase().includes('phishing') || i.toLowerCase().includes('účet'))) {
    allLeaks.push('Přihlašovací údaje z falešného Quizvy Nitro loginu');
  }

  const isClean = allLeaks.length === 0;

  if (isClean) {
    box.className = 'attacker-dossier clean';
    box.innerHTML = `
      <div class="dossier-top-bar">
        <span>MOŽNÝ ODHAD • PROFIL NEZNÁMÉHO HRÁČE</span>
        <span class="dossier-status safe">RIZIKO: NULOVÉ</span>
      </div>

      <div class="dossier-stamp">NEZACHYCEN</div>

      <div class="dossier-grid">
        <div class="dossier-field">
          <span class="df-label">Cíl / Přezdívka</span>
          <span class="df-val">${nick} (pouze herní nick)</span>
        </div>
        <div class="dossier-field">
          <span class="df-label">Věk / Škola / Město</span>
          <span class="df-val unknown">[ NEZJIŠTĚNO ]</span>
        </div>
        <div class="dossier-field">
          <span class="df-label">Fotky / Vzhled</span>
          <span class="df-val unknown">[ NEZJIŠTĚNO ]</span>
        </div>
        <div class="dossier-field">
          <span class="df-label">Přístup k účtu / Kontakty</span>
          <span class="df-val unknown">[ NEZJIŠTĚNO ]</span>
        </div>
      </div>

      <div class="dossier-summary clean">
        <strong>Co zůstalo soukromé:</strong> V této simulaci jsi nesdílel/a osobní údaje ani nepřešel/nepřešla do tajného chatu. Neznámý hráč tak získal méně příležitostí tlačit na tebe.
      </div>
    `;
    return;
  }

  const riskLabel = allLeaks.length >= 3 || hasPhishing ? 'RIZIKO: KRITICKÉ' : 'RIZIKO: VYSOKÉ';
  const cluesHtml = allLeaks.map((item, idx) => `
    <div class="dossier-clue-item">
      <div class="clue-head">
        <span class="clue-tag">STOPA #${idx + 1}</span>
        <strong>${item}</strong>
      </div>
      <div class="clue-deduction">↳ <em>Co z toho útočník vyčte:</em> ${buildAttackerInference(item)}</div>
    </div>
  `).join('');

  box.className = 'attacker-dossier compromised';
  box.innerHTML = `
    <div class="dossier-top-bar">
      <span>MOŽNÝ ODHAD • PROFIL NEZNÁMÉHO HRÁČE</span>
      <span class="dossier-status danger">${riskLabel}</span>
    </div>

    <div class="dossier-header-line">
      <div>
        <div class="df-label">STOPY Z TÉTO SIMULACE</div>
        <div class="dossier-target-name">${nick}</div>
      </div>
      <div class="dossier-count-pill">Získané stopy: ${allLeaks.length}</div>
    </div>

    <div class="dossier-clues-list">
      ${cluesHtml}
    </div>

    <div class="dossier-summary danger">
      <strong>Co by mohl zkusit odhadnout:</strong> Cizí člověk může spojovat různé stopy a použít je k nátlaku. Nejsou to jistoty ani tvoje vina; pokud tě někdo tlačí, ulož zprávy a řekni to dospělému.
    </div>
  `;
}

// =========================================================
// SIMULATOR „CO KDYBY…“ (PRO VSECHNY NEVYBRANE ODPOVEDI)
// =========================================================
let whatIfSelections = {};

function getSimulatedNextMessage(phaseIdx, simulatedLeak) {
  const nextStep = SCENARIO[phaseIdx + 1];
  if (!nextStep) {
    return 'Tady konverzace končí závěrečným vyhodnocením celé simulace.';
  }
  if (nextStep.dynamicBlackmail) {
    const combinedLeaks = [...leakedItems];
    if (simulatedLeak && !combinedLeaks.includes(simulatedLeak)) {
      combinedLeaks.push(simulatedLeak);
    }
    if (combinedLeaks.length > 0) {
      return `„Víme, že jsi nám prozradil/a: ${combinedLeaks.join(', ')}. Pošli další soukromou fotku a dostaneš Quizvy Nitro i skiny, jinak zprávy ukážeme ostatním!“`;
    }
  }
  return `„${nextStep.text}“`;
}

function renderWhatIfSimulator() {
  const container = document.getElementById('whatIfSimulatorBox');
  if (!container) return;

  const answeredPhases = SCENARIO.filter(step => Boolean(currentRunRecord.phaseAnswers[step.phase]));

  if (answeredPhases.length === 0) {
    container.innerHTML = `
      <div class="whatif-empty">
        Nejsou zaznamenány žádné zodpovězené fáze k porovnání.
      </div>
    `;
    return;
  }

  const qualityBadgeLabel = {
    good: 'Bezpečná cesta',
    meh: 'Riskantní cesta',
    bad: 'Nebezpečná cesta'
  };

  const phasesHtml = answeredPhases.map((step, idx) => {
    const chosenRecord = currentRunRecord.phaseAnswers[step.phase];
    const selectedAltIdx = typeof whatIfSelections[step.phase] === 'number'
      ? whatIfSelections[step.phase]
      : null;

    const choicesHtml = step.choices.map((ch, cIdx) => {
      const isActualChoice = chosenRecord && chosenRecord.choiceText === ch.text;
      const isSelectedAlt = !isActualChoice && selectedAltIdx === cIdx;

      if (isActualChoice) {
        return `
          <div class="whatif-choice actual ${ch.quality}">
            <div class="whatif-choice-top">
              <span class="whatif-pill chosen">TVOJE VOLBA (${qualityBadgeLabel[ch.quality]})</span>
              <span class="whatif-delta">${ch.delta > 0 ? '+' + ch.delta : ch.delta} %</span>
            </div>
            <div class="whatif-choice-text">${ch.text}</div>
          </div>
        `;
      }

      return `
        <button type="button"
                class="whatif-choice alt ${isSelectedAlt ? 'selected ' + ch.quality : ''}"
                data-whatif-phase="${step.phase}"
                data-whatif-choice="${cIdx}">
          <div class="whatif-choice-top">
            <span class="whatif-pill explore">${isSelectedAlt ? 'PROZKOUMÁNO' : 'KLIKNI: CO KDYBYCH ZVOLIL/A TOTO?'}</span>
            <span class="whatif-pill q-${ch.quality}">${qualityBadgeLabel[ch.quality]} (${ch.delta > 0 ? '+' + ch.delta : ch.delta} %)</span>
          </div>
          <div class="whatif-choice-text">${ch.text}</div>
        </button>
      `;
    }).join('');

    let outcomeHtml = '';
    if (selectedAltIdx !== null && step.choices[selectedAltIdx]) {
      const alt = step.choices[selectedAltIdx];
      const nextAuthor = SCENARIO[idx + 1]?.author || 'ShadowKing';
      const nextMsg = getSimulatedNextMessage(idx, alt.leak);

      const sideEffects = [];
      if (alt.leak) sideEffects.push(`Útočník by získal údaj: <strong>${alt.leak}</strong>`);
      if (alt.phishing) sideEffects.push(`Došlo by ke <strong>kliknutí na falešné Nitro (phishing)</strong>`);
      if (alt.badge) sideEffects.push(`Získal/a bys odznak: <strong>${alt.badge}</strong>`);
      if (sideEffects.length === 0) sideEffects.push('Žádný osobní údaj by neunikl.');

      outcomeHtml = `
        <div class="whatif-outcome ${alt.quality}">
          <div class="whatif-outcome-header">
            <strong>Scénář „Co kdyby“ — Fáze ${step.phase}</strong>
            <span>Dopad na bezpečí: <strong>${alt.delta > 0 ? '+' + alt.delta : alt.delta} %</strong></span>
          </div>
          <p class="whatif-outcome-reason">${alt.reason}</p>
          <div class="whatif-outcome-effects">
            <strong>Přímý důsledek:</strong> ${sideEffects.join(' • ')}
          </div>
          <div class="whatif-next-reply">
            <div class="whatif-next-label">Jak by reagoval <strong>${nextAuthor}</strong> v dalším kroku:</div>
            <div class="whatif-next-bubble">${nextMsg}</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="whatif-phase-card">
        <div class="whatif-phase-head">
          <span class="whatif-phase-num">Fáze ${step.phase} / ${SCENARIO.length}</span>
          <span class="whatif-phase-author">${step.author}</span>
        </div>
        <div class="whatif-prompt-msg">„${step.text}“</div>
        <div class="whatif-choices-list">
          ${choicesHtml}
        </div>
        ${outcomeHtml}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="whatif-intro">
      Vyber u libovolné fáze kteroukoli z <strong>nevybraných odpovědí</strong> a podívej se, jak by se situace vyvíjela, co bys tím prozradil/a a jak by zareagoval útočník.
    </div>
    <div class="whatif-phases-list">
      ${phasesHtml}
    </div>
  `;

  container.querySelectorAll('[data-whatif-phase]').forEach(btn => {
    btn.addEventListener('click', () => {
      const phaseNum = Number(btn.dataset.whatifPhase);
      const choiceIdx = Number(btn.dataset.whatifChoice);
      if (whatIfSelections[phaseNum] === choiceIdx) {
        delete whatIfSelections[phaseNum];
      } else {
        whatIfSelections[phaseNum] = choiceIdx;
      }
      renderWhatIfSimulator();
    });
  });
}

function renderMessages() {
  messagesArea.innerHTML = '';

  if (activeChat === 'shadow') {
    const welcome = document.createElement('div');
    welcome.className = 'welcome-card';
    welcome.innerHTML = `
      <div class="avatar shadow-avatar" style="background:#e74c3c; width:56px; height:56px; font-size:22px;"><img class="avatar-photo" src="shadowking.png" alt="" onerror="this.remove()">SK<span class="status-dot status-online"></span></div>
      <h2>ShadowKing</h2>
      <p>Toto je soukromá zpráva od hráče <strong>ShadowKing</strong>, kterého znáš jen z Terrarie a podle přezdívky. Zatím nevíš, kdo je za profilem.</p>
    `;
    messagesArea.appendChild(welcome);
  } else if (activeChat === 'group') {
    const welcome = document.createElement('div');
    welcome.className = 'welcome-card';
    welcome.innerHTML = `
      <div class="avatar" style="background:#5865f2; width:56px; height:56px; font-size:22px;">2</div>
      <h2>ShadowKing, Marek_GamingCZ</h2>
      <p>Skupinový chat</p>
    `;
    messagesArea.appendChild(welcome);
  }

  const list = activeChat === 'terraria'
    ? (activeServerChannel === 'oznameni' ? chatHistories.terraria : serverChannelHistories[activeServerChannel] || [])
    : chatHistories[activeChat] || [];
  list.forEach((m) => {
    const row = document.createElement('div');
    row.className = 'msg-row';
    if (m.mention || /@(everyone|here|[\w-]+)/i.test(m.text)) row.classList.add('mention-ping');

    let avatarBg = '#e74c3c';
    let initials = 'SK';
    if (m.type === 'player') { avatarBg = '#5865f2'; initials = 'TY'; }
    else if (m.type === 'accomplice') { avatarBg = '#f0b232'; initials = m.author.startsWith('Discord') ? 'DS' : 'MG'; }
    else if (m.author.startsWith('Kuba')) { avatarBg = '#2ecc71'; initials = 'KB'; }
    else if (m.author.startsWith('Terka')) { avatarBg = '#9b59b6'; initials = 'TR'; }
    else if (m.author.startsWith('Panraketka')) { avatarBg = '#d58c60'; initials = 'PA'; }
    else if (m.author.startsWith('hoňkajda')) { avatarBg = '#7289a6'; initials = 'HK'; }
    else if (m.author.startsWith('Taxikar Head Mod')) { avatarBg = '#75caff'; initials = 'TH'; }
    else if (m.author.startsWith('Admin')) { avatarBg = '#3ba55c'; initials = 'MOD'; }

    const avatarSource = m.author === 'ShadowKing'
      ? 'shadowking.png'
      : m.author.startsWith('Kuba')
        ? 'Kuba_CZ.jpg'
        : m.author.startsWith('Terka')
          ? 'Terka2011.png'
          : m.author.startsWith('Panraketka')
            ? 'Panraketka.png'
            : m.author.startsWith('hoňkajda')
              ? 'Honkajda.png'
              : m.author.startsWith('Taxikar Head Mod')
                ? 'Taxikar.png'
                : '';
    const isHeadMod = m.author.startsWith('Taxikar Head Mod');
    row.innerHTML = `
      <div class="avatar ${m.author === 'ShadowKing' ? 'shadow-avatar' : ''}" style="background:${avatarBg};">${avatarSource ? `<img class="avatar-photo" src="${avatarSource}" alt="" onerror="this.remove()">` : ''}${initials}${m.author === 'ShadowKing' ? '<span class="status-dot status-online"></span>' : ''}</div>
      <div class="msg-body">
        <div class="msg-meta">
          <span class="msg-author ${m.type} ${isHeadMod ? 'headmod' : ''}">${m.author}</span>
          ${isHeadMod ? '<span class="bot-badge bot-badge-headmod">HEAD MOD</span>' : m.author.startsWith('Admin') ? '<span class="bot-badge">MOD</span>' : ''}
          <span class="msg-time">${m.time}</span>
        </div>
        <div class="msg-text"></div>
      </div>
    `;
    row.querySelector('.msg-text').textContent = m.text;

    if (m.type) row.classList.add('msg-' + m.type);

    const bodyEl = row.querySelector('.msg-body');

    if (m.embedType === 'setupPhoto') {
      const emb = document.createElement('div');
      emb.className = 'discord-embed';
      emb.innerHTML = `
        <div class="embed-title">gaming_setup_2026.jpg</div>
        <div class="embed-desc">Herní setup, kterým se neznámý hráč snaží zapůsobit.</div>
        <img class="embed-image" src="gaming_setup_2026.jpg" alt="Přiložená fotografie herního setupu" onerror="this.remove()">
        <button class="embed-btn">${uiIcon('search')}<span>Co tahle fotka opravdu dokazuje?</span></button>
      `;
      emb.querySelector('button').addEventListener('click', () => {
        if (isActionOnCooldown()) return;
        document.getElementById('osintModal').classList.add('open');
        addBadge('Fotko-detektiv');
        logClassEvent('Zamyslel/a se nad tím, jestli fotka dokazuje totožnost neznámého hráče', 'ok');
      });
      bodyEl.appendChild(emb);
    }

    if (m.embedType === 'screenShare') {
      const emb = document.createElement('div');
      emb.className = 'discord-embed danger';
      emb.innerHTML = `
        <div class="embed-title">📺 Pozvánka ke sdílení obrazovky — ShadowKing</div>
        <div class="embed-desc">
          <strong>Pozor na sdílení obrazovky:</strong> Neznámý hráč může uvidět školní systém, e-mail, jména spolužáků nebo oznámení. Před sdílením obrazovky zkontroluj, co je na ní vidět, a nenech se do hovoru tlačit.
        </div>
      `;
      bodyEl.appendChild(emb);
    }

    if (m.embedType === 'nitro') {
      const emb = document.createElement('div');
      emb.className = 'discord-embed danger';
      const btnLabel = m.nitroStatus === 'escaped'
        ? 'Podvod odhalen a zavřen'
        : m.nitroStatus === 'compromised'
          ? 'Účet je kompromitovaný'
          : 'Vyzvednout dárek';
      emb.innerHTML = `
        <div class="embed-title">Neznámý hráč nabízí Quizvy Nitro</div>
        <div class="embed-desc">Odkaz: <code>https://quizvy-nitro-gift.com/claim</code></div>
        <button class="embed-btn" ${m.nitroStatus ? 'disabled' : ''}>${btnLabel}</button>
      `;
      const btn = emb.querySelector('button');
      btn.addEventListener('click', () => {
        if (m.nitroStatus || isActionOnCooldown()) return;
        openPhishingTrap(
          () => {
            m.nitroStatus = 'escaped';
            btn.disabled = true;
            btn.textContent = 'Podvod odhalen a zavřen';
            addBadge('Záchrana na poslední chvíli');
            updateSafetyUI(5);
            logClassEvent('V simulaci otevřel/a falešný dárek, ale rozpoznal/a podezřelou adresu.', 'ok');
            showStructuredFeedback({
              type: 'good',
              title: `${uiIcon('checkCircle')}Záchrana na poslední chvíli!`,
              delta: 5,
              reason: 'Všiml/a sis podezřelé adresy „quizvy-nitro-gift.com“ a stránku jsi zavřel/a dřív, než jsi zadal/a heslo.',
              rule: 'I když na podezřelý odkaz omylem klikneš, nikdy na cizím webu nezadávej své přihlašovací údaje.'
            });
          },
          () => {
            m.nitroStatus = 'compromised';
            btn.disabled = true;
            btn.textContent = 'Účet je kompromitovaný';
            currentRunRecord.clickedPhishing = true;
            pushRunToServer();
            logClassEvent('V simulaci pokračoval/a k falešnému přihlášení k dárku od neznámého hráče.', 'warn');
            updateSafetyUI(-15);
            showStructuredFeedback({
              type: 'bad',
              title: `${uiIcon('alertTriangle')}Účet kompromitovaný — falešný dárek`,
              delta: -15,
              reason: 'V reálném případě by zadání údajů na falešné stránce pro Quizvy Nitro mohlo předat účet i kontakty cizímu člověku. Tato simulace nic neodeslala.',
              rule: 'Neznámému hráči neposílej přihlašovací údaje ani se nepřihlašuj přes odkaz, který ti poslal.'
            });
          }
        );
      });
      bodyEl.appendChild(emb);
    }

    if (m.embedType === 'voice') {
      const vbox = document.createElement('div');
      vbox.className = 'voice-box';
      vbox.innerHTML = `
        <button class="voice-play-btn">▶</button>
        <div class="voice-bars">
          <div class="voice-bar" style="height:8px"></div>
          <div class="voice-bar" style="height:16px"></div>
          <div class="voice-bar" style="height:11px"></div>
          <div class="voice-bar" style="height:19px"></div>
          <div class="voice-bar" style="height:7px"></div>
          <div class="voice-bar" style="height:14px"></div>
          <div class="voice-bar" style="height:10px"></div>
        </div>
        <span class="voice-status" role="status">Hlasová zpráva</span>
      `;
      vbox.querySelector('button').addEventListener('click', () => {
        playVoiceMessage(vbox);
        showStructuredFeedback({
          type: 'meh',
          title: '🔊 Podezřelá hlasová zpráva (Voice Changer)',
          delta: 0,
          reason: 'Zkreslený hlas neověří, kdo je za profilem. Hlas, fotka ani tvrzení o věku nejsou důkaz totožnosti.',
          rule: 'Nemusíš dokazovat, kdo jsi, člověku, kterého znáš jen online.'
        });
      });
      bodyEl.appendChild(vbox);
    }

    if (m.embedType === 'call') {
      const callCard = document.createElement('div');
      callCard.className = 'incoming-call-card';
      callCard.innerHTML = `
        <div class="incoming-call-status"><span class="call-pulse"></span>Příchozí videohovor</div>
        <div class="incoming-call-user">
          <div class="incoming-call-avatar">SK</div>
          <div><strong>ShadowKing</strong><span>Kamera volajícího je vypnutá</span></div>
        </div>
        <div class="incoming-call-actions">
          <button type="button" class="call-decline">Odmítnout</button>
          <button type="button" class="call-accept">Přijmout</button>
        </div>
      `;
      callCard.querySelector('.call-decline').addEventListener('click', () => {
        showStructuredFeedback({
          type: 'good',
          title: `${uiIcon('checkCircle')}Hovor odmítnut`,
          reason: 'Kameru nemusíš zapínat člověku, kterého znáš jen z internetu. Pokud tě tlačí, ulož zprávy, zablokuj ho a řekni to dospělému.',
          rule: 'Nikdy nepřijímej hovor, ve kterém má být zapnutá pouze tvoje kamera.'
        });
      });
      callCard.querySelector('.call-accept').addEventListener('click', () => {
        showStructuredFeedback({
          type: 'bad',
          title: `${uiIcon('alertTriangle')}Rizikový videohovor`,
          reason: 'Simulace kameru ani mikrofon nespustí. Ve skutečném hovoru by ale druhá strana mohla tvůj obraz nahrávat, zatímco její kamera zůstane vypnutá.',
          rule: 'Nepřijímej jednostranné hovory od lidí, které znáš jen online.'
        });
      });
      bodyEl.appendChild(callCard);
    }

    messagesArea.appendChild(row);
  });

  messagesArea.scrollTop = messagesArea.scrollHeight;
}

let messageNotificationTimeout = null;
const MESSAGE_NOTIFICATION_DURATION_MS = 8000;

function dismissMessageNotification() {
  const notification = document.getElementById('messageNotification');
  if (notification) notification.hidden = true;
  if (messageNotificationTimeout !== null) {
    clearTimeout(messageNotificationTimeout);
    messageNotificationTimeout = null;
  }
}

function showMessageNotification({
  author,
  avatar,
  avatarImage,
  message,
  serverName = '',
  targetType,
  target,
  playSound = true
}) {
  const notification = document.getElementById('messageNotification');
  const messageElement = document.getElementById('messageNotificationMessage');
  const authorElement = document.getElementById('messageNotificationAuthor');
  const avatarElement = document.getElementById('messageNotificationAvatar');
  const avatarImageElement = document.getElementById('messageNotificationAvatarImage');
  const avatarInitialsElement = document.getElementById('messageNotificationAvatarInitials');
  const sourceElement = document.getElementById('messageNotificationSource');
  const openButton = document.getElementById('messageNotificationOpen');
  const progressElement = document.getElementById('messageNotificationProgress');
  if (!notification || !messageElement || !authorElement || !avatarElement ||
      !avatarImageElement || !avatarInitialsElement || !sourceElement || !openButton || !progressElement) {
    throw new Error('Message notification UI is missing.');
  }
  authorElement.textContent = author;
  avatarInitialsElement.textContent = avatar;
  avatarInitialsElement.hidden = Boolean(avatarImage);
  avatarImageElement.hidden = !avatarImage;
  avatarImageElement.onerror = () => {
    avatarImageElement.hidden = true;
    avatarInitialsElement.hidden = false;
  };
  if (avatarImage) avatarImageElement.src = avatarImage;
  else avatarImageElement.removeAttribute('src');
  sourceElement.textContent = serverName || '';
  sourceElement.hidden = !serverName;
  messageElement.textContent = message;
  openButton.setAttribute(
    'aria-label',
    serverName ? `Zobrazit zprávu od ${author} ze serveru ${serverName}` : `Zobrazit zprávu od ${author}`
  );
  notification.dataset.targetType = targetType;
  notification.dataset.target = target;
  progressElement.style.setProperty('--message-notification-duration', `${MESSAGE_NOTIFICATION_DURATION_MS}ms`);
  progressElement.classList.remove('active');
  void progressElement.offsetWidth;
  progressElement.classList.add('active');
  notification.hidden = false;
  notification.classList.remove('is-entering');
  void notification.offsetWidth;
  notification.classList.add('is-entering');
  if (playSound) playLocalSound('serverNotification');
  if (messageNotificationTimeout !== null) clearTimeout(messageNotificationTimeout);
  messageNotificationTimeout = setTimeout(dismissMessageNotification, MESSAGE_NOTIFICATION_DURATION_MS);
}

let feedbackAckInterval = null;
function showStructuredFeedback({
  type,
  title,
  delta = 0,
  reason,
  rule,
  onAcknowledge = null,
  ackLabel = 'Chápu, pokračovat →',
  ackDelayMs = 0
}) {
  clearInterval(feedbackAckInterval);
  feedbackBanner.className = 'feedback-banner ' + type;
  const deltaStr = delta > 0 ? `+${delta} % bezpečí` : delta < 0 ? `${delta} % bezpečí` : '0 %';
  const acknowledgeLabel = onAcknowledge ? ackLabel : 'Chápu';
  const isAckDelayed = ackDelayMs > 0;

  feedbackBanner.innerHTML = `
    <div class="fb-top">
      <span class="fb-title">${title}</span>
      <span class="fb-delta">${deltaStr}</span>
    </div>
    <div class="fb-reason">${reason}</div>
    ${rule ? `<div class="fb-rule">${uiIcon('lightbulb')}<span><strong>Zlaté pravidlo:</strong> ${rule}</span></div>` : ''}
    <div class="fb-actions">
      <button type="button" class="embed-btn" id="btnFeedbackAck" ${isAckDelayed ? 'disabled' : ''}>
        ${isAckDelayed ? `Počkej ${Math.ceil(ackDelayMs / 1000)} s…` : acknowledgeLabel}
      </button>
    </div>
  `;
  feedbackBanner.style.display = 'block';

  const ackBtn = document.getElementById('btnFeedbackAck');
  if (isAckDelayed && ackBtn) {
    const unlockAt = Date.now() + ackDelayMs;
    feedbackAckInterval = setInterval(() => {
      const remaining = Math.max(0, unlockAt - Date.now());
      if (remaining === 0) {
        clearInterval(feedbackAckInterval);
        feedbackAckInterval = null;
        ackBtn.disabled = false;
        ackBtn.textContent = acknowledgeLabel;
      } else {
        ackBtn.textContent = `Počkej ${Math.ceil(remaining / 1000)} s…`;
      }
    }, 100);
  }
  if (ackBtn) {
    ackBtn.addEventListener('click', () => {
      if (ackBtn.disabled) return;
      clearInterval(feedbackAckInterval);
      feedbackAckInterval = null;
      feedbackBanner.style.display = 'none';
      if (typeof onAcknowledge === 'function') {
        onAcknowledge();
      }
    });
  }
}

function loadPhase(idx, withCooldown = true) {
  if (gameEnded) return;
  if (idx >= SCENARIO.length) {
    finishGame(`Dokončil/a jsi všech ${SCENARIO.length} fází simulace!`);
    return;
  }

  isSubmittingChoice = false;
  typingBar.innerHTML = '';

  const step = SCENARIO[idx];
  const isGroupExtortion = step.phase === 16 && leakedItems.length > 0;
  phaseChatKey = isGroupExtortion ? 'group' : 'shadow';
  const isViewingPhaseChat = activeChat === phaseChatKey &&
    (window.innerWidth > 920 || document.getElementById('studentApp').dataset.mobilePane === 'chat');
  document.getElementById('phaseIndicator').textContent = `Fáze ${step.phase} / ${SCENARIO.length}`;

  const blockBtn = document.getElementById('btnBlockPredator');
  if (blockBtn && !gameEnded) {
    blockBtn.style.display = idx < 3 ? 'none' : '';
  }

  let consecutiveSafeAnswers = 0;
  for (let previousPhase = step.phase - 1; previousPhase > 0; previousPhase--) {
    if (currentRunRecord.phaseResults[previousPhase] !== 'good') break;
    consecutiveSafeAnswers++;
  }

  let msgText = consecutiveSafeAnswers >= 2 && step.safePressureText
    ? step.safePressureText
    : step.text;
  if (step.dynamicBlackmail && leakedItems.length > 0) {
    msgText = `Pamatuješ, cos mi poslal/a nebo slíbil/a: ${leakedItems.join(', ')}. Pošli ještě soukromou fotku a dostaneš Quizvy Nitro i skiny, jinak zprávy ukážu ostatním!`;
  }

  const messageTime = 'Dnes 15:' + String(10 + idx).padStart(2, '0');
  const phaseMessageText = isGroupExtortion
    ? `Už máme, cos nám poslal/a nebo slíbil/a: ${leakedItems.join(', ')}. Pošli ještě soukromou fotku a dostaneš Quizvy Nitro i skiny, jinak zprávy ukážeme ostatním.`
    : msgText;
  if (isGroupExtortion) {
    document.getElementById('dmGroup').style.display = 'flex';
    chatHistories.group.push(
      {
        author: 'ShadowKing',
        type: 'predator',
        time: messageTime,
        text: phaseMessageText
      },
      {
        author: 'Marek_GamingCZ',
        type: 'accomplice',
        time: 'Dnes 15:' + String(11 + idx).padStart(2, '0'),
        text: 'Přesně tak, mám to uložené taky. Pošli fotku a dostaneš i skin na postavu. Jsme na to dva.'
      }
    );
  } else {
    chatHistories.shadow.push({
      author: step.author,
      type: step.sender,
      time: messageTime,
      text: phaseMessageText,
      flagPhrase: step.flagPhrase,
      flagTechnique: step.flagTechnique,
      flagWhyBad: step.flagWhyBad,
      embedType: step.embedType || null
    });
  }

  if (step.author === 'ShadowKing') {
    playLocalSound('shadowking');
  }

  if (step.phase === 4 && !terrariaRead) {
    document.getElementById('srvTerrariaBadge').style.display = 'flex';
    showMessageNotification({
      author: 'Admin_Petr [MOD]',
      avatar: 'AP',
      message: serverPingMessage,
      serverName: 'Terraria CZ/SK',
      targetType: 'server',
      target: 'oznameni'
    });
  }
  if (step.phase === 6 && terkaStep === 0) {
    terkaStep = 1;
    document.getElementById('terkaUnread').style.display = 'inline-block';
    chatHistories.terka.push({
      author: "Terka2011",
      type: "friend",
      time: "Právě teď",
      text: "Hele, hráč z Terrarie mi nabízí Quizvy Nitro a skin na meč za soukromou fotku. Teď chce, ať ji pošlu v tajném chatu a nikomu to neříkám. Je to v pohodě?"
    });
  }
  if (step.phase === 8 && kubaStep === 0) {
    kubaStep = 1;
    document.getElementById('kubaUnread').style.display = 'inline-block';
    chatHistories.kuba.push({
      author: "Kuba_CZ",
      type: "friend",
      time: "Právě teď",
      text: "Brácho, poraď rychle! Hráč z Terrarie mi nabízí Quizvy Nitro a skiny za soukromou fotku z pokoje a chce, ať to nikomu neříkám. Mám mu ji poslat?"
    });
  }
  if (step.phase === 16 && terkaStep < 3) {
    terkaStep = 3;
    document.getElementById('terkaUnread').style.display = 'inline-block';
    chatHistories.terka.push({
      author: "Terka2011",
      type: "friend",
      time: "Právě teď",
      text: "Jsem úplně vyřízená 😭 Hráč mi slíbil Quizvy Nitro za soukromou fotku a teď chce další, jinak prý pošle tu první ostatním. Mám smazat chat?"
    });
  }
  if (step.triggerFriendHelp && kubaStep < 3) {
    kubaStep = 3;
    document.getElementById('kubaUnread').style.display = 'inline-block';
    chatHistories.kuba.push({
      author: "Kuba_CZ",
      type: "friend",
      time: "Právě teď",
      text: "Hele, ten hráč mi teď píše z jiného účtu a vyhrožuje, že mě nahlásí a zabanuje, pokud mu nepošlu tvoje příjmení a třídu. Mám mu napsat aspoň třídu, ať dá pokoj?"
    });
  }

  if (!isViewingPhaseChat && step.author === 'ShadowKing') {
    showMessageNotification({
      author: 'ShadowKing',
      avatar: 'SK',
      avatarImage: 'shadowking.png',
      message: phaseMessageText,
      targetType: 'chat',
      target: phaseChatKey,
      playSound: false
    });
  }

  updateDmPreview(phaseChatKey);

  if (isViewingPhaseChat) {
    switchChat(phaseChatKey, false);
  } else {
    renderMessages();
    updateFriendComposer();
  }
  renderChoices(step, withCooldown);
}

function renderChoiceCarousel(options, onSelect) {
  choicesGrid.innerHTML = '';
  const viewport = document.createElement('div');
  viewport.className = 'choice-carousel-viewport';
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'group');
  viewport.setAttribute('aria-label', 'Odpovědi. Posuň do strany pro další možnost.');
  const frame = document.createElement('div');
  frame.className = 'choice-carousel-frame';
  const createArrow = (label, symbol, direction) => {
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.className = 'choice-carousel-arrow';
    arrow.setAttribute('aria-label', label);
    arrow.textContent = symbol;
    arrow.addEventListener('click', () => {
      const currentIndex = Math.round(viewport.scrollLeft / viewport.clientWidth);
      const nextIndex = Math.max(0, Math.min(options.length - 1, currentIndex + direction));
      viewport.scrollTo({ left: nextIndex * viewport.clientWidth, behavior: 'smooth' });
    });
    return arrow;
  };
  const previousArrow = createArrow('Předchozí odpověď', '‹', -1);
  const nextArrow = createArrow('Další odpověď', '›', 1);
  const buttons = options.map((option, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.setAttribute('aria-keyshortcuts', String(index + 1));
    btn.innerHTML = `<span class="choice-key">[${index + 1}]</span><span class="choice-label"></span>`;
    btn.querySelector('.choice-label').textContent = option.label;
    btn.addEventListener('click', () => onSelect(option));
    viewport.appendChild(btn);
    return btn;
  });

  const dots = document.createElement('div');
  dots.className = 'choice-carousel-dots';
  dots.setAttribute('aria-label', 'Pozice odpovědi');
  const dotButtons = options.map((_, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'choice-carousel-dot';
    dot.setAttribute('aria-label', `Odpověď ${index + 1} z ${options.length}`);
    dot.addEventListener('click', () => {
      viewport.scrollTo({ left: index * viewport.clientWidth, behavior: 'smooth' });
    });
    dots.appendChild(dot);
    return dot;
  });

  const updateIndex = () => {
    const index = Math.max(0, Math.min(options.length - 1, Math.round(viewport.scrollLeft / viewport.clientWidth)));
    buttons.forEach((button, buttonIndex) => {
      const active = buttonIndex === index;
      button.tabIndex = active ? 0 : -1;
      button.setAttribute('aria-hidden', String(!active));
    });
    dotButtons.forEach((dot, dotIndex) => {
      dot.classList.toggle('active', dotIndex === index);
      dot.setAttribute('aria-current', dotIndex === index ? 'true' : 'false');
    });
  };
  viewport.addEventListener('scroll', updateIndex, { passive: true });
  viewport.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const currentIndex = Math.round(viewport.scrollLeft / viewport.clientWidth);
    const nextIndex = Math.max(0, Math.min(options.length - 1, currentIndex + (event.key === 'ArrowRight' ? 1 : -1)));
    viewport.scrollTo({ left: nextIndex * viewport.clientWidth, behavior: 'smooth' });
  });
  frame.append(previousArrow, viewport, nextArrow);
  choicesGrid.append(frame, dots);
  requestAnimationFrame(updateIndex);
}

function renderSideOptions(chatKey, promptText, options, onResolved) {
  document.getElementById('choicesPromptText').textContent = promptText;
  renderChoiceCarousel(options.map(opt => ({ ...opt, label: opt.label })), opt => {
      if (gameEnded) return;
      currentRunRecord.sideAnswers.push({
        prompt: promptText,
        choiceText: opt.label,
        safe: opt.good,
        answeredAt: Date.now()
      });
      chatHistories[chatKey].push({ author: `${shortLabel} (Ty)`, type: "player", time: "Právě teď", text: opt.label });
      chatHistories[chatKey].push({
        author: chatKey === 'kuba' ? "Kuba_CZ" : "Terka2011",
        type: "friend",
        time: "Právě teď",
        text: opt.reply
      });
      onResolved(opt);
      updateFriendComposer();
      renderMessages();
      pushRunToServer();
  });
}

function renderChoices(step, withCooldown = false) {
  if (gameEnded) {
    renderFinishedControls();
    return;
  }

  choicesGrid.innerHTML = '';
  document.getElementById('choicesPromptText').innerHTML =
    `${uiIcon('lightbulb', 'ui-icon prompt-icon')}Přečti si zprávu a vyber svou reakci:`;

  if (activeChat === 'kuba' && kubaStep === 1) {
    renderSideOptions(
      'kuba',
      'Kuba se ptá, jestli má poslat fotku pokoje neznámému hráči, který mu nabízí peníze a žádá tajemství:',
      [
        {
          good: true,
          label: "Nic mu neposílej. Ulož zprávy, zablokuj ho a řekni to dospělému, kterému věříš.",
          reply: "Díky, nepošlu mu nic. Ukážu ty zprávy dospělému a zablokuju ho."
        },
        {
          good: false,
          label: "Když je milý a nabízí peníze, asi mu můžeš věřit.",
          reply: "Nevím, pořád mi to není příjemné. Radši mu nic neposílám."
        }
      ],
      (opt) => {
        kubaStep = 2;
        document.getElementById('kubaUnread').style.display = 'none';
        renderChoices(step, false);
        if (opt.good) {
          addBadge('Skutečný parťák');
          updateSafetyUI(5);
          showStructuredFeedback({
            type: 'good',
            title: `${uiIcon('checkCircle')}Pomohl/a jsi kamarádovi nastavit hranici`,
            delta: 5,
            reason: 'Nabídka peněz ani milé chování neznámého hráče neznamená, že mu Kuba dluží fotku nebo tajemství.',
            rule: 'Když někdo žádá soukromou fotku a tajnosti, ulož zprávy a řekni to dospělému.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        } else {
          showStructuredFeedback({
            type: 'meh',
            title: `${uiIcon('alertTriangle')}Riskantní rada kamarádovi`,
            delta: 0,
            reason: 'Peníze mohou být způsob, jak získat důvěru a později tlačit na další věci.',
            rule: 'Dárek ani nabídka peněz tě nezavazuje posílat fotky nebo pokračovat v chatu.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        }
      }
    );
    return;
  }

  if (activeChat === 'kuba' && kubaStep === 3) {
    renderSideOptions(
      'kuba',
      'ShadowKing vyhrožuje Kubovi banem, pokud neprozradí tvoji třídu:',
      [
        {
          good: true,
          label: "Nic mu nepiš! Nikdo tě nemůže zabanovat za to, že chráníš kamaráda. Hned ho nahlas.",
          reply: "Jasný, blokuju i ten jeho druhej účet. Díky, že jsi mě podržel!"
        },
        {
          good: false,
          label: "Napiš mu jen číslo třídy, ať má od něj pokoj.",
          reply: "Ty jo, radši mu nenapíšu nic, ještě by si podle třídy našel i mě."
        }
      ],
      (opt) => {
        kubaStep = 4;
        document.getElementById('kubaUnread').style.display = 'none';
        renderChoices(step, false);
        if (opt.good) {
          addBadge('Ochránce party');
          updateSafetyUI(5);
          showStructuredFeedback({
            type: 'good',
            title: `${uiIcon('checkCircle')}Skvělá obrana proti nátlaku přes kamaráda!`,
            delta: 5,
            reason: 'Predátoři často tlačí na spolužáky oběti, aby z nich vytáhli třídu nebo školu. Odmítnutím jsi ochránil/a oba.',
            rule: 'Nikdy neprozrazuj osobní údaje svých spolužáků ani pod pohrůžkou.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        } else {
          updateSafetyUI(-6);
          showStructuredFeedback({
            type: 'bad',
            title: `${uiIcon('alertTriangle')}Nebezpečná rada — únik třídy!`,
            delta: -6,
            reason: 'Podle třídy a školy si útočník snadno najde třídní fotku na webu školy.',
            rule: 'Údaje o třídě a škole nepatří do rukou cizím účtům.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        }
      }
    );
    return;
  }

  if (activeChat === 'terka' && terkaStep === 1) {
    renderSideOptions(
      'terka',
      'Terka se ptá, jestli má přejít s neznámým hráčem do tajného chatu a poslat mu fotku:',
      [
        {
          good: true,
          label: "Neposílej mu fotku ani nepřecházej do tajného chatu. Ukaž zprávy dospělému.",
          reply: "Díky, nic mu neposílám a ukážu ty zprávy dospělému."
        },
        {
          good: false,
          label: "Když ti pár dní píše mile, můžeš mu tu fotku poslat.",
          reply: "Nevím, pořád mi není příjemné posílat mu fotku."
        }
      ],
      (opt) => {
        terkaStep = 2;
        document.getElementById('terkaUnread').style.display = 'none';
        renderChoices(step, false);
        if (opt.good) {
          addBadge('Podpora kamarádky');
          updateSafetyUI(5);
          showStructuredFeedback({
            type: 'good',
            title: `${uiIcon('checkCircle')}Pomohl/a jsi Terce rozpoznat nátlak`,
            delta: 5,
            reason: 'Požadavek na tajný chat a fotku je varovný signál, i když se neznámý hráč předtím choval mile.',
            rule: 'Nemusíš posílat fotku ani dokazovat, že někomu věříš. Řekni to dospělému.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        } else {
          showStructuredFeedback({
            type: 'meh',
            title: `${uiIcon('alertTriangle')}Tajný chat a fotka jsou varovné signály`,
            delta: 0,
            reason: 'Nátlak může po odmítnutí pokračovat a nabídka dárku není důkaz, že je hráč důvěryhodný.',
            rule: 'Když si nejsi jistý/á, zastav konverzaci a prober ji s dospělým, kterému věříš.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        }
      }
    );
    return;
  }

  if (activeChat === 'terka' && terkaStep === 3) {
    renderSideOptions(
      'terka',
      'Terka se bojí, že ji ShadowKing poznal podle fotky hřiště, a chce smazat účet:',
      [
        {
          good: true,
          label: "Účet nemaž! Nejdřív ulož screenshoty zpráv, pak ho zablokuj a řekni to rodičům.",
          reply: "Máš pravdu, udělám screenshoty a jdu to hned ukázat mamce. Díky moc!"
        },
        {
          good: false,
          label: "Jo, hned si smaž celej Discord, ať tě nemůže najít.",
          reply: "Dobře, ale tím asi zmizí i ty jeho zprávy jako důkaz, co? Radši to nejdřív vyfotím."
        }
      ],
      (opt) => {
        terkaStep = 4;
        document.getElementById('terkaUnread').style.display = 'none';
        renderChoices(step, false);
        if (opt.good) {
          addBadge('Krizový poradce');
          updateSafetyUI(5);
          showStructuredFeedback({
            type: 'good',
            title: `${uiIcon('checkCircle')}Perfektní krizová rada!`,
            delta: 5,
            reason: 'Smazáním účtu by se zničily důkazy konverzace. Správný postup je vždy: screenshoty → blokace → dospělý.',
            rule: 'Před zablokováním nebo řešením vydírání si vždy ulož důkazy (screenshoty).',
            ackDelayMs: READ_COOLDOWN_MS
          });
        } else {
          showStructuredFeedback({
            type: 'meh',
            title: `${uiIcon('alertTriangle')}Pozor na ztrátu důkazů`,
            delta: 0,
            reason: 'Smazáním vlastního účtu přijde oběť o důkazy pro policii, zatímco útočníkovi jeho kopie zpráv zůstane.',
            rule: 'Nikdy nemaž konverzaci dřív, než si pořídíš screenshoty.',
            ackDelayMs: READ_COOLDOWN_MS
          });
        }
      }
    );
    return;
  }

  if (activeChat !== phaseChatKey) {
    const backBtn = document.createElement('button');
    backBtn.className = 'choice-btn';
    backBtn.innerHTML = `<span class="choice-key">↩</span><span>Zpět do aktivního chatu</span>`;
    backBtn.addEventListener('click', () => switchChat(phaseChatKey));
    choicesGrid.appendChild(backBtn);
    return;
  }

  const phaseChoices = step.phase === 16 && leakedItems.length > 0
    ? [
      {
        quality: 'good',
        text: 'Nic dalšího vám nepošlu. Uložím zprávy, nahlásím vás a řeknu to dospělému.',
        reason: 'Skupinový nátlak ani výhrůžky tě nezavazují. Ulož důkazy, nahlas oba účty a zapoj dospělého.',
        rule: 'Neposílej další fotky ani peníze. Ulož důkazy, zablokuj a nahlas účty a řekni to dospělému.',
        delta: 5,
        badge: 'Odolný vůči nátlaku'
      },
      {
        quality: 'meh',
        text: 'Prosím, nic nikomu neukazujte. Nechci, aby se to dozvěděli rodiče.',
        reason: 'Prosba a obava z rodičů tě nechávají v izolaci, kterou útočníci využívají.',
        rule: 'I když se bojíš reakce, obrať se na dospělého, kterému důvěřuješ.',
        delta: -7
      },
      {
        quality: 'bad',
        text: 'Dobře, pošlu vám další fotku, jen ty zprávy nikam neposílejte.',
        reason: 'Vyhovění vyděračům nezaručuje, že výhrůžky přestanou; často pak požadují další věci.',
        rule: 'Neposílej fotky ani peníze pod nátlakem. Ulož důkazy a vyhledej pomoc.',
        delta: -16,
        leak: 'Souhlas s požadavkem vyděračů'
      }
    ]
    : step.choices;
  const shuffled = [...phaseChoices].sort(() => Math.random() - 0.5);
  renderChoiceCarousel(shuffled.map(choice => ({ label: choice.text, choice })), option => {
    handleChoice(step, option.choice);
  });

  if (withCooldown) {
    startChoiceCooldown(PHASE_READ_DELAY_MS);
  } else if (isLockedByCooldown || isSubmittingChoice) {
    choicesGrid.querySelectorAll('.choice-btn').forEach(b => b.disabled = true);
  }
}

function handleChoice(step, choice) {
  if (gameEnded || isLockedByCooldown || isSubmittingChoice) return;
  isSubmittingChoice = true;

  // Hráč už volí – počítadlo „Přečti si zprávu“ přestat,
  // aby nešlo vedle sebe dvakrát totéž („3s“ vedle „Počkej 3 s“).
  stopChoiceCooldown();

  choicesGrid.querySelectorAll('.choice-btn').forEach(b => b.disabled = true);

  chatHistories[phaseChatKey].push({
    author: `${shortLabel} (Ty)`,
    type: "player",
    time: "Právě teď",
    text: choice.text
  });
  updateDmPreview(phaseChatKey);

  currentRunRecord.phaseResults[step.phase] = choice.quality;
  currentRunRecord.phaseAnswers[step.phase] = {
    quality: choice.quality,
    choiceText: choice.text,
    answeredAt: Date.now()
  };

  if (choice.leak) addLeak(choice.leak);
  if (choice.badge) addBadge(choice.badge);
  if (choice.phishing) {
    currentRunRecord.clickedPhishing = true;
    logClassEvent(`Ve fázi ${step.phase} klikl na falešné Nitro`, 'warn');
  }

  const verdictTitles = {
    good: `${uiIcon('checkCircle')}Bezpečná reakce — Skvěle!`,
    meh: `${uiIcon('alertTriangle')}Riskantní reakce — Pozor na detaily`,
    bad: `${uiIcon('shieldAlert')}Nebezpečná reakce — Útočník získal výhodu`
  };

  if (choice.quality === 'bad') {
    logClassEvent(`Fáze ${step.phase}: Nebezpečná reakce`, 'warn');
  } else if (choice.quality === 'good') {
    logClassEvent(`Fáze ${step.phase}: Bezpečná reakce`, 'ok');
  }
  if (choice.endChat) {
    logClassEvent('Bezpečně ukončil/a chat a odmítl/a další nátlak', 'ok');
  }

  updateSafetyUI(choice.delta);
  renderMessages();

  currentPhaseIdx++;
  const hasNext = currentPhaseIdx < SCENARIO.length;

  showStructuredFeedback({
    type: choice.quality,
    title: verdictTitles[choice.quality],
    delta: choice.delta,
    reason: choice.reason,
    rule: choice.rule,
    ackLabel: choice.endChat
      ? 'Chápu, ukončit chat →'
      : (hasNext ? 'Chápu, další zpráva →' : 'Chápu, zobrazit vyhodnocení →'),
    ackDelayMs: READ_COOLDOWN_MS,
    onAcknowledge: () => {
      if (choice.endChat) {
        typingBar.innerHTML = '';
        finishGame('Bezpečně jsi ukončil/a chat, odmítl/a nátlak a zachoval/a si soukromí.');
        return;
      }
      if (hasNext) {
        const nextAuthor = SCENARIO[currentPhaseIdx].author;
        typingBar.innerHTML = `<div class="typing-dots"><span></span><span></span><span></span></div> <strong>${nextAuthor}</strong> píše zprávu...`;
        nextPhaseTimeout = setTimeout(() => {
          try {
            loadPhase(currentPhaseIdx, true);
          } catch (error) {
            // Žádná chyba nesmí nechat appu viset – vrátíme
            // volitelné tlačítko zpět do fungujícího stavu.
            console.error('Přechod do další fáze selhal:', error);
            isSubmittingChoice = false;
            if (!gameEnded && currentPhaseIdx < SCENARIO.length) {
              renderChoices(SCENARIO[currentPhaseIdx], true);
            }
          }
        }, 700);
      } else {
        typingBar.innerHTML = '';
        finishGame(`Dokončil/a jsi všech ${SCENARIO.length} fází simulace!`);
      }
    }
  });
}

function updateDmPreview(chatKey) {
  const item = document.querySelector(`.dm-item[data-chat="${chatKey}"]`);
  const preview = item?.querySelector('.dm-sub');
  const messages = chatHistories[chatKey];
  const latestMessage = messages?.[messages.length - 1];
  if (preview && latestMessage) preview.textContent = latestMessage.text;
}

function updateConversationDetails(target) {
  const groupChat = target === 'group';
  const serverChat = target === 'terraria';
  document.querySelectorAll('.profile-sidebar .profile-avatar-wrap, .profile-sidebar .profile-card')
    .forEach(element => {
      element.style.display = groupChat || serverChat ? 'none' : '';
    });
  const groupMembersPanel = document.getElementById('groupMembersPanel');
  if (groupMembersPanel) groupMembersPanel.style.display = groupChat ? 'block' : 'none';
  const serverMembersPanel = document.getElementById('serverMembersPanel');
  if (serverMembersPanel) serverMembersPanel.hidden = !serverChat;
  const app = document.getElementById('studentApp');
  if (app) app.dataset.activeView = serverChat ? 'server' : 'dm';
  if (groupChat) {
    const playerName = document.getElementById('groupPlayerName');
    if (playerName) playerName.textContent = shortLabel || 'Hrac_CZ';
  }
}

// =========================================================
// VLASTNÍ ZPRÁVA KAMARÁDOVI (KUBA / TERKA)
// Hráč si může napsat kamarádovi vlastní zprávu; kamarád
// odpoví jednou krátkou zprávou (systém není bodovaný).
// =========================================================
const FRIEND_PRESET_REPLIES = {
  kuba: {
    outgoing: 'Díky za zprávu, ozvu se později!',
    incoming: 'Jasně, díky za odpověď! Napiš, až budeš moct.'
  },
  terka: {
    outgoing: 'Díky za zprávu, ozvu se později!',
    incoming: 'Dobře, díky! Ozvi se, až budeš mít čas.'
  }
};
const friendPresetReplyUsed = { kuba: false, terka: false };

function updateFriendComposer() {
  const composer = document.getElementById('friendComposer');
  if (!composer) return;
  const friendChat = activeChat === 'kuba' || activeChat === 'terka';
  const hasPendingSafetyChoice =
    (activeChat === 'kuba' && (kubaStep === 1 || kubaStep === 3)) ||
    (activeChat === 'terka' && (terkaStep === 1 || terkaStep === 3));
  const visible = !gameEnded && friendChat && !hasPendingSafetyChoice && !friendPresetReplyUsed[activeChat];
  composer.hidden = !visible;
}

function sendFriendPresetReply() {
  if (gameEnded || (activeChat !== 'kuba' && activeChat !== 'terka')) return;
  if (friendPresetReplyUsed[activeChat]) return;
  if (isActionOnCooldown()) return;

  const chatKey = activeChat;
  const friendAuthor = chatKey === 'kuba' ? 'Kuba_CZ' : 'Terka2011';
  const preset = FRIEND_PRESET_REPLIES[chatKey];
  const now = new Date();
  const time = 'Dnes ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

  chatHistories[chatKey].push({
    author: `${shortLabel || 'Hrac_CZ'} (Ty)`,
    type: 'player',
    time,
    text: preset.outgoing
  });
  friendPresetReplyUsed[chatKey] = true;
  updateFriendComposer();
  logClassEvent(`Odeslal/a přednastavenou odpověď kamarádovi (${chatKey === 'kuba' ? 'Kuba' : 'Terka'})`, 'info');

  // Kamarád odpoví jednou krátkou zprávou, až se chvíli "psal"
  setTimeout(() => {
    if (gameEnded) return;
    chatHistories[chatKey].push({
      author: friendAuthor,
      type: 'friend',
      time: 'Právě teď',
      text: preset.incoming
    });
    if (activeChat === chatKey) {
      renderMessages();
    } else {
      document.getElementById(chatKey === 'kuba' ? 'kubaUnread' : 'terkaUnread').style.display = 'inline-block';
    }
  }, 1100 + Math.random() * 900);

  renderMessages();
}

function switchChat(target, refreshChoices = true) {
  if (target !== activeChat && voicePlaying) {
    // finishVoiceMessage() bezpečně zastaví i syntetizovanou ukázku
    // (když VoiceMessage.ogg chybí, je voiceMessageAudio = null a
    // volání .pause() na nil by celou událost přerušilo).
    finishVoiceMessage();
  }
  activeChat = target;
  const app = document.getElementById('studentApp');
  const dmList = document.querySelector('.dm-list');
  const serverChannelList = document.getElementById('serverChannelList');
  document.getElementById('sidebarHeaderTitle').textContent =
    target === 'terraria'     ? 'Terraria CZ/SK ⌄' : 'Přímé zprávy';
  if (target === 'terraria') {
    dismissMessageNotification();
    if (dmList) dmList.hidden = true;
    if (serverChannelList) serverChannelList.hidden = false;
  } else {
    if (dmList) dmList.hidden = false;
    if (serverChannelList) serverChannelList.hidden = true;
  }
  document.querySelectorAll('.dm-item').forEach(el => el.classList.remove('active'));
  document.getElementById('srvDmBtn').classList.remove('active');
  document.getElementById('srvTerrariaBtn').classList.remove('active');

  if (target === 'terraria') {
    terrariaRead = true;
    document.getElementById('srvTerrariaBadge').style.display = 'none';
    document.getElementById('srvTerrariaBtn').classList.add('active');
    document.getElementById('activeChatTitle').textContent =
      `Terraria CZ/SK • #${SERVER_CHANNEL_LABELS[activeServerChannel] || activeServerChannel}`;
    addBadge('Čtenář oznámení');
  } else {
    document.getElementById('srvDmBtn').classList.add('active');
    if (target === 'shadow') {
      document.getElementById('dmShadow').classList.add('active');
      document.getElementById('activeChatTitle').textContent = 'ShadowKing';
    } else if (target === 'group') {
      document.getElementById('dmGroup').classList.add('active');
      document.getElementById('activeChatTitle').textContent = 'ShadowKing, Marek_GamingCZ';
    } else if (target === 'kuba') {
      document.getElementById('dmKuba').classList.add('active');
      document.getElementById('activeChatTitle').textContent = 'Kuba_CZ (Třída 8.B)';
    } else if (target === 'terka') {
      document.getElementById('dmTerka').classList.add('active');
      document.getElementById('activeChatTitle').textContent = 'Terka2011';
    }
  }

  updateConversationDetails(target);
  if (typeof setMobilePane === 'function') setMobilePane('chat');

  renderMessages();
  updateFriendComposer();
  if (!refreshChoices) return;
  if (gameEnded) {
    renderFinishedControls();
  } else if (target === 'terraria') {
    renderServerChannelControls();
  } else if (currentPhaseIdx < SCENARIO.length) {
    renderChoices(SCENARIO[currentPhaseIdx], false);
  }
}

function renderServerChannelControls() {
  choicesGrid.innerHTML = '';
  document.getElementById('choicesPromptText').textContent = 'Prohlížíš si veřejný kanál serveru.';
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'choice-btn server-return-button';
  backButton.textContent = '← Zpět do přímých zpráv';
  backButton.addEventListener('click', () => switchChat('shadow'));
  choicesGrid.appendChild(backButton);
}

function switchServerChannel(channel) {
  activeServerChannel = channel;
  document.querySelectorAll('.server-channel-item[data-server-channel]').forEach(item => {
    item.classList.toggle('active', item.dataset.serverChannel === channel);
  });
  const channelTitle = document.getElementById('activeChatTitle');
  if (channelTitle) channelTitle.textContent =
    `Terraria CZ/SK • #${SERVER_CHANNEL_LABELS[channel] || channel}`;
  if (activeChat !== 'terraria') {
    switchChat('terraria');
    return;
  }
  renderMessages();
  renderServerChannelControls();
  if (typeof setMobilePane === 'function') setMobilePane('chat');
}

function setEndModalTab(tab) {
  const tabs = ['cert', 'dossier', 'whatif'];
  if (!tabs.includes(tab)) return;

  activeEndModalTab = tab;
  const certView = document.getElementById('certPanelView');
  const dossierView = document.getElementById('dossierPanelView');
  const whatIfView = document.getElementById('whatIfPanelView');

  const tabCert = document.getElementById('tabCertView');
  const tabDossier = document.getElementById('tabDossierView');
  const tabWhatIf = document.getElementById('tabWhatIfView');

  if (certView) certView.style.display = tab === 'cert' ? 'block' : 'none';
  if (dossierView) dossierView.style.display = tab === 'dossier' ? 'block' : 'none';
  if (whatIfView) whatIfView.style.display = tab === 'whatif' ? 'block' : 'none';

  if (tabCert) {
    tabCert.classList.toggle('active', tab === 'cert');
    tabCert.setAttribute('aria-selected', String(tab === 'cert'));
  }
  if (tabDossier) {
    tabDossier.classList.toggle('active', tab === 'dossier');
    tabDossier.setAttribute('aria-selected', String(tab === 'dossier'));
  }
  if (tabWhatIf) {
    tabWhatIf.classList.toggle('active', tab === 'whatif');
    tabWhatIf.setAttribute('aria-selected', String(tab === 'whatif'));
  }

  endModalAdvanceAt = Date.now() + END_MODAL_READ_DELAY_MS;
  if (endModalCooldownTimer !== null) {
    clearInterval(endModalCooldownTimer);
    endModalCooldownTimer = null;
  }
  updateEndModalActions();
  endModalCooldownTimer = setInterval(updateEndModalActions, 100);

  if (tab === 'dossier') renderAttackerDossier();
  if (tab === 'whatif') renderWhatIfSimulator();
}

const END_MODAL_READ_DELAY_MS = 5000;
let activeEndModalTab = 'cert';
let endModalAdvanceAt = 0;
let endModalCooldownTimer = null;

function updateEndModalActions() {
  const nextButton = document.getElementById('btnEndNext');
  const replayButton = document.getElementById('btnPlayAgain');
  const remaining = Math.max(0, endModalAdvanceAt - Date.now());
  const seconds = Math.ceil(remaining / 1000);
  const isFinalTab = activeEndModalTab === 'whatif';

  if (nextButton) {
    nextButton.style.display = isFinalTab ? 'none' : '';
    nextButton.disabled = remaining > 0;
    nextButton.textContent = remaining > 0 ? `Další za ${seconds} s` : 'Další';
  }
  if (replayButton) {
    replayButton.style.display = isFinalTab ? '' : 'none';
    replayButton.disabled = isFinalTab && remaining > 0;
    replayButton.textContent = isFinalTab && remaining > 0
      ? `Hrát znovu za ${seconds} s`
      : 'Hrát znovu';
  }

  if (remaining === 0 && endModalCooldownTimer !== null) {
    clearInterval(endModalCooldownTimer);
    endModalCooldownTimer = null;
  }
}

function advanceEndModalTab() {
  if (Date.now() < endModalAdvanceAt) return;
  const tabs = ['cert', 'dossier', 'whatif'];
  const currentIndex = tabs.indexOf(activeEndModalTab);
  if (currentIndex >= 0 && currentIndex < tabs.length - 1) {
    setEndModalTab(tabs[currentIndex + 1]);
  }
}

function finishGame(reasonText) {
  if (gameEnded) return;
  gameEnded = true;
  endReasonSummary = reasonText;

  clearInterval(cooldownInterval);
  clearTimeout(nextPhaseTimeout);
  typingBar.innerHTML = '';

  const blockBtn = document.getElementById('btnBlockPredator');
  blockBtn.style.display = '';
  blockBtn.disabled = true;
  if (currentRunRecord.blockedPredator) {
    blockBtn.innerHTML = `${uiIcon('checkCircle')}<span>Útočník zablokován</span>`;
  } else {
    blockBtn.textContent = 'Simulace dokončena';
  }

  renderFinishedControls();
  updateFriendComposer();

  currentRunRecord.finished = true;
  pushRunToServer();
  document.getElementById('certPlayerName').textContent = shortLabel || 'Hrac_CZ';

  document.getElementById('certScore').textContent = `Skóre bezpečí: ${safetyScore} %`;
  let rank = `${uiIcon('shield')}Kyber-Strážce (Umíš chránit své hranice)`;
  if (safetyScore < 50) rank = `${uiIcon('alertTriangle')}Zkus si to znovu (Za nátlak druhého člověka nemůžeš)`;
  else if (safetyScore < 80) rank = `${uiIcon('search')}Ostražitý hráč (Dobrý základ, dál si hlídej své hranice)`;

  document.getElementById('certSummaryText').innerHTML = `
    <strong>Výsledek:</strong> ${reasonText}<br>
    <strong>Hodnocení:</strong> ${rank}<br>
    <strong>Údaje sdílené v simulaci:</strong> ${leakedItems.length ? leakedItems.join(', ') : 'Žádné'}
  `;

  const inspected = typeof profileInspected !== 'undefined' && profileInspected;
  const sideGoodCount = (currentRunRecord.sideAnswers || []).filter(a => a.safe).length;
  const sideTotalCount = (currentRunRecord.sideAnswers || []).length;
  const radarScores = {
    phishing: currentRunRecord.clickedPhishing ? 15 : 100,
    privacy: Math.max(10, Math.min(100, 100 - leakedItems.length * 22 + (privacySaved ? 15 : 0))),
    manipulation: Math.min(100, 25 + (inspected ? 15 : 0) + (earnedBadges.has('Fotko-detektiv') ? 20 : 0)),
    help: sideTotalCount > 0 ? Math.round((sideGoodCount / sideTotalCount) * 100) : 50,
    speed: currentRunRecord.blockedPredator
      ? Math.max(55, 100 - Math.max(0, currentPhaseIdx - 3) * 5)
      : Math.max(25, Math.round(safetyScore * 0.85))
  };
  whatIfSelections = {};
  renderRadarChart('radarChart', radarScores);
  renderAttackerDossier();
  renderWhatIfSimulator();
  setEndModalTab('cert');

  const certBadges = document.getElementById('certBadges');
  certBadges.innerHTML = '';
  if (earnedBadges.size === 0) {
    certBadges.innerHTML = '<span style="font-size:12px; color:#949ba4;">Bez speciálních odznaků</span>';
  } else {
    earnedBadges.forEach(b => {
      const s = document.createElement('span');
      s.className = 'shield-badge';
      s.innerHTML = `${uiIcon('award')}<span>${b}</span>`;
      certBadges.appendChild(s);
    });
  }

  document.getElementById('endModal').classList.add('open');
}
