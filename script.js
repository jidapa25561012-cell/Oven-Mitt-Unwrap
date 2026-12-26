const STORAGE_KEY = 'oven_mitt_unwrap_save_v1';
const MAX_PARTICLES = 90;

function createDefaultGame() {
    return {
        level: 1,
        exp: 0,
        expToNext: 100,
        coins: 0,
        score: 0,
        atk: 5,
        slap: 10,
        autoUnwrap: 0,
        critChance: 5,
        soundEnabled: true,
        gift: { name: "กล่องผ้าไหมสีทอง", emoji: "🎁", hp: 50, maxHp: 50 },
        prices: { mitt: 15, spatula: 20, elf: 40, chili: 50 }
    };
}

let game = loadGame();

const giftTypes = [
    { name: "กล่องผ้าไหมสีทอง", emoji: "🎁" },
    { name: "กล่องกระดาษคราฟต์ผูกโบว์", emoji: "📦" },
    { name: "ของขวัญห่อเทปกาว 10 ชั้น", emoji: "🎀" },
    { name: "ถุงคุกกี้หอมกรุ่น", emoji: "🍪" },
    { name: "ตุ๊กตากวางเรนเดียร์รุ่นลิมิเต็ด", emoji: "🦌" }
];

const enemyTypes = [
    { name: "แมวขโมยริบบิ้น", emoji: "😼", hp: 20, reward: 12, exp: 15 },
    { name: "กบหิมะจอมกวน", emoji: "🐸", hp: 30, reward: 18, exp: 20 },
    { name: "จิ้งจกซานต้า", emoji: "🦎", hp: 25, reward: 15, exp: 18 },
    { name: "ผีคุกกี้บูด", emoji: "👻", hp: 40, reward: 25, exp: 28 },
    { name: "ยักษ์กระดาษห่อ", emoji: "🧻", hp: 50, reward: 30, exp: 35 }
];

const elLevel = document.getElementById('level');
const elExpText = document.getElementById('expText');
const elExpBar = document.getElementById('expBar');
const elCoins = document.getElementById('coins');
const elScore = document.getElementById('score');
const elGiftBox = document.getElementById('giftBox');
const elGiftTitle = document.getElementById('giftTitle');
const elGiftHpBar = document.getElementById('giftHpBar');
const elGiftHpText = document.getElementById('giftHpText');
const elPlayerHand = document.getElementById('playerHand');
const elPlayArea = document.getElementById('playArea');
const elEnemyContainer = document.getElementById('enemyContainer');
const elFloating = document.getElementById('floatingTextContainer');
const elParticles = document.getElementById('particleContainer');
const elBanner = document.getElementById('eventBanner');
const elSoundToggle = document.getElementById('soundToggle');
const elResetBtn = document.getElementById('resetBtn');

// --- เสียงเอฟเฟกต์เบาๆ ด้วย Web Audio API ---
let audioCtx = null;
function playTone(freq = 440, duration = 0.06, type = 'triangle', gainVal = 0.06) {
    if (!game.soundEnabled) return;
    try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = gainVal;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
}

// --- เซฟ / โหลด ---
function loadGame() {
    const base = createDefaultGame();
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        return {
            ...base,
            ...parsed,
            gift: { ...base.gift, ...(parsed.gift || {}) },
            prices: { ...base.prices, ...(parsed.prices || {}) }
        };
    } catch (_) {
        return base;
    }
}

function saveGame() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    } catch (_) {}
}

// --- ไฟประดับ ---
const fairyContainer = document.getElementById('fairyLights');
const bulbColors = ['#ff5e57', '#ffd32a', '#0be881', '#4bcffa', '#ffa801'];
for (let i = 0; i < 24; i++) {
    const bulb = document.createElement('div');
    bulb.className = 'bulb';
    const color = bulbColors[i % bulbColors.length];
    bulb.style.background = color;
    bulb.style.boxShadow = `0 0 12px ${color}, 0 0 22px ${color}`;
    bulb.style.animationDelay = `${(i % 5) * 0.35}s`;
    fairyContainer.appendChild(bulb);
}

function updateUI() {
    game.expToNext = Math.max(20, Number(game.expToNext) || 100);
    game.gift.maxHp = Math.max(10, Number(game.gift.maxHp) || 50);
    game.gift.hp = Math.max(0, Math.min(game.gift.maxHp, Number(game.gift.hp) || 0));

    elLevel.textContent = game.level;
    elExpText.textContent = `${game.exp}/${game.expToNext}`;
    elExpBar.style.width = `${Math.min(100, (game.exp / game.expToNext) * 100)}%`;
    elCoins.textContent = game.coins;
    elScore.textContent = game.score;

    elGiftTitle.textContent = game.gift.name;
    elGiftBox.textContent = game.gift.emoji;
    const hpPercent = (game.gift.hp / game.gift.maxHp) * 100;
    elGiftHpBar.style.width = `${hpPercent}%`;
    elGiftHpText.textContent = `${Math.ceil(game.gift.hp)} / ${game.gift.maxHp}`;

    document.getElementById('statAtk').textContent = game.atk;
    document.getElementById('statSlap').textContent = game.slap;
    document.getElementById('statAuto').textContent = game.autoUnwrap;
    document.getElementById('statCrit').textContent = `${game.critChance}%`;

    ['mitt', 'spatula', 'elf', 'chili'].forEach((type) => {
        const priceEl = document.getElementById(`price-${type}`);
        const btnEl = document.querySelector(`.shop-btn[data-item="${type}"]`);
        if (priceEl) priceEl.textContent = `${game.prices[type]} 🍪`;
        if (btnEl) btnEl.disabled = game.coins < game.prices[type];
    });

    elSoundToggle.textContent = game.soundEnabled ? '🔊' : '🔇';
}

function spawnParticles(x, y, count = 10, colors = ['#ffd700', '#ff5e57', '#fff', '#2ecc71']) {
    const safeCount = Math.min(count, Math.max(0, MAX_PARTICLES - elParticles.children.length));
    for (let i = 0; i < safeCount; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        p.style.setProperty('--tx', `${(Math.random() - 0.5) * 140}px`);
        p.style.setProperty('--ty', `${(Math.random() - 0.8) * 130}px`);
        p.style.setProperty('--rot', `${(Math.random() - 0.5) * 360}deg`);
        elParticles.appendChild(p);
        setTimeout(() => p.remove(), 650);
    }
}

function spawnFloatingText(text, x, y, color = "#fff") {
    const div = document.createElement('div');
    div.className = 'floating-text';
    div.textContent = text;
    div.style.left = `${x}px`;
    div.style.top = `${y}px`;
    div.style.color = color;
    elFloating.appendChild(div);
    setTimeout(() => div.remove(), 850);
}

let bannerTimer = null;
function showBanner(msg) {
    elBanner.textContent = msg;
    elBanner.style.opacity = '1';
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { elBanner.style.opacity = '0'; }, 2200);
}

function gainExp(amount) {
    game.exp += amount;
    let leveled = false;
    while (game.exp >= game.expToNext) {
        game.exp -= game.expToNext;
        game.level++;
        game.expToNext = Math.floor(game.expToNext * 1.35);
        game.atk += 2;
        game.slap += 3;
        leveled = true;
    }
    if (leveled) {
        playTone(660, 0.16, 'sine', 0.08);
        showBanner(`🎉 เลเวลอัปเป็น LV.${game.level}! พลังแกะ & พลังตบเพิ่มขึ้น!`);
    }
}

function getGiftCoords(clientX, clientY) {
    const areaRect = elPlayArea.getBoundingClientRect();
    const boxRect = elGiftBox.getBoundingClientRect();
    const hasPointer = typeof clientX === 'number' && typeof clientY === 'number' && (clientX !== 0 || clientY !== 0);
    return {
        x: hasPointer ? clientX - areaRect.left : boxRect.left - areaRect.left + boxRect.width / 2,
        y: hasPointer ? clientY - areaRect.top : boxRect.top - areaRect.top + boxRect.height / 2
    };
}

function unwrapGift(damage, isAuto = false, clientX = null, clientY = null) {
    let finalDmg = Math.max(1, Number(damage) || 1);
    let isCrit = false;

    if (!isAuto && Math.random() * 100 < game.critChance) {
        finalDmg *= 2;
        isCrit = true;
    }

    if (elEnemyContainer.children.length > 0 && !isAuto) {
        finalDmg = Math.max(1, Math.floor(finalDmg * 0.5));
    }

    game.gift.hp -= finalDmg;

    const { x, y } = getGiftCoords(clientX, clientY);
    if (!isAuto) {
        playTone(isCrit ? 780 : 360, 0.05, isCrit ? 'square' : 'triangle', 0.04);
        spawnParticles(x, y, isCrit ? 16 : 8);
        spawnFloatingText(isCrit ? `CRIT! -${finalDmg}` : `-${finalDmg}`, x, y, isCrit ? "#ffd700" : "#fff");
        elPlayerHand.classList.add('punch');
        setTimeout(() => elPlayerHand.classList.remove('punch'), 90);
    }

    if (game.gift.hp <= 0) {
        completeGift(x, y);
    }
    updateUI();
}

function completeGift(x, y) {
    game.score++;
    const coinReward = Math.floor(10 + game.score * 2 + game.level * 3);
    const expReward = Math.floor(20 + game.score * 3);
    game.coins += coinReward;
    gainExp(expReward);

    playTone(580, 0.14, 'triangle', 0.07);
    spawnParticles(x, y, 22, ['#ffd700', '#38ef7d', '#ffffff']);
    spawnFloatingText(`+${coinReward} 🍪`, x, y - 20, "#38ef7d");

    const next = giftTypes[Math.floor(Math.random() * giftTypes.length)];
    game.gift.name = next.name;
    game.gift.emoji = next.emoji;
    game.gift.maxHp = Math.floor(50 + game.score * 18);
    game.gift.hp = game.gift.maxHp;
    saveGame();
}

elGiftBox.addEventListener('click', (e) => unwrapGift(game.atk, false, e.clientX, e.clientY));

document.querySelectorAll('.shop-btn[data-item]').forEach((btn) => {
    btn.addEventListener('click', () => buyItem(btn.dataset.item));
});

function buyItem(type) {
    if (!Object.prototype.hasOwnProperty.call(game.prices, type)) return;
    const cost = game.prices[type];
    if (game.coins < cost) {
        showBanner("🍪 เหรียญคุกกี้ไม่พอ รีบแกะของขวัญเร็ว!");
        return;
    }

    game.coins -= cost;
    game.prices[type] = Math.floor(cost * 1.45);
    playTone(520, 0.09, 'sine', 0.06);

    if (type === 'mitt') { game.atk += 5; showBanner("🧤 อัปเกรดถุงมือกันร้อน! พลังแกะ +5"); }
    else if (type === 'spatula') { game.slap += 12; showBanner("🍳 ซื้อตะหลิวใหม่! ตบสิ่งแปลกปลอมแรงขึ้น +12"); }
    else if (type === 'elf') { game.autoUnwrap += 3; showBanner("🧝 เอลฟ์มาช่วยแกะแล้ว! +3/วินาที"); }
    else if (type === 'chili') { game.critChance = Math.min(80, game.critChance + 5); showBanner("🌶️ ร้อนแรงสุดๆ! โอกาสคริติคอล +5%"); }

    saveGame();
    updateUI();
}

function spawnEnemy() {
    if (elEnemyContainer.children.length >= 3) return;

    const template = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
    let hp = Math.floor(template.hp + game.level * 5);
    const maxHp = hp;

    const enemyEl = document.createElement('div');
    enemyEl.className = 'enemy';

    const maxX = Math.max(40, elPlayArea.clientWidth - 110);
    const maxY = Math.max(80, elPlayArea.clientHeight - 210);
    enemyEl.style.left = `${20 + Math.random() * maxX}px`;
    enemyEl.style.top = `${55 + Math.random() * maxY}px`;

    enemyEl.innerHTML = `
        <span class="enemy-label">${template.name}</span>
        <div>${template.emoji}</div>
        <div class="enemy-hp"><div class="enemy-hp-fill"></div></div>
    `;

    const hpFill = enemyEl.querySelector('.enemy-hp-fill');

    enemyEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!enemyEl.isConnected) return;

        hp -= game.slap;
        hpFill.style.width = `${Math.max(0, (hp / maxHp) * 100)}%`;

        const areaRect = elPlayArea.getBoundingClientRect();
        const rx = e.clientX - areaRect.left;
        const ry = e.clientY - areaRect.top;
        playTone(220, 0.07, 'sawtooth', 0.05);
        spawnParticles(rx, ry, 10, ['#ff416c', '#ffd700']);
        spawnFloatingText(`ผัวะ! -${game.slap}`, rx, ry, "#ff5e57");

        if (hp <= 0) {
            game.coins += template.reward;
            gainExp(template.exp);
            spawnFloatingText(`+${template.reward} 🍪`, rx, ry - 25, "#ffd700");
            enemyEl.remove();
            saveGame();
            updateUI();
        }
    });

    elEnemyContainer.appendChild(enemyEl);
    showBanner(`⚠️ ${template.name} โผล่มาป่วนในร้าน! รีบคลิกตบมัน!`);
}

elSoundToggle.addEventListener('click', () => {
    game.soundEnabled = !game.soundEnabled;
    saveGame();
    updateUI();
});

elResetBtn.addEventListener('click', () => {
    if (!confirm('รีเซ็ตความคืบหน้าเกม Oven Mitt Unwrap ใช่ไหมครับ?')) return;
    localStorage.removeItem(STORAGE_KEY);
    game = createDefaultGame();
    elEnemyContainer.innerHTML = '';
    showBanner('🔄 รีเซ็ตเกมเรียบร้อยแล้ว');
    updateUI();
});

setInterval(() => { if (game.autoUnwrap > 0) unwrapGift(game.autoUnwrap, true); }, 1000);
setInterval(() => { if (Math.random() < 0.75) spawnEnemy(); }, 6500);
setInterval(saveGame, 15000);

// --- ระบบหิมะตก (Canvas) ---
const snowCanvas = document.getElementById('snowCanvas');
const ctx = snowCanvas.getContext('2d');
let width = 0;
let height = 0;
const flakes = [];

function resizeSnow() {
    width = snowCanvas.width = window.innerWidth;
    height = snowCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeSnow);
resizeSnow();

for (let i = 0; i < 95; i++) {
    flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 3.5 + 1,
        speed: Math.random() * 1.3 + 0.4,
        drift: Math.random() * 0.8 - 0.4,
        opacity: Math.random() * 0.6 + 0.3
    });
}

function drawSnow() {
    if (ctx) {
        ctx.clearRect(0, 0, width, height);
        for (const f of flakes) {
            ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
            f.y += f.speed;
            f.x += f.drift;
            if (f.y > height) { f.y = -5; f.x = Math.random() * width; }
        }
    }
    requestAnimationFrame(drawSnow);
}
drawSnow();
updateUI();
