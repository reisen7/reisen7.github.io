// Miku 桌宠走路动画 - 5套完整像素雪碧图 + 多状态互动 + 7大隐藏彩蛋版
// 动作素材:
//   walk       (82x72, 8帧)  : 散步 / 冲刺小跑 / 哼歌 / 39分身
//   stand      (68x68, 10帧) : 发呆左顾右盼 / 悬停正面看你 / 驻足转身
//   dont-touch (60x60, 2帧)  : 鼠标拎起挣扎 >O< / 失重漂浮 / 高空坠落惊慌
//   sleep      (81x34, 2帧)  : 深度哄睡趴着呼呼 / 摔趴地哭晕 / 光敏抗议趴地
//   attack     (90x67, 8帧)  : 右键主动飞扑 / 暴走反击飞扑
//
// 难触发隐藏彩蛋 (7个):
//   1. 偶像演唱会 (fever)    : Konami秘籍 ↑↑↓↓←→←→BA 或盲打 miku
//   2. 空中接力 (air_catch)  : 抛高后在自由下落途中精准点中接住她 (得皇冠)
//   3. 宇宙失重 (zero_g)     : 猛向上甩飞撞破顶部天花板，触发4秒低重力太空漂浮
//   4. 疯狂开关灯 (flicker)  : 4秒内连续切换4次明暗主题，触发光敏趴地抗议
//   5. 深度哄睡 (sleep)      : 鼠标连续悬停抚摸满10秒，趴平地板彻底睡着冒 Zzz
//   6. 39分身术 (clones)     : 键入 3939 或在演唱会模式期间双击她
//   7. 暴走飞扑 (berserk)    : 连戳5次惹毛她 / 3秒内连续右键挑衅3次，蓄力飞扑反击！

(function () {
    var SPRITE_URLS = [
        'https://img.reisen7.icu/miku/walk.png',
        'https://img.reisen7.icu/miku/stand.png',
        'https://img.reisen7.icu/miku/attack.png',
        'https://img.reisen7.icu/miku/dont-touch.png',
        'https://img.reisen7.icu/miku/sleep.png'
    ];

    var EDGE_PAD = 12;
    var BASE_W = 82;
    var GRAVITY = 1550;
    var PHRASE_INTERVAL = 6500;
    var TURN_PAUSE = 420;

    var STATES = {
        walk: { speed: 72,  walkDur: '0.78s', weight: 42 },
        run:  { speed: 158, walkDur: '0.38s', weight: 20 },
        sing: { speed: 68,  walkDur: '0.72s', weight: 22 },
        idle: { speed: 0,   walkDur: '0.78s', weight: 16 }
    };

    var PHRASES_NORMAL = [
        '慢慢来', '会好的', '今天也要加油鸭', '记得多喝水~',
        '代码会自己好的', '一起散步吗~', '摸鱼使我快乐', 'bug 退散！'
    ];
    var PHRASES_RUN   = ['跑起来啦~', '冲鸭！！', '哒哒哒~', '赶时间赶时间！'];
    var PHRASES_SING  = ['♪ 甩葱歌~ ♪', '♫ lalala~ ♫', '♪ Miku Miku~ ♪', '♬ 今天天气真好 ♬'];
    var PHRASES_IDLE  = ['歇会儿...', '发呆中...', '你在看什么文章呀', '左右看看 👀'];
    var PHRASES_CLICK = ['欸？！', '干嘛啦~', '戳我做什么', '喵？', '别闹！'];
    var PHRASES_DIZZY = ['好晕~ 💫', '摔疼了呜呜... 💢', '头晕眼花💫'];
    var PHRASES_DRAG  = ['哇！不要拎我！>O<', '放我下来呀！', '好高好高要掉啦！'];
    var PHRASES_ATTACK = ['看招！初音飞扑！✨', '嘿咻——扑！', '接招吧！✨'];
    var PHRASES_FEVER = [
        '★ MIKU LIVE ON STAGE! ★',
        '♪ 世界第一公主殿下 ♪',
        '♫ 39 Thank You! 💚',
        '★ 荧光棒挥起来！✨'
    ];

    var KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
    var TOTAL_EGGS = 7;

    function preloadSprites() {
        for (var i = 0; i < SPRITE_URLS.length; i++) {
            var img = new Image();
            img.src = SPRITE_URLS[i];
        }
    }

    function timeGreeting() {
        var h = new Date().getHours();
        if (h >= 5 && h < 9)   return '早安！元气满满的一天~';
        if (h >= 9 && h < 11)  return '上午好，专心写代码~';
        if (h >= 11 && h < 14) return '中午啦，记得好好吃饭~';
        if (h >= 14 && h < 18) return '下午茶时间 ☕';
        if (h >= 18 && h < 23) return '晚上好！欢迎来铃仙小屋~';
        return '这么晚还不睡吗？🌙';
    }

    function pick(arr, exclude) {
        var item, tries = 0;
        do {
            item = arr[Math.floor(Math.random() * arr.length)];
            tries++;
        } while (arr.length > 1 && item === exclude && tries < 6);
        return item;
    }

    function endsWithSeq(buf, seq) {
        if (buf.length < seq.length) return false;
        var off = buf.length - seq.length;
        for (var i = 0; i < seq.length; i++) {
            if (buf[off + i].k !== seq[i]) return false;
        }
        return true;
    }

    function initMikuWalker() {
        if (window.__mikuWalkerCleanup) {
            window.__mikuWalkerCleanup();
            window.__mikuWalkerCleanup = null;
        }

        var scene = document.querySelector('.walking-scene');
        var walkers = document.querySelector('.walkers');
        if (!scene || !walkers) return;

        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            scene.style.display = 'none';
            return;
        }

        preloadSprites();

        var staleClones = scene.querySelectorAll('.miku-clone');
        for (var sc = 0; sc < staleClones.length; sc++) staleClones[sc].remove();

        var shadow = walkers.querySelector('.miku-shadow');
        var body = walkers.querySelector('.miku-body');
        var flipper = walkers.querySelector('.miku-flipper');
        var sprite = walkers.querySelector('.miku-sprite');
        var bubble = walkers.querySelector('.speech-bubble');
        var particleBox = walkers.querySelector('.miku-particles');
        if (!body || !flipper || !sprite || !bubble) return;

        if (!shadow) {
            shadow = document.createElement('div');
            shadow.className = 'miku-shadow';
            walkers.insertBefore(shadow, body);
        }
        if (!particleBox) {
            particleBox = document.createElement('div');
            particleBox.className = 'miku-particles';
            walkers.appendChild(particleBox);
        }
        var aura = walkers.querySelector('.miku-stage-aura');
        if (!aura) {
            aura = document.createElement('div');
            aura.className = 'miku-stage-aura';
            walkers.insertBefore(aura, shadow);
        }
        var crown = body.querySelector('.miku-crown');
        if (!crown) {
            crown = document.createElement('div');
            crown.className = 'miku-crown';
            crown.textContent = '👑';
            body.insertBefore(crown, bubble);
        }

        // ===== 物理与状态变量 =====
        var x = 18;
        var y = 0;
        var vx = 0;
        var vy = 0;
        var squash = 0;
        var flipAngle = 0;
        var flipSpeed = 0;

        var dir = 1;
        var state = 'walk';
        var currentAnim = 'walk';
        var hovering = false;
        var sleeping = false;
        var turning = false;
        var dragging = false;
        var airCaught = false;
        var dizzyUntil = 0;
        var feverUntil = 0;
        var zeroGUntil = 0;
        var protestUntil = 0;
        var attackUntil = 0;
        var crownUntil = 0;
        var destroyed = false;

        var cachedBubbleW = 90;
        var comboCount = 0;
        var lastClickAt = 0;
        var rightClickTimes = [];
        var lastScrollY = window.scrollY || 0;
        var lastScrollAt = 0;
        var scrollReactCooldown = 0;
        var keyBuf = [];
        var themeSwitchTimes = [];
        var clones = [];

        var rafId = null;
        var lastTs = null;
        var stateTimer = null;
        var phraseTimer = null;
        var hoverSoftTimer = null;
        var hoverHeartTimer = null;
        var hoverSleepTimer = null;
        var sleepZzzTimer = null;
        var feverLyricTimer = null;
        var cloneKillTimer = null;
        var achTipTimer = null;
        var attackDashTimer = null;
        var singTick = 0;
        var dustTick = 0;
        var feverTick = 0;
        var zeroGTick = 0;
        var attackTrailTick = 0;

        // ===== 成就系统 =====
        var unlockedEggs = [];
        try {
            var saved = JSON.parse(sessionStorage.getItem('miku_eggs') || '[]');
            if (Array.isArray(saved)) unlockedEggs = saved;
        } catch (_) {}

        function unlockEgg(id) {
            if (unlockedEggs.indexOf(id) !== -1) return;
            unlockedEggs.push(id);
            try { sessionStorage.setItem('miku_eggs', JSON.stringify(unlockedEggs)); } catch (_) {}
            var count = unlockedEggs.length;
            clearTimeout(achTipTimer);
            achTipTimer = setTimeout(function () {
                if (destroyed) return;
                if (count >= TOTAL_EGGS) {
                    giveCrown(30000);
                    setBubble('👑 究极成就：全部彩蛋集齐 (' + count + '/' + TOTAL_EGGS + ')！');
                    spawnBurst(['👑', '🎆', '✨', '★', '💚'], ['#ffd166', '#ff7eb3', '#39C5BB'], 10);
                } else {
                    setBubble('🎖 解锁隐藏彩蛋 (' + count + '/' + TOTAL_EGGS + ')');
                    spawnBurst(['🎖', '✨'], ['#ffd166', '#39C5BB'], 4);
                }
            }, 1900);
        }

        function maxX() { return Math.max(EDGE_PAD + 10, window.innerWidth - BASE_W - EDGE_PAD); }

        function setBubble(text) {
            if (!text || bubble.textContent === text) return;
            bubble.textContent = text;
            bubble.classList.remove('pop');
            void bubble.offsetWidth;
            bubble.classList.add('pop');
            cachedBubbleW = bubble.offsetWidth || 90;
            updateBubbleEdge();
        }

        function updateBubbleEdge() {
            var vw = window.innerWidth;
            var centerX = x + BASE_W / 2;
            var half = cachedBubbleW / 2;
            var shift = 0;
            if (centerX - half < 8) shift = 8 - (centerX - half);
            else if (centerX + half > vw - 8) shift = (vw - 8) - (centerX + half);
            var maxShift = Math.max(0, half - 14);
            if (shift > maxShift) shift = maxShift;
            if (shift < -maxShift) shift = -maxShift;
            bubble.style.setProperty('--bubble-shift', shift.toFixed(1) + 'px');
        }

        function giveCrown(durationMs) {
            crownUntil = Math.max(crownUntil, Date.now() + durationMs);
            walkers.classList.add('has-crown');
        }

        // ===== 粒子生成 =====
        function spawnParticle(char, type, color, offsetX, offsetY, px, py) {
            if (destroyed || particleBox.childElementCount >= 22) return;
            var el = document.createElement('span');
            el.className = 'miku-particle miku-particle--' + type;
            if (char) el.textContent = char;
            if (color) el.style.color = color;
            el.style.left = (offsetX != null ? offsetX : 41) + 'px';
            el.style.top = (offsetY != null ? offsetY : (y + 10)) + 'px';
            if (px != null) el.style.setProperty('--px', px + 'px');
            if (py != null) el.style.setProperty('--py', py + 'px');
            el.style.setProperty('--pr', ((Math.random() - 0.5) * 35).toFixed(0) + 'deg');
            el.style.setProperty('--pr2', ((Math.random() - 0.5) * 45).toFixed(0) + 'deg');

            var cleaned = false;
            var clean = function () { if (!cleaned) { cleaned = true; el.remove(); } };
            el.addEventListener('animationend', clean, { once: true });
            setTimeout(clean, 1700);
            particleBox.appendChild(el);
        }

        function spawnNotes(count, includeLeek) {
            var notes = includeLeek ? ['♪', '♫', '♬', '🥬', '★'] : ['♪', '♫', '♬'];
            var colors = ['#39C5BB', '#ff7eb3', '#ffd166', '#7bed9f'];
            for (var i = 0; i < (count || 1); i++) {
                (function (idx) {
                    setTimeout(function () {
                        if (destroyed) return;
                        spawnParticle(
                            notes[Math.floor(Math.random() * notes.length)],
                            'float',
                            colors[Math.floor(Math.random() * colors.length)],
                            24 + Math.random() * 34, y + 4,
                            (Math.random() - 0.5) * 52, -50 - Math.random() * 28
                        );
                    }, idx * 80);
                })(i);
            }
        }

        function spawnBurst(chars, colors, count) {
            for (var i = 0; i < count; i++) {
                var angle = (-Math.PI * 0.9) + (Math.PI * 0.8) * (i / Math.max(1, count - 1));
                var dist = 30 + Math.random() * 26;
                spawnParticle(
                    chars[i % chars.length], 'burst', colors[i % colors.length],
                    41, y + 26,
                    (Math.cos(angle) * dist).toFixed(0),
                    (Math.sin(angle) * dist - 14).toFixed(0)
                );
            }
        }

        function spawnDust() {
            var footX = dir > 0 ? 22 : 60;
            spawnParticle('', 'dust', null, footX, 66, (-dir * (14 + Math.random() * 14)).toFixed(0), null);
        }

        // ===== 5 套雪碧图动作切换与状态视觉 =====
        function applyStateVisuals() {
            var now = Date.now();
            var isFever = now < feverUntil;
            var isZeroG = now < zeroGUntil;
            var isProtest = now < protestUntil;
            var isDizzy = now < dizzyUntil;
            var isAttack = now < attackUntil;
            var cfg = STATES[state] || STATES.walk;

            // 决定当前动作雪碧图
            var anim = 'walk';
            if (dragging || isZeroG) {
                anim = 'dont-touch';
            } else if (isAttack) {
                anim = 'attack';
            } else if (sleeping || isProtest || isDizzy) {
                anim = 'sleep';
            } else if (y < -28 && !isFever && flipSpeed === 0) {
                anim = 'dont-touch'; // 抛在空中下落时惊慌扑腾
            } else if ((hovering || turning || state === 'idle') && !isFever && y >= -1) {
                anim = 'stand';      // 正面待机左顾右盼
            }

            if (anim !== currentAnim) {
                walkers.classList.remove('anim-stand', 'anim-dont-touch', 'anim-sleep', 'anim-attack');
                if (anim !== 'walk') walkers.classList.add('anim-' + anim);
                currentAnim = anim;
            }

            var walkDur = isFever ? '0.36s' : cfg.walkDur;
            sprite.style.setProperty('--walk-dur', walkDur);
            if (anim === 'sleep') {
                sprite.style.setProperty('--sleep-dur', sleeping ? '1.05s' : '0.28s');
            }

            walkers.classList.toggle('is-dragging', dragging);
            walkers.classList.toggle('is-dizzy', isDizzy);
            walkers.classList.toggle('is-fever', isFever);
            walkers.classList.toggle('is-zerog', isZeroG);
            walkers.classList.toggle('is-protest', isProtest);
            walkers.classList.toggle('is-sleeping', sleeping);
            walkers.classList.toggle('has-crown', now < crownUntil);
            walkers.classList.toggle('dir-left', dir < 0);
        }

        function switchState(nextState, customPhrase) {
            if (destroyed) return;
            state = nextState;
            applyStateVisuals();
            var now = Date.now();
            if (customPhrase) {
                setBubble(customPhrase);
            } else if (!hovering && !dragging && !sleeping && now >= dizzyUntil && now >= feverUntil && now >= protestUntil && now >= attackUntil) {
                if (state === 'run') setBubble(pick(PHRASES_RUN, bubble.textContent));
                else if (state === 'sing') {
                    setBubble(pick(PHRASES_SING, bubble.textContent));
                    spawnNotes(2);
                }
                else if (state === 'idle') setBubble(pick(PHRASES_IDLE, bubble.textContent));
                else setBubble(pick(PHRASES_NORMAL, bubble.textContent));
            }
        }

        function pickNextRandomState() {
            var total = 0, keys = Object.keys(STATES);
            for (var i = 0; i < keys.length; i++) total += STATES[keys[i]].weight;
            var r = Math.random() * total;
            for (var j = 0; j < keys.length; j++) {
                r -= STATES[keys[j]].weight;
                if (r <= 0) return keys[j];
            }
            return 'walk';
        }

        function scheduleStateChange() {
            clearTimeout(stateTimer);
            var delay = state === 'idle' ? (3000 + Math.random() * 2600) : (5500 + Math.random() * 5500);
            stateTimer = setTimeout(function () {
                if (destroyed) return;
                var now = Date.now();
                if (!hovering && !dragging && !sleeping && y >= -1 &&
                    now >= dizzyUntil && now >= feverUntil && now >= protestUntil && now >= attackUntil && x >= EDGE_PAD) {
                    var next = pickNextRandomState();
                    switchState(next);
                }
                scheduleStateChange();
            }, delay);
        }

        function schedulePhrase() {
            clearTimeout(phraseTimer);
            phraseTimer = setTimeout(function () {
                var now = Date.now();
                if (!destroyed && !hovering && !dragging && !sleeping &&
                    now >= dizzyUntil && now >= feverUntil && now >= protestUntil && now >= zeroGUntil && now >= attackUntil) {
                    var pool = state === 'run' ? PHRASES_RUN
                        : state === 'sing' ? PHRASES_SING
                        : state === 'idle' ? PHRASES_IDLE
                        : PHRASES_NORMAL;
                    setBubble(pick(pool, bubble.textContent));
                }
                schedulePhrase();
            }, PHRASE_INTERVAL);
        }

        function turnAround(newDir) {
            if (turning) return;
            turning = true;
            applyStateVisuals();
            if (state === 'run') spawnDust();
            setTimeout(function () {
                if (destroyed) return;
                dir = newDir;
                turning = false;
                applyStateVisuals();
            }, TURN_PAUSE);
        }

        function triggerJump(jumpVy, withFlip, spinRate) {
            vy = jumpVy || -330;
            y = Math.min(y, -1);
            if (withFlip) {
                flipAngle = 0;
                flipSpeed = spinRate || 720;
            }
            applyStateVisuals();
        }

        // ===== 动作 5：蓄力飞扑攻击 (右键触发 / 暴走反击彩蛋 7) =====
        function startAttack(isBerserk, targetClientX) {
            if (destroyed || dragging) return;
            var now = Date.now();
            if (now < attackUntil) return;

            // 若传入目标 X（如指针位置），朝目标方向扑击
            if (targetClientX != null) {
                dir = targetClientX >= (x + BASE_W / 2) ? 1 : -1;
            }
            // 若快贴边了就往宽敞一侧扑
            if (x <= EDGE_PAD + 30) dir = 1;
            else if (x >= maxX() - 30) dir = -1;

            sleeping = false;
            dizzyUntil = 0;
            attackUntil = now + 760;

            // 强制从第0帧重播攻击动画
            walkers.classList.remove('anim-attack');
            void walkers.offsetWidth;
            currentAnim = 'walk';
            applyStateVisuals();

            if (isBerserk) {
                setBubble('受不了啦！吃我一记初音飞扑！！💢');
                spawnBurst(['💢', '⚡', '✨'], ['#ff6b81', '#ffd166', '#39C5BB'], 6);
                unlockEgg('berserk');
            } else {
                setBubble(pick(PHRASES_ATTACK, bubble.textContent));
                spawnBurst(['✦', '✨'], ['#39C5BB', '#ffd166'], 4);
            }

            // 前 220ms 是蓄力帧（帧0-2），220ms 飞身扑出（帧3-5）！
            clearTimeout(attackDashTimer);
            attackDashTimer = setTimeout(function () {
                if (destroyed || dragging) return;
                vx = dir * (isBerserk ? 410 : 270);
                vy = isBerserk ? -255 : -195;
                y = Math.min(y, -1);
                spawnDust();
            }, 220);
        }

        // ===== 隐藏彩蛋 1：偶像演唱会模式 =====
        function startFever() {
            if (destroyed) return;
            sleeping = false;
            protestUntil = 0;
            dizzyUntil = 0;
            attackUntil = 0;
            feverUntil = Date.now() + 8000;
            state = 'sing';
            applyStateVisuals();

            var lyricIdx = 0;
            setBubble(PHRASES_FEVER[0]);
            triggerJump(-380, true);
            spawnNotes(6, true);
            unlockEgg('fever');

            clearInterval(feverLyricTimer);
            feverLyricTimer = setInterval(function () {
                if (destroyed || Date.now() >= feverUntil) {
                    clearInterval(feverLyricTimer);
                    feverLyricTimer = null;
                    return;
                }
                lyricIdx = (lyricIdx + 1) % PHRASES_FEVER.length;
                setBubble(PHRASES_FEVER[lyricIdx]);
            }, 1900);
        }

        // ===== 隐藏彩蛋 6：39 分身术 =====
        function removeClones(withParticles) {
            clearTimeout(cloneKillTimer);
            for (var i = 0; i < clones.length; i++) {
                if (withParticles) spawnBurst(['♪', '✨'], ['#39C5BB', '#ff7eb3'], 3);
                clones[i].el.remove();
            }
            clones = [];
        }

        function spawnClones() {
            if (destroyed) return;
            removeClones(false);
            var offsets = [-56, 56];
            var mods = ['miku-clone--left', 'miku-clone--right'];
            for (var i = 0; i < 2; i++) {
                var el = document.createElement('div');
                el.className = 'walkers miku-clone ' + mods[i];
                el.innerHTML = '<div class="miku-shadow"></div><div class="miku-body"><div class="miku-flipper"><div class="miku-sprite"></div></div></div>';
                el.style.transform = 'translateX(' + (x + offsets[i]).toFixed(1) + 'px)';
                scene.appendChild(el);
                clones.push({
                    el: el,
                    body: el.querySelector('.miku-body'),
                    offset: offsets[i],
                    cx: x + offsets[i]
                });
            }
            triggerJump(-340, false);
            setBubble('✨ 39 分身之术！一起嗨~');
            spawnNotes(5, true);
            unlockEgg('clones');

            cloneKillTimer = setTimeout(function () {
                if (!destroyed) removeClones(true);
            }, 6000);
        }

        // ===== 主帧循环 =====
        function frame(ts) {
            if (destroyed || !walkers.isConnected) {
                destroyed = true;
                return;
            }
            if (lastTs == null) lastTs = ts;
            var dt = Math.min((ts - lastTs) / 1000, 0.05);
            lastTs = ts;

            var now = Date.now();
            var isFever = now < feverUntil;
            var isZeroG = now < zeroGUntil;
            var isProtest = now < protestUntil;
            var isDizzy = now < dizzyUntil;
            var isAttack = now < attackUntil;

            // 自动同步过期状态与雪碧图
            if (walkers.classList.contains('is-fever') !== isFever ||
                walkers.classList.contains('is-zerog') !== isZeroG ||
                walkers.classList.contains('is-protest') !== isProtest ||
                walkers.classList.contains('is-dizzy') !== isDizzy ||
                walkers.classList.contains('has-crown') !== (now < crownUntil) ||
                ((currentAnim === 'attack') !== isAttack) ||
                ((currentAnim === 'dont-touch') && !dragging && !isZeroG && y >= -28)) {
                applyStateVisuals();
            }

            if (!dragging) {
                if (y < 0 || vy !== 0 || vx !== 0) {
                    var g = isZeroG ? (GRAVITY * 0.14) : GRAVITY;
                    vy += g * dt;
                    y += vy * dt;

                    // 彩蛋 3：撞顶宇宙失重
                    var topLimit = -(window.innerHeight - 155);
                    if (y <= topLimit && vy < -150 && !isZeroG) {
                        y = topLimit;
                        vy = 60;
                        zeroGUntil = now + 4200;
                        isZeroG = true;
                        flipSpeed = 135;
                        applyStateVisuals();
                        setBubble('突破大气层！失重啦 🛸');
                        spawnBurst(['🛸', '🪐', '✨', '🌌'], ['#70a1ff', '#ffd166', '#ffffff'], 7);
                        unlockEgg('zero_g');
                    }

                    if (vx !== 0) {
                        x += vx * dt;
                        // 碰左右壁弹性反弹（防止飞出屏幕）
                        if (x < EDGE_PAD) {
                            x = EDGE_PAD;
                            vx = Math.abs(vx) * 0.45;
                        } else if (x > maxX()) {
                            x = maxX();
                            vx = -Math.abs(vx) * 0.45;
                        }
                        vx *= Math.pow(isZeroG ? 0.6 : 0.25, dt);
                        if (Math.abs(vx) < 8) vx = 0;
                    }

                    if (flipSpeed > 0) {
                        flipAngle += flipSpeed * dt;
                        if (isZeroG) flipAngle = flipAngle % 360;
                        else if (flipAngle >= 360) { flipAngle = 0; flipSpeed = 0; }
                    }

                    if (y >= 0) {
                        var impact = vy;
                        y = 0;
                        flipAngle = 0;
                        flipSpeed = 0;
                        vx = 0;
                        if (isZeroG) {
                            zeroGUntil = 0;
                            setBubble('安全返回地球 🌍');
                        }
                        squash = Math.min(0.28, Math.max(0.10, impact / 1800));
                        if (!airCaught && impact > 560 && !isZeroG) {
                            vy = -impact * 0.26;
                            y = -0.5;
                            dizzyUntil = now + 2200; // 摔趴在地上哭晕 (sleep.png)
                            setBubble(pick(PHRASES_DIZZY));
                            spawnParticle('💫', 'float', '#ffd166', 41, -4, 10, -45);
                        } else {
                            vy = 0;
                            if (impact > 260) spawnDust();
                        }
                        airCaught = false;
                        applyStateVisuals();
                    }
                }

                // 攻击飞扑滑翔轨迹星光
                if (isAttack && y < -2) {
                    attackTrailTick += dt;
                    if (attackTrailTick >= 0.08) {
                        attackTrailTick = 0;
                        spawnParticle('✦', 'float', '#ffd166', 41, y + 25, -dir * 20, -10);
                    }
                }

                if (isZeroG) {
                    zeroGTick += dt;
                    if (zeroGTick >= 0.42) {
                        zeroGTick = 0;
                        var spChars = ['🛸', '🪐', '✨', '🌌', '⭐'];
                        spawnParticle(
                            spChars[Math.floor(Math.random() * spChars.length)],
                            'float', '#a4b0be',
                            26 + Math.random() * 30, y + 10,
                            (Math.random() - 0.5) * 40, -35
                        );
                    }
                }

                // 水平巡逻
                if (y >= 0 && !hovering && !turning && !isDizzy && !isProtest && !sleeping && !isAttack) {
                    var speed = isFever ? 128 : (STATES[state] || STATES.walk).speed;
                    x += dir * speed * dt;

                    var lo = EDGE_PAD, hi = maxX();
                    if (x < lo && dir < 0) { x = lo; turnAround(1); }
                    else if (x > hi && dir > 0) { x = hi; turnAround(-1); }

                    if (isFever) {
                        feverTick += dt;
                        if (feverTick >= 0.36) {
                            feverTick = 0;
                            triggerJump(-225, Math.random() < 0.28);
                            spawnNotes(2, true);
                        }
                    } else if (state === 'sing') {
                        singTick += dt;
                        if (singTick >= 0.72) {
                            singTick = 0;
                            if (Math.random() < 0.75) {
                                triggerJump(-170, false);
                                spawnNotes(1);
                            }
                        }
                    } else if (state === 'run') {
                        dustTick += dt;
                        if (dustTick >= 0.24) { dustTick = 0; spawnDust(); }
                    }
                } else if (x > maxX()) {
                    x = maxX();
                } else if (x < EDGE_PAD && dir < 0) {
                    x = EDGE_PAD;
                }
            }

            if (squash > 0.002) squash *= Math.pow(0.0005, dt);
            else squash = 0;

            walkers.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
            var sx = 1 + squash, sy = 1 - squash;
            body.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';

            if (flipAngle > 0) {
                walkers.classList.add('is-flipping');
                flipper.style.transform = 'scaleX(' + dir + ') rotate(' + flipAngle.toFixed(1) + 'deg)';
            } else if (walkers.classList.contains('is-flipping')) {
                walkers.classList.remove('is-flipping');
                flipper.style.transform = '';
            }

            var heightRatio = Math.min(1, Math.abs(y) / 140);
            shadow.style.setProperty('--shadow-scale', (1 - heightRatio * 0.6).toFixed(2));
            shadow.style.setProperty('--shadow-opacity', (0.9 - heightRatio * 0.72).toFixed(2));

            for (var ci = 0; ci < clones.length; ci++) {
                var cl = clones[ci];
                var targetX = Math.max(4, Math.min(window.innerWidth - 86, x + cl.offset));
                cl.cx += (targetX - cl.cx) * Math.min(1, 9 * dt);
                cl.el.style.transform = 'translateX(' + cl.cx.toFixed(1) + 'px)';
                cl.body.style.transform = 'translateY(' + (y * 0.85).toFixed(1) + 'px)';
                cl.el.classList.toggle('dir-left', dir < 0);
            }

            updateBubbleEdge();
            rafId = requestAnimationFrame(frame);
        }

        // ===== 悬停交互（正面 stand 看你 -> 摸头 -> 10 秒趴地睡着 sleep） =====
        function clearHoverTimers() {
            clearTimeout(hoverSoftTimer);
            clearTimeout(hoverSleepTimer);
            clearInterval(hoverHeartTimer);
            clearInterval(sleepZzzTimer);
            hoverSoftTimer = null;
            hoverSleepTimer = null;
            hoverHeartTimer = null;
            sleepZzzTimer = null;
        }

        function onPointerEnter(e) {
            if (e.pointerType === 'touch' || dragging) return;
            var now = Date.now();
            if (now < feverUntil || now < protestUntil || now < attackUntil) return;
            hovering = true;
            applyStateVisuals();
            setBubble(Math.random() < 0.5 ? '放开我' : '干嘛盯着我看？');
            clearHoverTimers();

            hoverSoftTimer = setTimeout(function () {
                if (destroyed || !hovering || dragging) return;
                setBubble('好吧...给你摸摸头 💕');
                spawnParticle('♥', 'float', '#ff7eb3', 42, y - 4, 8, -48);
                hoverHeartTimer = setInterval(function () {
                    if (destroyed || !hovering || dragging || sleeping) return;
                    spawnParticle(
                        Math.random() < 0.7 ? '♥' : '♡',
                        'float', '#ff7eb3',
                        32 + Math.random() * 20, y - 2,
                        (Math.random() - 0.5) * 24, -46
                    );
                }, 950);
            }, 2200);

            hoverSleepTimer = setTimeout(function () {
                if (destroyed || !hovering || dragging) return;
                clearInterval(hoverHeartTimer);
                hoverHeartTimer = null;
                sleeping = true;
                applyStateVisuals();
                setBubble('呼噜...睡着了 💤');
                unlockEgg('sleep');
                var zzz = ['Z', 'z', '💤'];
                sleepZzzTimer = setInterval(function () {
                    if (destroyed || !sleeping) return;
                    spawnParticle(
                        zzz[Math.floor(Math.random() * zzz.length)],
                        'float', '#70a1ff',
                        44, y + 6, 16, -46
                    );
                }, 1250);
            }, 10000);
        }

        function onPointerLeave(e) {
            if (e.pointerType === 'touch') return;
            var wasSleeping = sleeping;
            var wasSoft = !!hoverHeartTimer;
            hovering = false;
            sleeping = false;
            clearHoverTimers();
            applyStateVisuals();
            if (!dragging) {
                if (wasSleeping) {
                    triggerJump(-200, false);
                    setBubble('呀！刚才居然睡着了 💦');
                } else {
                    setBubble(wasSoft ? '下次再来玩~' : pick(PHRASES_NORMAL));
                }
            }
        }

        // ===== 点击 / 双击 / 暴走连击 / 右键飞扑 / 拖拽 / 空中接力 =====
        var ptrDown = false, ptrId = null;
        var ptrStartX = 0, ptrStartY = 0;
        var originX = 0, originY = 0;
        var lastMoveX = 0, lastMoveY = 0, lastMoveT = 0;
        var dragVx = 0, dragVy = 0;
        var singleClickTimer = null;

        function onContextMenu(e) {
            // 仅在右键点中 Miku 本体时触发帅气飞扑动作
            e.preventDefault();
            var now = Date.now();
            rightClickTimes = rightClickTimes.filter(function (t) { return now - t < 3000; });
            rightClickTimes.push(now);
            if (rightClickTimes.length >= 3) {
                rightClickTimes = [];
                startAttack(true, e.clientX);
            } else {
                startAttack(false, e.clientX);
            }
        }

        function onPointerDown(e) {
            if (e.button !== undefined && e.button !== 0) return;

            if (sleeping) {
                sleeping = false;
                clearHoverTimers();
                applyStateVisuals();
            }

            // 彩蛋 2：空中接力
            if (!dragging && y < -55 && vy > 40) {
                airCaught = true;
                vy = 0;
                vx = 0;
                giveCrown(15000);
                setBubble('🏆 神级接住！Air Catch!');
                spawnBurst(['🏆', '✨', '★', '👑'], ['#ffd166', '#39C5BB', '#ff7eb3'], 8);
                unlockEgg('air_catch');
            }

            ptrDown = true;
            ptrId = e.pointerId;
            try { sprite.setPointerCapture(e.pointerId); } catch (_) {}
            ptrStartX = e.clientX;
            ptrStartY = e.clientY;
            originX = x;
            originY = y;
            lastMoveX = e.clientX;
            lastMoveY = e.clientY;
            lastMoveT = performance.now();
            dragVx = 0;
            dragVy = 0;
        }

        function onPointerMove(e) {
            if (!ptrDown || e.pointerId !== ptrId) return;
            var dx = e.clientX - ptrStartX;
            var dy = e.clientY - ptrStartY;

            if (!dragging && Math.hypot(dx, dy) > 6) {
                dragging = true;
                airCaught = false;
                attackUntil = 0;
                clearHoverTimers();
                applyStateVisuals();
                setBubble(pick(PHRASES_DRAG));
            }
            if (dragging) {
                var now = performance.now();
                var dt = Math.max(0.008, (now - lastMoveT) / 1000);
                dragVx = dragVx * 0.4 + ((e.clientX - lastMoveX) / dt) * 0.6;
                dragVy = dragVy * 0.4 + ((e.clientY - lastMoveY) / dt) * 0.6;
                lastMoveX = e.clientX;
                lastMoveY = e.clientY;
                lastMoveT = now;

                x = Math.max(4, Math.min(window.innerWidth - BASE_W - 4, originX + dx));
                y = Math.min(0, Math.max(-(window.innerHeight - 120), originY + dy));
                if (Math.abs(dragVx) > 60) {
                    dir = dragVx > 0 ? 1 : -1;
                    walkers.classList.toggle('dir-left', dir < 0);
                }
            }
        }

        function handleTap(clientX) {
            if (state === 'idle') {
                state = 'walk';
                applyStateVisuals();
            }
            var now = Date.now();
            if (now - lastClickAt < 1600) comboCount++;
            else comboCount = 1;
            var isDouble = (now - lastClickAt) < 280;
            lastClickAt = now;

            if (airCaught) {
                triggerJump(-180, true);
                return;
            }

            if (isDouble && comboCount <= 3) {
                clearTimeout(singleClickTimer);
                if (now < feverUntil) {
                    spawnClones();
                    return;
                }
                triggerJump(-480, true);
                setBubble('看我空中转体！✨');
                spawnBurst(['✦', '★', '♪'], ['#39C5BB', '#ffd166', '#ff7eb3'], 7);
                return;
            }

            // 连击 8 次：投降唱歌
            if (comboCount >= 8) {
                comboCount = 0;
                dizzyUntil = 0;
                attackUntil = 0;
                triggerJump(-380, true);
                spawnNotes(7, true);
                switchState('sing', '投降！给你唱首歌 ♪');
                return;
            }

            // 隐藏彩蛋 7：连戳第 5 次暴走飞扑反击！(attack.png)
            if (comboCount === 5) {
                clearTimeout(singleClickTimer);
                startAttack(true, clientX);
                return;
            }

            // 4 / 6 / 7 次：委屈趴在地板上哭 (sleep.png)
            if (comboCount >= 4) {
                dizzyUntil = now + 2000;
                setBubble('呜呜别戳了... 💢');
                spawnParticle(Math.random() < 0.5 ? '💢' : '💧', 'float', '#ff6b81', 41, y + 6, 10, -48);
                applyStateVisuals();
                return;
            }

            clearTimeout(singleClickTimer);
            singleClickTimer = setTimeout(function () {
                if (destroyed) return;
                triggerJump(-320, false);
                setBubble(pick(PHRASES_CLICK, bubble.textContent));
                spawnBurst(['✦', '♪', '★'], ['#39C5BB', '#ff7eb3', '#ffd166'], 4);
            }, 140);
        }

        function onPointerUp(e) {
            if (!ptrDown || e.pointerId !== ptrId) return;
            ptrDown = false;
            if (dragging) {
                dragging = false;
                applyStateVisuals();
                vx = Math.max(-520, Math.min(520, dragVx * 0.65));
                vy = Math.max(-920, Math.min(400, dragVy * 0.65));
                if (y < -100) setBubble('要掉下去啦！>O<');
                else setBubble('呼——安全着陆');
            } else {
                handleTap(e.clientX);
            }
        }

        // ===== 环境感知：键盘秘籍 =====
        function onKeyDown(e) {
            if (e.ctrlKey || e.altKey || e.metaKey) return;
            var tag = (e.target && e.target.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;

            var now = Date.now();
            var k = (e.key || '').toLowerCase();
            if (!k) return;

            keyBuf = keyBuf.filter(function (item) { return now - item.t < 4000; });
            keyBuf.push({ k: k, t: now });
            if (keyBuf.length > 14) keyBuf.shift();

            if (endsWithSeq(keyBuf, KONAMI) || endsWithSeq(keyBuf, ['m', 'i', 'k', 'u'])) {
                keyBuf = [];
                startFever();
            } else if (endsWithSeq(keyBuf, ['3', '9', '3', '9'])) {
                keyBuf = [];
                spawnClones();
            }
        }

        // ===== 环境感知：主题切换 + 光敏趴地抗议 =====
        var themeObserver = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                if (mutations[i].attributeName !== 'data-theme') continue;
                var now = Date.now();
                themeSwitchTimes = themeSwitchTimes.filter(function (t) { return now - t < 4000; });
                themeSwitchTimes.push(now);

                if (themeSwitchTimes.length >= 4 && now >= protestUntil) {
                    themeSwitchTimes = [];
                    protestUntil = now + 3500;
                    vy = 0;
                    if (y > -5) y = 0;
                    applyStateVisuals();
                    setBubble('别闪了！眼睛要花啦 ⚡');
                    spawnBurst(['⚡', '😵', '💢'], ['#ffd166', '#ff6b81', '#ffffff'], 7);
                    unlockEgg('flicker');
                    return;
                }

                if (now >= protestUntil) {
                    var theme = document.documentElement.getAttribute('data-theme');
                    if (y >= -1 && !dragging) triggerJump(-260, false);
                    if (theme === 'dark') {
                        setBubble('关灯啦，看星星 ✨');
                        spawnBurst(['🌙', '✨', '⭐'], ['#ffd166', '#b4b8f0', '#39C5BB'], 5);
                    } else {
                        setBubble('天亮了！早安呀~ ☀️');
                        spawnBurst(['☀️', '🌸', '✨'], ['#ffd166', '#ff7eb3', '#39C5BB'], 5);
                    }
                }
            }
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        // ===== 环境感知：页面滚动反应 =====
        function onScroll() {
            var now = Date.now();
            var sy = window.scrollY || 0;
            var dy = sy - lastScrollY;
            var dt = now - lastScrollAt;
            lastScrollY = sy;
            lastScrollAt = now;

            if (now < scrollReactCooldown || hovering || dragging || sleeping || now < protestUntil || now < feverUntil || now < zeroGUntil || now < attackUntil || dt <= 0) return;

            if (sy <= 10 && dy < -180) {
                scrollReactCooldown = now + 15000;
                setBubble('咻——回顶部啦~');
            } else if (Math.abs(dy) / dt > 2.6 && dt < 200) {
                scrollReactCooldown = now + 16000;
                switchState('run', '滑好快，跟上跟上！');
            }
        }

        function onBlur() {
            ptrDown = false;
            if (dragging) { dragging = false; vx = 0; vy = 0; applyStateVisuals(); }
            if (hovering || sleeping) { hovering = false; sleeping = false; clearHoverTimers(); applyStateVisuals(); }
        }

        // ===== 绑定事件与启动 =====
        sprite.addEventListener('pointerenter', onPointerEnter);
        sprite.addEventListener('pointerleave', onPointerLeave);
        sprite.addEventListener('pointerdown', onPointerDown);
        sprite.addEventListener('contextmenu', onContextMenu);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('blur', onBlur);
        window.addEventListener('scroll', onScroll, { passive: true });

        applyStateVisuals();
        setBubble(timeGreeting());
        scheduleStateChange();
        schedulePhrase();
        rafId = requestAnimationFrame(frame);

        window.__mikuWalkerCleanup = function () {
            destroyed = true;
            if (rafId) cancelAnimationFrame(rafId);
            clearTimeout(stateTimer);
            clearTimeout(phraseTimer);
            clearTimeout(singleClickTimer);
            clearTimeout(cloneKillTimer);
            clearTimeout(achTipTimer);
            clearTimeout(attackDashTimer);
            clearInterval(feverLyricTimer);
            clearHoverTimers();
            removeClones(false);
            themeObserver.disconnect();
            sprite.removeEventListener('pointerenter', onPointerEnter);
            sprite.removeEventListener('pointerleave', onPointerLeave);
            sprite.removeEventListener('pointerdown', onPointerDown);
            sprite.removeEventListener('contextmenu', onContextMenu);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerUp);
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('blur', onBlur);
            window.removeEventListener('scroll', onScroll);
        };
    }

    document.addEventListener('DOMContentLoaded', initMikuWalker);
    document.addEventListener('pjax:complete', initMikuWalker);
})();
