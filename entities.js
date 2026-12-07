    const BOT_FIGHTING_STYLES = [
      {
        id: "raider",
        label: "Nájezdník",
        moveMultiplier: 1.14,
        hitChance: 0.74,
        attackCooldown: 26,
        bedAttackCooldown: 34,
      },
      {
        id: "duelist",
        label: "Duelista",
        moveMultiplier: 1,
        hitChance: 0.84,
        attackCooldown: 30,
        bedAttackCooldown: 36,
      },
      {
        id: "tactician",
        label: "Taktik",
        moveMultiplier: 1,
        hitChance: 0.92,
        attackCooldown: 40,
        bedAttackCooldown: 38,
      },
      {
        id: "attacker",
        label: "Útočník",
        moveMultiplier: 1.3,
        hitChance: 0.96,
        attackCooldown: 12,
        bedAttackCooldown: 24,
      }
    ];

    // Postupná náročnost: každé kolo je silnější, už od prvního souboje.
    const MATCH_DIFFICULTY = [
      { styleId: "duelist", hitBonus: 0.04, cooldownBonus: -4, bedCooldownBonus: -4, moveBonus: 0.06 },
      { styleId: "tactician", hitBonus: 0.02, cooldownBonus: -2, bedCooldownBonus: -2, moveBonus: 0 },
      { styleId: "attacker", hitBonus: 0.02, cooldownBonus: -2, bedCooldownBonus: -4, moveBonus: 0.04 },
      { styleId: "attacker", hitBonus: 0.04, cooldownBonus: -2, bedCooldownBonus: -4, moveBonus: 0.08 }
    ];

    function assignBotFightingStyles(bots, matchNumber = 1) {
      const step = MATCH_DIFFICULTY[Math.min(Math.max(1, matchNumber) - 1, MATCH_DIFFICULTY.length - 1)];
      const base = BOT_FIGHTING_STYLES.find(style => style.id === step.styleId) || BOT_FIGHTING_STYLES[1];

      for (const bot of bots) {
        bot.combatStyle = {
          id: base.id,
          label: base.label,
          moveMultiplier: Math.min(1.4, base.moveMultiplier + step.moveBonus),
          hitChance: Math.min(0.98, base.hitChance + step.hitBonus),
          attackCooldown: Math.max(10, base.attackCooldown + step.cooldownBonus),
          bedAttackCooldown: Math.max(20, base.bedAttackCooldown + step.bedCooldownBonus)
        };
      }
    }

    function hasGroundAt(worldX, worldY, tolerance = 8) {
      const platforms = getActivePlatforms();
      return platforms.some(p => worldX >= p.x && worldX <= p.x + p.w && Math.abs(worldY - p.y) <= tolerance);
    }

    function findSafeJumpAhead(ent, dir) {
      const cx = ent.x + 8;
      const feetY = ent.y + 22;
      for (const dist of [16, 22, 28, 34, 40]) {
        for (const dy of [0, 16, 32, -16, -32]) {
          if (hasGroundAt(cx + dir * dist, feetY + dy, 8) && hasGroundAt(cx + dir * (dist + 4), feetY + dy, 8)) {
            return true;
          }
        }
      }
      return false;
    }

    function updateEntityPhysics(ent, moveDx) {
      const { vw } = getViewMetrics();
      const platforms = getActivePlatforms();
      const solidPlatforms = getSolidPlatforms();
      const prevTop = ent.y + 2;
      const prevBottom = ent.y + 22;
      const beforeX = ent.x;

      const totalDx = moveDx + ent.vx;
      ent.isMoving = Math.abs(moveDx) > 0.05;
      ent.x = Math.max(4, Math.min(vw - 20, ent.x + totalDx));
      ent.vx *= 0.78;
      if (Math.abs(ent.vx) < 0.05) ent.vx = 0;

      let blockedSide = false;
      for (const p of solidPlatforms) {
        const overlapX = ent.x + 13 > p.x && ent.x + 3 < p.x + p.w;
        const overlapY = ent.y + 22 > p.y + 0.01 && ent.y + 2 < p.y + p.h - 0.01;
        if (!overlapX || !overlapY) continue;

        blockedSide = true;
        if (beforeX + 13 <= p.x + 0.5) {
          ent.x = p.x - 13;
        } else if (beforeX + 3 >= p.x + p.w - 0.5) {
          ent.x = p.x + p.w - 3;
        } else if (totalDx > 0) {
          ent.x = p.x - 13;
        } else if (totalDx < 0) {
          ent.x = p.x + p.w - 3;
        } else {
          const penLeft = (ent.x + 13) - p.x;
          const penRight = (p.x + p.w) - (ent.x + 3);
          ent.x = penLeft < penRight ? p.x - 13 : p.x + p.w - 3;
        }
      }

      ent.x = Math.max(0, Math.min(vw - 16, ent.x));

      ent.vy = Math.min(12, ent.vy + 0.25);
      ent.y += ent.vy;
      ent.grounded = false;

      if (ent.vy >= 0) {
        let bestLanding = null;
        for (const p of platforms) {
          const overlapX = ent.x + 13 > p.x && ent.x + 3 < p.x + p.w;
          if (!overlapX) continue;
          const crossedTop = prevBottom <= p.y + 4 && ent.y + 22 >= p.y;
          const insideSolidTop = p.kind !== "stone-ledge" && ent.y + 22 > p.y && ent.y + 2 < p.y + p.h && prevBottom <= p.y + p.h * 0.6;
          if (crossedTop || insideSolidTop) {
            if (!bestLanding || p.y < bestLanding.y) {
              bestLanding = p;
            }
          }
        }
        if (bestLanding) {
          ent.y = bestLanding.y - 22;
          ent.vy = 0;
          ent.grounded = true;
        }
      } else {
        let bestCeiling = null;
        for (const p of solidPlatforms) {
          const overlapX = ent.x + 13 > p.x && ent.x + 3 < p.x + p.w;
          if (!overlapX) continue;
          if (prevTop >= p.y + p.h - 4 && ent.y + 2 <= p.y + p.h) {
            if (!bestCeiling || (p.y + p.h) > (bestCeiling.y + bestCeiling.h)) {
              bestCeiling = p;
            }
          }
        }
        if (bestCeiling) {
          ent.y = bestCeiling.y + bestCeiling.h - 2;
          ent.vy = 0;
        }
      }

      if (ent.attackCooldown > 0) ent.attackCooldown--;
      if (ent.swingTimer > 0) ent.swingTimer--;
      if (ent.hurtTimer > 0) ent.hurtTimer--;
      if (ent.bridgeCooldown > 0) ent.bridgeCooldown--;

      return blockedSide || (Math.abs(moveDx) > 0.2 && Math.abs(ent.x - beforeX) < 0.05);
    }

    function tryBotPlaceBridge(b, dir) {
      if (b.bridgeCooldown > 0 || !b.grounded) return false;
      const { vw, vh } = getViewMetrics();
      const baseCol = Math.floor((b.x + 8) / 16) * 16;
      const feetGy = Math.floor((b.y + 22 + 2) / 16) * 16;
      const candidates = [
        { gx: baseCol + dir * 16, gy: feetGy },
        { gx: baseCol, gy: feetGy },
        { gx: baseCol + dir * 32, gy: feetGy },
        { gx: baseCol + dir * 16, gy: feetGy - 16 }
      ];

      for (const c of candidates) {
        if (c.gx < 0 || c.gx > vw - 16 || c.gy < 32 || c.gy > vh - 16) continue;
        if (b.team === "red" && isNearBed(c.gx, c.gy, 3)) continue;
        if (!isCellOccupied(c.gx, c.gy) && hasAdjacentSupport(c.gx, c.gy) && !anyEntityOverlapsCell(c.gx, c.gy)) {
          state.woolBlocks.push({ x: c.gx, y: c.gy });
          b.bridgeCooldown = 14;
          b.swingTimer = 8;
          spawnParticles(c.gx + 8, c.gy + 8, "#ffffff", 4);
          return true;
        }
      }
      return false;
    }

    function updateBotAI(b, dt) {
      if (b.eliminated) return;
      const { vh } = getViewMetrics();
      const style = b.combatStyle || BOT_FIGHTING_STYLES[1];

      if (b.respawning) {
        b.respawnMs -= dt;
        if (b.respawnMs <= 0) {
          b.respawning = false;
          b.respawnMs = 0;
          b.jumpingGap = false;
          b.gapAction = null;
          b.gapBridgeCount = 0;
          b.hp = b.maxHp;
          b.x = b.spawnX;
          b.y = b.spawnY;
          b.vx = 0;
          b.vy = 0;
          b.grounded = true;
          addLog(`${b.name} vstal u své postele!`, "msg-sys");
        }
        return;
      }

      if (b.grounded) b.jumpingGap = false;

      const opposingEntities = b.team === "red"
        ? [state.player].filter(e => !e.respawning && !e.eliminated)
        : state.enemies.filter(e => !e.respawning && !e.eliminated);

      let nearestOpp = null;
      let nearestDist = Infinity;
      for (const opp of opposingEntities) {
        const d = Math.hypot((opp.x + 8) - (b.x + 8), (opp.y + 11) - (b.y + 11));
        if (d < nearestDist) {
          nearestDist = d;
          nearestOpp = opp;
        }
      }

      const ownBedPosition = b.team === "red" ? RED_BED_POS : BLUE_BED_POS;
      const ownBedAlive = b.team === "red" ? state.beds.redAlive : state.beds.blueAlive;
      const enemyBedAlive = b.team === "red" ? state.beds.blueAlive : state.beds.redAlive;
      const enemyBedPosition = b.team === "red" ? BLUE_BED_POS : RED_BED_POS;

      // Chová se chytře: hlídá vlastní postel, útočí na soupeře v dosahu a teprve pak na jeho postel.
      const nearOwnBed = Boolean(nearestOpp) &&
        Math.hypot((nearestOpp.x + 8) - (ownBedPosition.x + 8), (nearestOpp.y + 11) - (ownBedPosition.y + 8)) < 56;
      const lowHp = b.hp <= 8 && ownBedAlive;

      let targetX = nearestOpp ? nearestOpp.x : (b.team === "red" ? BLUE_BED_POS.x : RED_BED_POS.x);
      let targetY = nearestOpp ? nearestOpp.y : b.y;

      if (nearestOpp) {
        // Sleduje i pohyb soupeře, ne jen jeho aktuální místo.
        targetX += (nearestOpp.vx || 0) * 5;
      }

      if (enemyBedAlive && !nearOwnBed && !lowHp) {
        targetX = enemyBedPosition.x;
        targetY = enemyBedPosition.y - 22;
      }

      const diffToTarget = targetX - b.x;
      let dir = Math.sign(diffToTarget || (b.team === "red" ? -1 : 1));
      let moveDx = 0;

      // Při malých životech si drží odstup a láká soupeře na chybu.
      const retreating = lowHp && Boolean(nearestOpp) && nearestDist < 70 && b.grounded && Math.random() < 0.4;
      if (retreating) {
        dir = -dir;
      }

      if (retreating) {
        b.facing = dir;
        const groundBehind = hasGroundAt(b.x + 8 + dir * 10, b.y + 22, 10);
        moveDx = groundBehind ? dir * 1.25 : 0;
      } else if (Math.abs(diffToTarget) > 16) {
        b.facing = dir;
        const feetY = b.y + 22;
        const aheadX = b.x + 8 + dir * 10;
        const groundAhead = hasGroundAt(aheadX, feetY, 8);
        const stepUpAhead =
          !hasGroundAt(b.x + 8 + dir * 18, feetY, 8) &&
          (hasGroundAt(b.x + 8 + dir * 18, feetY - 16, 8) || hasGroundAt(b.x + 8 + dir * 20, feetY - 32, 8));
        const canSafeJump = findSafeJumpAhead(b, dir);

        if (groundAhead) {
          b.gapAction = null;
          b.gapBridgeCount = 0;
          moveDx = dir * 1.4;
          if (b.grounded && stepUpAhead) {
            b.vy = -4.65;
            b.grounded = false;
            b.jumpingGap = true;
          }
        } else if (b.grounded) {
          const cx = b.x + 8;
          const bridgeAlreadyBuilt = state.woolBlocks.some(w =>
            Math.abs((w.x + 8) - (cx + dir * 24)) <= 16 && Math.abs(w.y - feetY) <= 32
          );
          const lowerGroundAhead = [16, 32, 48, 64].some(drop => {
            const stepX = b.x + 8 + dir * 14;
            return hasGroundAt(stepX - 4, feetY + drop, 8) &&
              hasGroundAt(stepX + 4, feetY + drop, 8);
          });

          if (bridgeAlreadyBuilt && canSafeJump) {
            b.gapAction = "jump";
          } else if (!b.gapAction) {
            b.gapBridgeCount = 0;
            b.gapBridgeTarget = 1 + Math.floor(Math.random() * 2);
            b.gapAction = (canSafeJump && Math.random() < 0.3) ? "jump" : "bridge_then_jump";
          }

          if (b.gapAction === "jump" && canSafeJump) {
            b.vy = -4.65;
            b.grounded = false;
            b.jumpingGap = true;
            b.gapAction = null;
            b.gapBridgeCount = 0;
            moveDx = dir * 1.48;
          } else {
            const placed = tryBotPlaceBridge(b, dir);
            if (placed) {
              b.gapBridgeCount += 1;
              if (b.gapBridgeCount >= b.gapBridgeTarget) {
                b.gapAction = "jump";
              }
            } else if (canSafeJump && b.bridgeCooldown === 0) {
              b.vy = -4.65;
              b.grounded = false;
              b.jumpingGap = true;
              b.gapAction = null;
              b.gapBridgeCount = 0;
              moveDx = dir * 1.48;
            } else if (lowerGroundAhead) {
              b.gapAction = null;
              b.gapBridgeCount = 0;
              moveDx = dir * 1.2;
            }
            if (b.grounded && !lowerGroundAhead) moveDx = 0;
          }
        } else if (b.jumpingGap && b.hurtTimer === 0) {
          // Zpomalit až při klesání přímo nad cílovou plošinou, aby bot nespadl do mezery uprostřed
          const landingDirectlyBelow =
            b.vy > 0 &&
            (hasGroundAt(b.x + 4, feetY + 8, 22) || hasGroundAt(b.x + 4, feetY + 24, 22)) &&
            (hasGroundAt(b.x + 12, feetY + 8, 22) || hasGroundAt(b.x + 12, feetY + 24, 22));
          moveDx = dir * (landingDirectlyBelow ? 0.85 : 1.45);
        } else if (b.hurtTimer === 0) {
          moveDx = dir * 0.9;
        }
      } else {
        b.facing = diffToTarget >= 0 ? 1 : -1;
      }

      moveDx *= style.moveMultiplier;
      const hitObstacle = updateEntityPhysics(b, moveDx);
      if (hitObstacle && b.grounded && (hasGroundAt(b.x + 8 + dir * 16, b.y + 6, 8) || hasGroundAt(b.x + 8 + dir * 16, b.y - 10, 8))) {
        b.vy = -4.65;
        b.grounded = false;
        b.jumpingGap = true;
      }

      const enemyBedInRange = enemyBedAlive &&
        Math.hypot((b.x + 8) - (enemyBedPosition.x + 8), (b.y + 11) - (enemyBedPosition.y + 8)) < 34;
      // Bot cílí to, co je blíž: pokud je soupeř přímo před ním, útočí na něj, jinak na postel.
      const playerInRange = Boolean(nearestOpp) &&
        Math.abs((nearestOpp.x + 8) - (b.x + 8)) < 30 &&
        Math.abs((nearestOpp.y + 11) - (b.y + 11)) < 26;
      const playerCloserThanBed = playerInRange &&
        (!enemyBedInRange ||
          nearestDist < Math.hypot((b.x + 8) - (enemyBedPosition.x + 8), (b.y + 11) - (enemyBedPosition.y + 8)));
      if (playerCloserThanBed && b.attackCooldown === 0) {
        b.attackCooldown = style.attackCooldown;
        b.swingTimer = 14;
        // Chytrý útočník trestá skoky: ve vzduchu se hůře vyhnebš.
        const hitBonus = (nearestOpp === state.player && !state.player.grounded) ? 0.08 : 0;
        if (Math.random() < Math.min(0.99, style.hitChance + hitBonus)) {
          const pushDir = (nearestOpp.x + 8) >= (b.x + 8) ? 1 : -1;
          const damage = style.id === "attacker" ? 3 : 2;
          nearestOpp.hp = Math.max(0, nearestOpp.hp - damage);
          nearestOpp.hurtTimer = 10;
          nearestOpp.vx = pushDir * 2;
          nearestOpp.vy = -1.5;
          nearestOpp.grounded = false;
          spawnParticles(nearestOpp.x + 8, nearestOpp.y + 10, b.team === "red" ? "#ff4d6d" : "#74d0ff", 6);
          if (nearestOpp === state.player) {
            flashDamage();
            checkPlayerElimination();
          } else {
            checkBotElimination(nearestOpp);
          }
        }
      } else if (enemyBedInRange && b.attackCooldown === 0) {
        b.attackCooldown = style.bedAttackCooldown;
        b.swingTimer = 14;
        if (b.team === "red") {
          spawnParticles(BLUE_BED_POS.x + 8, BLUE_BED_POS.y + 8, "#74d0ff", 6);
          damageBlueBed(1, b.name);
        } else {
          spawnParticles(RED_BED_POS.x + 8, RED_BED_POS.y + 8, "#ff8787", 6);
          damageRedBed(1);
        }
      }

      if (b.y > vh + 10) {
        b.hp = 0;
        addLog(`${b.name} spadl z mostu!`, "msg-sys");
        checkBotElimination(b);
      }
    }

    function update(dt) {
      if (requiresLandscape() || modal.classList.contains("open") ||
        document.getElementById("game-settings-modal").classList.contains("open")) return;
      if (state.hitStopUntil > performance.now()) return;
      state.hitStopUntil = 0;
      state.animTime += dt;
      if (state.beds.redFlash > 0) state.beds.redFlash--;
      if (state.beds.blueFlash > 0) state.beds.blueFlash--;

      if (state.mode === "searching") {
        state.searchMs -= dt;
        if (state.searchMs <= 0) {
          beginCountdown();
        }
      } else if (state.mode === "countdown") {
        state.countdownMs -= dt;
        if (state.countdownMs <= 0) {
          state.countdownValue -= 1;
          if (state.countdownValue > 0) {
            state.countdownMs += 1000;
            updateHud();
            addLog(`Začínáme za ${state.countdownValue}...`, "msg-sys");
          } else {
            startLiveMatch();
          }
        }
        return;
      } else if (state.mode === "round_over") {
        state.roundOverMs -= dt;
        if (state.roundOverMs <= 0) {
          finishRoundOverTransition();
        }
        return;
      } else if (state.mode === "match") {
        state.matchElapsedMs += dt;
        if (state.matchElapsedMs >= 1000) {
          state.matchElapsedMs -= 1000;
          state.matchSecondsLeft -= 1;
          updateHud();
          if (state.matchSecondsLeft <= 0) {
            let outcome = "timeout";
            let title = "REMÍZA – DOBA KONČI";
            if (state.beds.blueAlive && !state.beds.redAlive) {
              outcome = "win";
              title = "VYHRÁL JSI (1v1)!";
            } else if (!state.beds.blueAlive && state.beds.redAlive) {
              outcome = "lose";
              title = `VYHRÁL ${state.currentBot}!`;
            }
            endMatch(outcome, title, "Vypršely 2 minuty.");
            return;
          }
        }
      }

      if (state.mode === "chat") return;

      const { vh } = getViewMetrics();

      if (state.player.respawning) {
        state.player.respawnMs -= dt;
        if (state.player.respawnMs <= 0) {
          state.player.respawning = false;
          state.player.respawnMs = 0;
          state.player.hp = state.player.maxHp;
          state.player.x = 64;
          state.player.y = 266;
          state.player.vx = 0;
          state.player.vy = 0;
          state.player.grounded = true;
          addLog("Vstál jsi u své postele!", "msg-sys");
        }
      } else {
        let moveDx = 0;
        const speed = 2.15;
        if (state.keys["a"] || state.keys["arrowleft"]) {
          moveDx -= speed;
          state.player.facing = -1;
        }
        if (state.keys["d"] || state.keys["arrowright"]) {
          moveDx += speed;
          state.player.facing = 1;
        }

        updateEntityPhysics(state.player, moveDx);

        if (state.player.y > vh + 10) {
          if (state.mode === "match") {
            state.player.hp = 0;
            addLog("Spadl jsi z mostu!", "msg-sys");
            checkPlayerElimination();
          } else {
            resetPlayerToLobbyPos();
          }
        }
      }

      if (state.mode === "match") {
        state.enemies.forEach(e => updateBotAI(e, dt));
      }

      if (state.hitStopUntil > performance.now()) return;

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.08;
        pt.life--;
        if (pt.life <= 0) state.particles.splice(i, 1);
      }
    }

