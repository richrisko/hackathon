    function drawMatrix16(targetCtx, matrix, dx = 0, dy = 0, scale = 1, palette = null, flipX = false) {
      const pal = palette || { "1": "#74d0ff", "2": "#f4f7ff", "3": "#e05252" };
      const rows = matrix.length || 16;
      const cols = (matrix[0] && matrix[0].length) || 16;
      const cellScaleX = (16 / cols) * scale;
      const cellScaleY = (16 / rows) * scale;
      for (let r = 0; r < rows; r++) {
        const row = matrix[r];
        for (let c = 0; c < cols; c++) {
          const ch = row[c];
          if (ch === "0") continue;
          targetCtx.fillStyle = pal[ch] || "#ffd166";
          const drawCol = flipX ? cols - 1 - c : c;
          targetCtx.fillRect(
            Math.round(dx + drawCol * cellScaleX),
            Math.round(dy + r * cellScaleY),
            Math.max(1, Math.ceil(cellScaleX)),
            Math.max(1, Math.ceil(cellScaleY))
          );
        }
      }
    }

    window.ICON_IMAGES = window.ICON_IMAGES || {};
    const iconImgCache = {};
    const sceneLayerCache = Object.create(null);

    function invalidateSceneLayers() {
      Object.keys(sceneLayerCache).forEach(key => delete sceneLayerCache[key]);
    }

    function getIconImage(type) {
      const src = window.ICON_IMAGES[type];
      if (!src) return null;
      let entry = iconImgCache[type];
      if (!entry || entry.src !== src) {
        const img = new Image();
        entry = { src, img, loaded: false };
        img.onload = () => {
          entry.loaded = true;
          invalidateSceneLayers();
          renderIcons();
        };
        img.src = src;
        iconImgCache[type] = entry;
      }
      return entry.loaded && entry.img.naturalWidth > 0 ? entry.img : null;
    }

    function drawIcon16(targetCtx, type, dx = 0, dy = 0, scale = 1, palette = null, flipX = false) {
      const img = getIconImage(type);
      if (img) {
        const size = 16 * scale;
        targetCtx.save();
        if (flipX) {
          targetCtx.translate(dx + size, dy);
          targetCtx.scale(-1, 1);
          targetCtx.drawImage(img, 0, 0, size, size);
        } else {
          targetCtx.drawImage(img, dx, dy, size, size);
        }
        targetCtx.restore();
        return;
      }
      drawMatrix16(targetCtx, ICONS[type] || ICONS.compass, dx, dy, scale, palette, flipX);
    }

    function renderIcons() {
      document.querySelectorAll("canvas[data-icon]").forEach(c => {
        const tctx = c.getContext("2d");
        tctx.imageSmoothingEnabled = false;
        tctx.clearRect(0, 0, 16, 16);
        const type = c.dataset.icon;
        drawIcon16(tctx, type, 0, 0, 1, ITEM_PALETTES[type]);
      });
    }


    function drawCrispText(text, vx, vy, {
      size = 20,
      color = "#ffffff",
      align = "left",
      bold = false,
      shadow = true,
      worldSpace = false
    } = {}) {
      const { vw, vh, scale } = getViewMetrics();
      const pixelScaleX = canvas.width / vw;
      const pixelScaleY = canvas.height / vh;
      const camera = worldSpace ? getGameCamera() : { x: 0, y: 0, zoom: 1 };
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = `${bold ? "700 " : "600 "}${size * pixelScaleX * camera.zoom / scale}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = align;
      ctx.textBaseline = "alphabetic";
      const px = Math.round((vx - camera.x) * camera.zoom * pixelScaleX);
      const py = Math.round((vy - camera.y) * camera.zoom * pixelScaleY);
      if (shadow) {
        ctx.fillStyle = "rgba(7, 10, 18, 0.9)";
        ctx.fillText(text, px + 2, py + 2);
      }
      ctx.fillStyle = color;
      ctx.fillText(text, px, py);
      ctx.restore();
    }

    function drawCachedLayer(key, width, height, drawLayer) {
      let layer = sceneLayerCache[key];
      if (!layer) {
        layer = document.createElement("canvas");
        layer.width = width;
        layer.height = height;
        const layerCtx = layer.getContext("2d");
        layerCtx.imageSmoothingEnabled = false;
        drawLayer(layerCtx);
        sceneLayerCache[key] = layer;
      }
      ctx.drawImage(layer, 0, 0);
    }

    function drawTiledPlatform16(x, y, w, h, blockType, blockPalette, targetCtx = ctx) {
      for (let by = y; by < y + h; by += 16) {
        for (let bx = x; bx < x + w; bx += 16) {
          drawIcon16(targetCtx, blockType, bx, by, 1, blockPalette);
        }
      }
    }

    function drawPixelTree(x, groundY, targetCtx = ctx) {
      targetCtx.fillStyle = "#5c3a21";
      targetCtx.fillRect(x + 6, groundY - 34, 6, 34);
      targetCtx.fillStyle = "#7a4e2d";
      targetCtx.fillRect(x + 7, groundY - 34, 2, 34);

      targetCtx.fillStyle = "#2d6a3e";
      targetCtx.fillRect(x - 4, groundY - 52, 26, 20);
      targetCtx.fillStyle = "#3f8f54";
      targetCtx.fillRect(x - 2, groundY - 58, 22, 16);
      targetCtx.fillStyle = "#58b368";
      targetCtx.fillRect(x + 2, groundY - 62, 14, 8);
    }

    function drawTorch(x, y, time) {
      ctx.fillStyle = "#6e472b";
      ctx.fillRect(x, y, 3, 10);
      const flicker = Math.sin(time * 0.015 + x) > 0 ? 1 : 0;
      ctx.fillStyle = "rgba(255, 160, 40, 0.16)";
      ctx.beginPath();
      ctx.arc(x + 1.5, y - 3, 12 + flicker * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff7b00";
      ctx.fillRect(x - 1, y - 4, 5, 4);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(x, y - 5 - flicker, 3, 4);
    }

    function drawLobbyDecor(time) {
      const sky = ctx.createLinearGradient(0, 0, 0, 224);
      sky.addColorStop(0, "#090f24");
      sky.addColorStop(0.55, "#192442");
      sky.addColorStop(1, "#2a3e6b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 480, 224);

      STARS.forEach(s => {
        const alpha = 0.4 + 0.6 * Math.sin(time * 0.003 + s.phase);
        ctx.fillStyle = `rgba(255, 250, 220, ${alpha.toFixed(2)})`;
        ctx.fillRect(s.x, s.y, 1, 1);
      });
      ctx.fillStyle = "#f7f3cf";
      ctx.fillRect(410, 32, 18, 18);
      ctx.fillStyle = "#dcd5a8";
      ctx.fillRect(414, 36, 4, 4);
      ctx.fillRect(421, 43, 3, 3);

      ctx.fillStyle = "#141d36";
      ctx.beginPath();
      ctx.moveTo(0, 224);
      ctx.lineTo(70, 145);
      ctx.lineTo(145, 224);
      ctx.lineTo(240, 130);
      ctx.lineTo(340, 224);
      ctx.lineTo(420, 152);
      ctx.lineTo(480, 224);
      ctx.fill();

      const cloudShift = (time * 0.012) % 540;
      [60, 250, 410].forEach((cx, idx) => {
        const x = ((cx + cloudShift) % 540) - 60;
        const y = 52 + idx * 18;
        ctx.fillStyle = "rgba(180, 200, 235, 0.16)";
        ctx.fillRect(x, y, 36, 8);
        ctx.fillRect(x + 8, y - 5, 20, 5);
      });

      drawCachedLayer("lobbyForeground", 480, 270, layerCtx => {
        drawPixelTree(26, 224, layerCtx);
        drawPixelTree(440, 224, layerCtx);
        drawTiledPlatform16(80, 192, 48, 16, "stoneBlock", ITEM_PALETTES.stoneBlock, layerCtx);
        drawTiledPlatform16(352, 192, 48, 16, "stoneBlock", ITEM_PALETTES.stoneBlock, layerCtx);

        for (let py = 128; py < 224; py += 16) {
          drawIcon16(layerCtx, "stoneBlock", 140, py, 1, ITEM_PALETTES.stoneBlock);
          drawIcon16(layerCtx, "stoneBlock", 324, py, 1, ITEM_PALETTES.stoneBlock);
        }

        layerCtx.fillStyle = "#364563";
        layerCtx.fillRect(192, 118, 96, 106);
        layerCtx.fillStyle = "#5c6f94";
        layerCtx.fillRect(196, 122, 88, 102);
        layerCtx.fillStyle = "#1f123d";
        layerCtx.fillRect(206, 134, 68, 90);
        layerCtx.fillStyle = "#6b4423";
        layerCtx.fillRect(190, 96, 100, 18);

        drawTiledPlatform16(0, 224, 480, 16, "grassBlock", ITEM_PALETTES.grassBlock, layerCtx);
        drawTiledPlatform16(0, 240, 480, 32, "dirtBlock", ITEM_PALETTES.dirtBlock, layerCtx);
      });

      drawTorch(147, 118, time);
      drawTorch(331, 118, time);

      for (let py = LOBBY_PORTAL.y + 2; py < LOBBY_PORTAL.y + LOBBY_PORTAL.h - 2; py += 6) {
        for (let px = LOBBY_PORTAL.x + 2; px < LOBBY_PORTAL.x + LOBBY_PORTAL.w - 2; px += 6) {
          const wave = Math.sin(time * 0.006 + px * 0.12 + py * 0.1);
          ctx.fillStyle = wave > 0.2 ? "#9d4edd" : (wave > -0.3 ? "#5a189a" : "#3c096c");
          ctx.fillRect(px, py, 5, 5);
        }
      }

      drawCrispText("BEDWARS", 240, 108, { size: 22, color: "#ffd166", align: "center", bold: true });

      if (state.mode === "searching") {
        drawCrispText(`HLEDÁM HRÁČE (${getModeLabel()})...`, 14, 38, { size: 22, color: "#ffd166", bold: true });
      } else if (state.mode === "chat") {
        drawCrispText(`CHAT S HRÁČEM: ${state.chatBot}`, 14, 38, { size: 22, color: "#ffd166", bold: true });
      } else {
        drawCrispText("LOBBY – Stiskni HRÁT a začni BedWars 1v1", 14, 36, { size: 19, color: "#ffd166" });
      }
    }

    function drawBedWarsScene(time) {
      const { vw, vh } = getViewMetrics();
      const sky = ctx.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, "#1f1633");
      sky.addColorStop(0.68, "#392954");
      sky.addColorStop(1, "#0c0a14");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, vw, vh);

      if (!isMobileDevice()) {
        const shift = (time * 0.014) % 720;
        [40, 260, 490].forEach((cx, i) => {
          const x = ((cx + shift) % 720) - 70;
          ctx.fillStyle = "rgba(220, 200, 255, 0.12)";
          ctx.fillRect(x, 54 + i * 28, 52, 10);
          ctx.fillRect(x + 12, 48 + i * 28, 28, 6);
        });
      }

      ctx.save();
      const camera = getGameCamera();
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);
      drawCachedLayer("bedwarsPlatforms", vw, 360, layerCtx => {
        BEDWARS_ISLANDS.forEach(isl => {
          const topType = isl.kind === "mid" ? "stoneBlock" : "grassBlock";
          const topPal = isl.kind === "mid" ? ITEM_PALETTES.stoneBlock : ITEM_PALETTES.grassBlock;
          const subType = isl.kind === "mid" ? "stoneBlock" : "dirtBlock";
          const subPal = isl.kind === "mid" ? ITEM_PALETTES.stoneBlock : ITEM_PALETTES.dirtBlock;
          drawTiledPlatform16(isl.x, isl.y, isl.w, 16, topType, topPal, layerCtx);
          drawTiledPlatform16(isl.x, isl.y + 16, isl.w, 16, subType, subPal, layerCtx);
          layerCtx.fillStyle = "#3a4052";
          layerCtx.fillRect(isl.x + 8, isl.y + 32, Math.max(8, isl.w - 16), 6);
        });
        drawIcon16(layerCtx, "chest", 312, 224, 1, ITEM_PALETTES.chest);
      });

      if (state.beds.blueAlive) {
        const pal = state.beds.blueFlash > 0
          ? { "1": "#ffffff", "2": "#ffffff", "3": "#ffffff", "4": "#ffd166" }
          : { "1": "#4ea8de", "2": "#ffffff", "3": "#90e0ef", "4": "#6e472b" };
        drawIcon16(ctx, "bed", BLUE_BED_POS.x, BLUE_BED_POS.y, 1, pal);
        drawCrispText(`MODRÁ ${state.beds.blueHp}/5`, BLUE_BED_POS.x + 8, BLUE_BED_POS.y - 3, { size: 17, color: "#74d0ff", align: "center", bold: true, worldSpace: true });
      } else {
        drawCrispText("ZNIČENO", BLUE_BED_POS.x + 8, BLUE_BED_POS.y + 11, { size: 17, color: "#9aa4b8", align: "center", bold: true, worldSpace: true });
      }

      if (state.beds.redAlive) {
        const pal = state.beds.redFlash > 0
          ? { "1": "#ffffff", "2": "#ffffff", "3": "#ffffff", "4": "#ffd166" }
          : { "1": "#d94e4e", "2": "#ffffff", "3": "#ff8787", "4": "#6e472b" };
        drawIcon16(ctx, "bed", RED_BED_POS.x, RED_BED_POS.y, 1, pal);
        drawCrispText(`ČERVENÁ ${state.beds.redHp}/5`, RED_BED_POS.x + 8, RED_BED_POS.y - 3, { size: 17, color: "#ff8fa3", align: "center", bold: true, worldSpace: true });
      } else {
        drawCrispText("ZNIČENO", RED_BED_POS.x + 8, RED_BED_POS.y + 11, { size: 17, color: "#9aa4b8", align: "center", bold: true, worldSpace: true });
      }
      ctx.restore();

      drawCrispText(`${getModeLabel()}  |  Zbývá: ${formatTime(state.matchSecondsLeft)}`, 16, 48, { size: 24, color: "#ff8fa3", bold: true });
    }

    function drawHpBar(x, y, hp, maxHp) {
      const barW = 24;
      const barH = 4;
      const bx = Math.round(x - 4);
      const by = Math.round(y);
      const ratio = Math.max(0, Math.min(1, hp / maxHp));

      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = "#3a1e24";
      ctx.fillRect(bx, by, barW, barH);
      ctx.fillStyle = ratio > 0.5 ? "#52d17c" : (ratio > 0.25 ? "#ffd166" : "#ff4d6d");
      ctx.fillRect(bx, by, Math.round(barW * ratio), barH);

      drawCrispText(`${hp}/${maxHp}`, x + 8, by - 2, { size: 16, color: "#ffffff", align: "center", bold: true, worldSpace: true });
    }

    function drawTerrariaChar(ent, role, heldItem, time) {
      const walking = ent.isMoving && ent.grounded;
      const jumping = !ent.grounded;
      const walkCycle = walking ? Math.sin(time * 0.024) : 0;
      const bobY = walking ? (Math.abs(walkCycle) > 0.5 ? -1 : 0) : 0;

      const x = Math.round(ent.x);
      const y = Math.round(ent.y + bobY);
      ctx.save();
      const hitFlash = ent.hurtTimer > 0;
      const flip = ent.facing < 0;
      const dir = flip ? -1 : 1;
      const isEnemy = role === "enemy";

      if (isEnemy) {
        const capeLift = jumping ? 3 : Math.abs(Math.round(walkCycle * 2));
        ctx.fillStyle = hitFlash ? "#ffffff" : "#5c1122";
        const capeX = flip ? x + 12 : x + 1;
        ctx.fillRect(capeX, y + 9, 3, 9 + capeLift);
      }

      let legBackOffset = 0;
      let legFrontOffset = 0;
      let legBackY = 0;
      let legFrontY = 0;
      if (jumping) {
        if (ent.vy < 0) {
          legBackOffset = -2 * dir;
          legFrontOffset = 2 * dir;
          legBackY = -1;
          legFrontY = -2;
        } else {
          legBackOffset = -1 * dir;
          legFrontOffset = 1 * dir;
        }
      } else if (walking) {
        legFrontOffset = Math.round(walkCycle * 2.4);
        legBackOffset = -legFrontOffset;
      }

      const pantBack = isEnemy ? "#141624" : "#182338";
      const pantFront = isEnemy ? "#24283d" : "#283959";
      const bootColor = isEnemy ? "#0e1017" : "#613c21";

      ctx.fillStyle = pantBack;
      ctx.fillRect(x + 4 + legBackOffset, y + 16 + legBackY, 3, 4);
      ctx.fillStyle = bootColor;
      ctx.fillRect(x + 4 + legBackOffset, y + 20 + legBackY, 4, 2);

      ctx.fillStyle = pantFront;
      ctx.fillRect(x + 9 + legFrontOffset, y + 16 + legFrontY, 3, 4);
      ctx.fillStyle = bootColor;
      ctx.fillRect(x + 9 + legFrontOffset, y + 20 + legFrontY, 4, 2);

      if (hitFlash) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 3, y + 8, 10, 8);
      } else if (isEnemy) {
        ctx.fillStyle = "#9b2226";
        ctx.fillRect(x + 3, y + 8, 10, 8);
        ctx.fillStyle = "#e63946";
        ctx.fillRect(x + 5, y + 9, 6, 4);
        ctx.fillStyle = "#1b1d2b";
        ctx.fillRect(x + 3, y + 14, 10, 2);
      } else {
        ctx.fillStyle = "#276fbf";
        ctx.fillRect(x + 3, y + 8, 10, 8);
        ctx.fillStyle = "#4ea8de";
        ctx.fillRect(x + 5, y + 9, 6, 4);
        ctx.fillStyle = "#1d3557";
        ctx.fillRect(x + 3, y + 14, 10, 2);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(x + 7, y + 14, 2, 2);
      }

      ctx.fillStyle = hitFlash ? "#ff99a8" : "#f2c6a0";
      ctx.fillRect(x + 4, y, 8, 8);
      ctx.fillStyle = hitFlash ? "#ff7a8a" : "#d9a47c";
      ctx.fillRect(x + 4, y + 7, 8, 1);

      if (isEnemy) {
        ctx.fillStyle = "#2b2d42";
        ctx.fillRect(x + 3, y - 1, 10, 3);
        ctx.fillRect(flip ? x + 10 : x + 3, y + 2, 3, 5);
        ctx.fillStyle = "#ef233c";
        ctx.fillRect(x + 4, y + 2, 8, 1);
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(flip ? x + 5 : x + 9, y + 4, 2, 2);
      } else {
        ctx.fillStyle = "#3a251c";
        ctx.fillRect(x + 3, y - 1, 10, 3);
        ctx.fillRect(flip ? x + 10 : x + 3, y + 2, 2, 3);
        ctx.fillStyle = "#72efdd";
        ctx.fillRect(x + 4, y + 2, 8, 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(flip ? x + 5 : x + 8, y + 4, 3, 2);
        ctx.fillStyle = "#1b2438";
        ctx.fillRect(flip ? x + 5 : x + 10, y + 4, 1, 2);
      }

      const shoulderX = x + (flip ? 7 : 9);
      const shoulderY = y + 10;

      let armAngle = 0;
      if (ent.swingTimer > 0) {
        if (heldItem === "sword") {
          const prog = 1 - ent.swingTimer / 14;
          const swingArc = -1.9 + prog * 2.85;
          armAngle = flip ? -swingArc : swingArc;

          ctx.save();
          ctx.strokeStyle = isEnemy ? "rgba(255, 110, 130, 0.85)" : "rgba(180, 245, 255, 0.92)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          const startA = flip ? Math.PI - 1.2 : -1.2;
          const endA = flip ? Math.PI + 0.85 : 0.85;
          ctx.arc(x + 8, y + 10, 15, startA, endA);
          ctx.stroke();
          ctx.restore();
        } else if (heldItem === "shears") {
          const prog = 1 - ent.swingTimer / 12;
          armAngle = dir * (0.25 + Math.sin(prog * Math.PI * 2) * 0.45);
        } else {
          const prog = 1 - ent.swingTimer / 10;
          armAngle = dir * Math.sin(prog * Math.PI) * 0.7;
        }
      } else if (jumping) {
        armAngle = dir * (ent.vy < 0 ? -0.9 : -0.35);
      } else if (walking) {
        armAngle = walkCycle * 0.35;
      } else {
        armAngle = dir * (Math.sin(time * 0.005 + (isEnemy ? 2 : 0)) * 0.08 - 0.15);
      }

      ctx.save();
      ctx.translate(shoulderX, shoulderY);
      ctx.rotate(armAngle);

      const sleeveColor = hitFlash ? "#ffffff" : (isEnemy ? "#b52b30" : "#3a86d6");
      ctx.fillStyle = sleeveColor;
      ctx.fillRect(flip ? -4 : -1, -1, 4, 3);
      ctx.fillStyle = hitFlash ? "#ff99a8" : "#f2c6a0";
      ctx.fillRect(flip ? -6 : 3, -1, 2, 3);

      if (heldItem && ICONS[heldItem]) {
        const itemScale = 0.72;
        const itemX = flip ? -15 : 3;
        const itemY = heldItem === "sword" ? -11 : -7;
        drawIcon16(ctx, heldItem, itemX, itemY, itemScale, ITEM_PALETTES[heldItem], flip);
      }
      ctx.restore();
      ctx.restore();
    }

    function drawTargetPreview() {
      if (state.mode !== "match" || state.player.respawning) return;
      const { vw, vh } = getViewMetrics();
      const activeAction = getCurrentSlots()[state.selectedSlot]?.action;
      const camera = getGameCamera();
      const viewRight = camera.x + vw / camera.zoom;
      const viewBottom = camera.y + vh / camera.zoom;

      if (activeAction === "wool") {
        const { gx, gy, valid } = getTargetWoolCell();
        if (gx < camera.x || gx > viewRight - 16 || gy < Math.max(32, camera.y) || gy > viewBottom - 16) return;

        ctx.save();
        ctx.fillStyle = valid ? "rgba(82, 209, 124, 0.28)" : "rgba(255, 77, 109, 0.28)";
        ctx.fillRect(gx, gy, 16, 16);
        ctx.strokeStyle = valid ? "#63e694" : "#ff4d6d";
        ctx.lineWidth = 1;
        ctx.strokeRect(gx + 0.5, gy + 0.5, 15, 15);

        if (!valid) {
          ctx.beginPath();
          ctx.moveTo(gx + 4, gy + 4);
          ctx.lineTo(gx + 12, gy + 12);
          ctx.moveTo(gx + 12, gy + 4);
          ctx.lineTo(gx + 4, gy + 12);
          ctx.stroke();
        }
        ctx.restore();
      } else if (activeAction === "shears") {
        const target = getTargetShearsTarget();
        if (!target) return;
        const { x, y, valid, kind } = target;
        if (x < camera.x || x > viewRight - 16 || y < Math.max(32, camera.y) || y > viewBottom - 16) return;

        ctx.save();
        if (kind === "invalid" || !valid) {
          ctx.fillStyle = "rgba(255, 77, 109, 0.2)";
          ctx.fillRect(x, y, 16, 16);
          ctx.strokeStyle = "#ff4d6d";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, 15, 15);
          ctx.beginPath();
          ctx.moveTo(x + 4, y + 4);
          ctx.lineTo(x + 12, y + 12);
          ctx.moveTo(x + 12, y + 4);
          ctx.lineTo(x + 4, y + 12);
          ctx.stroke();
        } else {
          ctx.fillStyle = "rgba(255, 209, 102, 0.32)";
          ctx.fillRect(x, y, 16, 16);
          ctx.strokeStyle = "#ffd166";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 0.5, y + 0.5, 15, 15);
        }
        ctx.restore();
      }
    }

    function drawParticles() {
      state.particles.forEach(pt => {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      });
      ctx.globalAlpha = 1;
    }

    function render() {
      const time = state.animTime;
      const { vw, vh } = getViewMetrics();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.scale(canvas.width / vw, canvas.height / vh);
      ctx.imageSmoothingEnabled = false;

      if (state.mode === "lobby" || state.mode === "searching" || state.mode === "chat") {
        drawLobbyDecor(time);
      } else {
        drawBedWarsScene(time);
      }

      ctx.save();
      const camera = getGameCamera();
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      if (state.mode === "match" || state.mode === "countdown" || state.mode === "round_over") {
        state.woolBlocks.forEach(b => {
          drawIcon16(ctx, "wool", b.x, b.y, 1, ITEM_PALETTES.wool);
        });
      }

      drawTargetPreview();

      const playerHeld = state.mode === "lobby"
        ? "compass"
        : (state.mode === "match" || state.mode === "countdown"
          ? (getCurrentSlots()[state.selectedSlot]?.id || "sword")
          : null);

      if (!state.player.respawning && !state.player.eliminated) {
        drawTerrariaChar(state.player, "player", playerHeld, time);
        if (state.mode === "match") {
          drawHpBar(state.player.x, state.player.y - 9, state.player.hp, state.player.maxHp);
        }
      }

      if (state.mode === "match" || state.mode === "countdown" || state.mode === "round_over") {
        state.enemies.forEach(enemy => {
          if (enemy.respawning || enemy.eliminated) return;
          drawTerrariaChar(enemy, "enemy", "sword", time);
          if (state.mode === "match") {
            drawHpBar(enemy.x, enemy.y - 9, enemy.hp, enemy.maxHp);
              drawCrispText(enemy.name, enemy.x + 8, enemy.y - 19, { size: 19, color: "#ffffff", align: "center", bold: true, worldSpace: true });
          } else {
              drawCrispText(enemy.name, enemy.x + 8, enemy.y - 6, { size: 19, color: "#ffffff", align: "center", bold: true, worldSpace: true });
          }
        });
      }

      drawParticles();
      ctx.restore();

      if (state.mode === "match") {
        const respawningBots = state.enemies.filter(b => b.respawning);
        respawningBots.forEach((b, idx) => {
          const sec = Math.max(1, Math.ceil(b.respawnMs / 1000));
          drawCrispText(`${b.name} respawn za ${sec}...`, vw / 2, 62 + idx * 14, { size: 22, color: "#ffd166", align: "center", bold: true });
        });
      }

      if (state.mode === "match" && state.player.respawning) {
        const pSec = Math.max(1, Math.ceil(state.player.respawnMs / 1000));
        ctx.fillStyle = "rgba(10, 14, 24, 0.62)";
        ctx.fillRect(0, 0, vw, vh);
        drawCrispText("BYL JSI VYŘAZEN", vw / 2, vh * 0.42, { size: 34, color: "#ff4d6d", align: "center", bold: true });
        drawCrispText(`RESPAWN ZA ${pSec} ${pSec === 1 ? "SEKUNDU" : "SEKUNDY"}...`, vw / 2, vh * 0.54, { size: 52, color: "#ffd166", align: "center", bold: true });
      }

      if (state.mode === "countdown") {
        ctx.fillStyle = "rgba(10, 14, 24, 0.55)";
        ctx.fillRect(0, 0, vw, vh);
        drawCrispText(String(state.countdownValue), vw / 2, vh * 0.51, { size: 120, color: "#ffd166", align: "center", bold: true });
        drawCrispText(`Soupeř: ${state.currentBot}`, vw / 2, vh * 0.61, { size: 28, color: "#ffffff", align: "center", bold: true });
      }

      if (state.mode === "round_over") {
        ctx.fillStyle = "rgba(8, 12, 22, 0.68)";
        ctx.fillRect(0, 0, vw, vh);
        drawCrispText(state.roundResult.title, vw / 2, vh * 0.46, { size: 64, color: state.roundResult.color, align: "center", bold: true });
        drawCrispText(state.roundResult.subtitle, vw / 2, vh * 0.57, { size: 28, color: "#e6edf7", align: "center", bold: true });
      }

      ctx.restore();
    }

    function resizeGameCanvas() {
      const { vw, vh } = getViewMetrics();
      const aspect = vw / vh;
      const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
      const viewportHeight = window.innerHeight;
      const displayWidth = Math.min(viewportWidth, viewportHeight * aspect);
      const displayHeight = displayWidth / aspect;
      const deviceScale = Math.max(1, window.devicePixelRatio || 1);
      const maxScale = Math.min(1920 / displayWidth, 1080 / displayHeight);
      const pixelScale = Math.min(deviceScale, maxScale);
      const width = Math.max(1, Math.round(displayWidth * pixelScale));
      const height = Math.max(1, Math.round(displayHeight * pixelScale));

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    }

    const SIMULATION_STEP_MS = 1000 / 60;
    let accumulatedSimulationTime = 0;
    let lastFrameTime = performance.now();
    let lastCanvasMode = state.mode;
    function loop(now) {
      const rawDt = now - lastFrameTime;
      lastFrameTime = now;
      accumulatedSimulationTime += Math.min(50, Math.max(0, rawDt));

      while (accumulatedSimulationTime >= SIMULATION_STEP_MS) {
        update(SIMULATION_STEP_MS);
        accumulatedSimulationTime -= SIMULATION_STEP_MS;
      }
      if (state.mode !== lastCanvasMode) {
        resizeGameCanvas();
        lastCanvasMode = state.mode;
      }
      render();
      requestAnimationFrame(loop);
    }

    renderIcons();
    renderHotbar();
    updateHud();
    resizeGameCanvas();
    window.addEventListener("resize", resizeGameCanvas);
    if (state.externalInviteStarted) {
      beginPredatorChat(state.chatBot || BOT_NAMES[0]);
    } else {
      addLog("Vítej v lobby! Stiskni zelené HRÁT pro rychlý návod a BedWars 1v1.", "msg-sys");
    }
    requestAnimationFrame(loop);
