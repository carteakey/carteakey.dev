// Easter Eggs & Achievements - Hidden Features & Steam-style Tracker

const ACHIEVEMENTS_STORAGE_KEY = 'carteakey_achievements';
const INSIGHT_STORAGE_KEY = 'carteakey_insight';
const INSIGHT_SEEN_KEY = 'carteakey_insight_seen';
const VAULT76_MODE_KEY = 'carteakey_vault76';
const SECRETS_MUTED_KEY = 'carteakey_secrets_muted';

const INSIGHT_THIRD_EYE_THRESHOLD = 10;
const INSIGHT_THRESHOLD = 20;
const INSIGHT_PALEBLOOD_THRESHOLD = 40;

const ACHIEVEMENT_META = {
    'konami': 'Up, Up, Down, Down...',
    'grant-us-eyes': 'Grant Us Eyes',
    'vault-76': 'Vault 76 Overseer',
    'outpost-31': 'Outpost 31',
    'cuda-oom': '12GB VRAM Miracle',
    'escaped': 'Escaped',
    'completionist': 'Nightmare Slain'
};
const BASE_ACHIEVEMENT_IDS = Object.keys(ACHIEVEMENT_META).filter(id => id !== 'completionist');
const TOTAL_ACHIEVEMENTS = Object.keys(ACHIEVEMENT_META).length;

function getUnlockedAchievements() {
    try {
        const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function saveUnlockedAchievements(unlocked) {
    try {
        localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(unlocked));
    } catch {
        // Ignore storage quota or private-browsing errors
    }
}

function getInsight() {
    try {
        return parseInt(localStorage.getItem(INSIGHT_STORAGE_KEY) || '0', 10) || 0;
    } catch {
        return 0;
    }
}

function isSecretsMuted() {
    try {
        return localStorage.getItem(SECRETS_MUTED_KEY) === '1';
    } catch {
        return false;
    }
}

function setSecretsMuted(muted) {
    try {
        localStorage.setItem(SECRETS_MUTED_KEY, muted ? '1' : '0');
    } catch {
        // Ignore storage errors
    }
    if (muted) {
        document.getElementById('amygdala-lurker')?.remove();
        document.getElementById('badge-outpost-31')?.remove();
        document.getElementById('badge-cuda-oom')?.remove();
        document.getElementById('outpost31-card')?.remove();
        document.querySelector('.nav-ask-third-eye')?.remove();
        document.querySelectorAll('[data-real-text]').forEach(el => {
            el.textContent = el.dataset.realText;
            delete el.dataset.realText;
        });
        setVault76Mode(false);
    } else {
        applyInsightEffects(getInsight());
        renderUnlockBadges();
    }
    updateMuteButton();
}

function updateMuteButton() {
    const btn = document.getElementById('toggle-secrets-effects');
    if (btn) {
        btn.textContent = isSecretsMuted() ? 'Enable effects' : 'Disable effects';
    }
}

function applyInsightEffects(insight) {
    if (insight >= INSIGHT_THRESHOLD) {
        window.unlockAchievement('grant-us-eyes');
    }
    if (isSecretsMuted()) return;
    if (insight >= INSIGHT_THIRD_EYE_THRESHOLD) {
        grantThirdEye();
    }
    if (insight >= INSIGHT_THRESHOLD) {
        revealAmygdala();
    }
    if (insight >= INSIGHT_PALEBLOOD_THRESHOLD) {
        awakenPaleblood();
    }
}

function addInsight(amount, showNotice = false) {
    const next = getInsight() + amount;
    try {
        localStorage.setItem(INSIGHT_STORAGE_KEY, String(next));
    } catch {
        // Ignore storage errors
    }
    if (showNotice) {
        showBanner(
            next >= INSIGHT_THRESHOLD
                ? `👁️ Insight +${amount} (${next}). Something clings to the corners.`
                : `👁️ Insight +${amount} (${next}/${INSIGHT_THRESHOLD})`
        );
    }
    renderAchievementUI();
    applyInsightEffects(next);
    return next;
}

function grantThirdEye() {
    const svg = document.querySelector('.nav-ask svg');
    if (!svg || svg.querySelector('.nav-ask-third-eye')) return;
    const eye = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    eye.setAttribute('class', 'nav-ask-eye nav-ask-third-eye');
    eye.setAttribute('x', '5');
    eye.setAttribute('y', '1');
    eye.setAttribute('width', '1');
    eye.setAttribute('height', '1');
    svg.appendChild(eye);
}

function awakenPaleblood() {
    const moonCaption = document.querySelector('[data-halftone-caption="moon"]');
    if (moonCaption && !moonCaption.dataset.paleblood) {
        moonCaption.dataset.paleblood = '1';
        moonCaption.textContent = 'Paleblood Moon · Behold! A Paleblood sky!';
    }

    const smallprint = document.querySelector('.footer-smallprint > span:first-child');
    if (smallprint && !smallprint.dataset.paleblood) {
        smallprint.dataset.paleblood = '1';
        const originalHTML = smallprint.innerHTML;
        smallprint.addEventListener('mouseenter', () => {
            smallprint.textContent = 'Fear the old blood.';
        });
        smallprint.addEventListener('mouseleave', () => {
            smallprint.innerHTML = originalHTML;
        });
    }
}

function revealAmygdala() {
    if (document.getElementById('amygdala-lurker')) return;
    const el = document.createElement('div');
    el.id = 'amygdala-lurker';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = [
        'position: fixed',
        'top: 0',
        'right: 0',
        'width: clamp(320px, 42vw, 560px)',
        'pointer-events: none',
        'z-index: 1',
        'opacity: 0',
        'transform-origin: top right',
        'transition: opacity 1.4s ease'
    ].join(';');

    el.innerHTML = `
      <div class="amygdala-layer amygdala-body">
        <img src="/static/img/amygdala-day.png" alt="" class="dark:hidden w-full h-auto select-none" decoding="async">
        <img src="/static/img/amygdala-night.png" alt="" class="hidden dark:block w-full h-auto select-none" decoding="async">
      </div>
      <div class="amygdala-layer amygdala-arms-left">
        <img src="/static/img/amygdala-day.png" alt="" class="dark:hidden w-full h-auto select-none" decoding="async">
        <img src="/static/img/amygdala-night.png" alt="" class="hidden dark:block w-full h-auto select-none" decoding="async">
      </div>
      <div class="amygdala-layer amygdala-arms-right">
        <img src="/static/img/amygdala-day.png" alt="" class="dark:hidden w-full h-auto select-none" decoding="async">
        <img src="/static/img/amygdala-night.png" alt="" class="hidden dark:block w-full h-auto select-none" decoding="async">
      </div>
    `;
    document.body.appendChild(el);
    requestAnimationFrame(() => {
        el.style.opacity = '0.16';
    });
}

function setVault76Mode(enabled) {
    try {
        localStorage.setItem(VAULT76_MODE_KEY, enabled ? '1' : '0');
    } catch {
        // Ignore storage errors
    }
    document.documentElement.classList.toggle('vault-76-mode', enabled);

    let pill = document.getElementById('vault76-exit-pill');
    if (enabled) {
        if (!pill) {
            pill = document.createElement('button');
            pill.id = 'vault76-exit-pill';
            pill.type = 'button';
            pill.textContent = 'VAULT 76 CRT · exit';
            pill.className = 'footer-shortcuts-button';
            pill.style.cssText = 'position: fixed; bottom: 1rem; left: 1rem; z-index: 9997; background: var(--bg-paper, #f4f3ee);';
            pill.addEventListener('click', () => setVault76Mode(false));
            document.body.appendChild(pill);
        }
    } else if (pill) {
        pill.remove();
    }
}

window.toggleVault76Mode = function toggleVault76Mode(forceState) {
    const isActive = document.documentElement.classList.contains('vault-76-mode');
    const next = typeof forceState === 'boolean' ? forceState : !isActive;
    setVault76Mode(next);
    if (next) {
        window.unlockAchievement('vault-76');
    }
    return next;
};

function renderUnlockBadges() {
    if (isSecretsMuted()) return;
    const unlocked = getUnlockedAchievements();
    const smallprint = document.querySelector('.footer-smallprint > span:first-child');
    if (!smallprint) return;

    const addBadge = (id, text) => {
        if (document.getElementById(id)) return;
        const badge = document.createElement('span');
        badge.id = id;
        badge.style.cssText = 'margin-left: 0.45rem; font-family: var(--font-mono, monospace); font-size: 0.7rem; opacity: 0.72;';
        badge.textContent = `· ${text}`;
        smallprint.insertAdjacentElement('afterend', badge);
    };

    if (unlocked['outpost-31']) {
        addBadge('badge-outpost-31', 'petri_dish_04: assimilated');
        applyOutpost31Paranoia();
    }
    if (unlocked['cuda-oom']) {
        addBadge('badge-cuda-oom', 'rtx_4070: 11.9/12.0 GiB · kv_cache: evicted');
    }
}

function applyOutpost31Paranoia() {
    if (isSecretsMuted() || document.querySelector('[data-real-text]')) return;
    const candidates = Array.from(document.querySelectorAll('nav a[href], .footer-nav-link'))
        .filter(a => a.textContent.trim().length > 2 && !a.querySelector('svg'));
    if (candidates.length === 0) return;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    pick.dataset.realText = pick.textContent;
    pick.textContent = 'Totally Human';
    pick.addEventListener('mouseenter', () => {
        if (pick.dataset.realText) {
            pick.textContent = pick.dataset.realText;
            delete pick.dataset.realText;
        }
    }, { once: true });
}

let secretsBannerTimer = null;
function showBanner(text, duration = 2600) {
    if (isSecretsMuted()) return document.createElement('div');
    const isDark = document.documentElement.classList.contains('dark');
    let msg = document.getElementById('secrets-banner');
    if (!msg) {
        msg = document.createElement('div');
        msg.id = 'secrets-banner';
        msg.style.cssText = [
            'position: fixed',
            'top: 4rem',
            'left: 50%',
            'transform: translateX(-50%)',
            'z-index: 9998',
            'padding: 0.65rem 1.15rem',
            'border: 1px solid var(--accent-color)',
            'border-radius: 0.16rem',
            `background: ${isDark ? '#18181b' : '#f4f3ee'}`,
            `color: ${isDark ? '#f4f4f5' : '#18181b'}`,
            'font-family: var(--font-mono, monospace)',
            'font-size: 0.8rem',
            'font-weight: 600',
            'box-shadow: 0 4px 18px rgba(0, 0, 0, 0.18)',
            'white-space: nowrap',
            'transition: opacity 200ms ease'
        ].join(';');
        document.body.appendChild(msg);
    }
    msg.style.opacity = '1';
    msg.textContent = text;
    clearTimeout(secretsBannerTimer);
    secretsBannerTimer = setTimeout(() => {
        msg.style.opacity = '0';
        setTimeout(() => msg.remove(), 220);
    }, duration);
    return msg;
}

function renderAchievementUI() {
    const unlocked = getUnlockedAchievements();
    const count = Object.keys(ACHIEVEMENT_META).filter(id => Boolean(unlocked[id])).length;
    const insight = getInsight();

    const footerInsight = document.getElementById('footer-insight-count');
    if (footerInsight) {
        footerInsight.textContent = String(insight);
    }

    const colophonInsight = document.getElementById('colophon-insight-count');
    if (colophonInsight) {
        colophonInsight.textContent = String(insight);
    }

    const footerCount = document.getElementById('footer-achievements-count');
    if (footerCount) {
        footerCount.textContent = `${count}/${TOTAL_ACHIEVEMENTS}`;
    }

    const ledgerProgress = document.getElementById('achievements-progress');
    if (ledgerProgress) {
        ledgerProgress.textContent = `${count} / ${TOTAL_ACHIEVEMENTS} unlocked`;
    }

    const rows = document.querySelectorAll('[data-achievement-id]');
    rows.forEach(row => {
        const id = row.getAttribute('data-achievement-id');
        const statusEl = row.querySelector('[data-achievement-status]');
        const isUnlocked = Boolean(unlocked[id]);
        row.classList.toggle('opacity-60', !isUnlocked);
        if (statusEl) {
            statusEl.textContent = isUnlocked ? 'Unlocked' : 'Locked';
            statusEl.style.color = isUnlocked ? 'var(--accent-color)' : '';
        }
        if (row.getAttribute('data-achievement-hidden') === 'true') {
            const nameEl = row.querySelector('[data-achievement-name]');
            const descEl = row.querySelector('[data-achievement-desc]');
            if (nameEl) {
                nameEl.textContent = isUnlocked ? (row.getAttribute('data-achievement-title') || ACHIEVEMENT_META[id]) : 'Hidden achievement';
            }
            if (descEl) {
                descEl.textContent = isUnlocked ? (row.getAttribute('data-achievement-hint') || '') : 'Details hidden until unlocked.';
            }
        }
    });

    renderUnlockBadges();
}

function showAchievementToast(title) {
    if (isSecretsMuted()) return;
    const isDark = document.documentElement.classList.contains('dark');
    const toast = document.createElement('div');
    toast.setAttribute('role', 'status');
    toast.style.cssText = [
        'position: fixed',
        'bottom: 1.25rem',
        'right: 1.25rem',
        'z-index: 9999',
        'padding: 0.75rem 1rem',
        'border: 1px solid var(--accent-color)',
        'border-radius: 0.16rem',
        `background: ${isDark ? '#18181b' : '#f4f3ee'}`,
        `color: ${isDark ? '#f4f4f5' : '#18181b'}`,
        'font-family: var(--font-mono, monospace)',
        'font-size: 0.78rem',
        'line-height: 1.4',
        'box-shadow: 0 4px 16px rgba(0, 0, 0, 0.14)',
        'animation: slideIn 0.25s ease-out',
        'max-width: 18rem'
    ].join(';');

    const kicker = document.createElement('div');
    kicker.textContent = 'Achievement Unlocked';
    kicker.style.cssText = 'font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent-color); font-weight: 700;';

    const name = document.createElement('div');
    name.textContent = title;
    name.style.cssText = 'font-weight: 600; margin-top: 0.15rem;';

    toast.appendChild(kicker);
    toast.appendChild(name);
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.25s ease-in forwards';
        setTimeout(() => toast.remove(), 260);
    }, 3200);
}

window.unlockAchievement = function unlockAchievement(id) {
    if (!ACHIEVEMENT_META[id]) return false;
    const unlocked = getUnlockedAchievements();
    if (unlocked[id]) return false;

    unlocked[id] = Date.now();
    saveUnlockedAchievements(unlocked);
    renderAchievementUI();
    showAchievementToast(ACHIEVEMENT_META[id]);

    if (id !== 'completionist' && BASE_ACHIEVEMENT_IDS.every(baseId => Boolean(unlocked[baseId]))) {
        setTimeout(() => window.unlockAchievement('completionist'), 650);
    }
    return true;
};

document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;

    // Passive Insight from exploring unique pages across the site
    if (path) {
        try {
            const seen = JSON.parse(localStorage.getItem(INSIGHT_SEEN_KEY) || '[]');
            if (Array.isArray(seen) && !seen.includes(path)) {
                seen.push(path);
                localStorage.setItem(INSIGHT_SEEN_KEY, JSON.stringify(seen));
                addInsight(1, false);
            }
        } catch {
            // Ignore storage errors
        }
    }

    // Vault 76 treasure hunt: visiting the Vault 76 post activates Pip-Boy CRT mode
    if (path.includes('vault-76-my-obsidian-vault-structure')) {
        const unlocked = getUnlockedAchievements();
        if (!unlocked['vault-76']) {
            window.toggleVault76Mode(true);
            showBanner('☢️ Vault 76 Overseer terminal online.', 3200);
        }
    }

    try {
        if (!isSecretsMuted() && localStorage.getItem(VAULT76_MODE_KEY) === '1') {
            setVault76Mode(true);
        }
    } catch {
        // Ignore storage errors
    }

    const muteBtn = document.getElementById('toggle-secrets-effects');
    if (muteBtn) {
        muteBtn.addEventListener('click', () => setSecretsMuted(!isSecretsMuted()));
        updateMuteButton();
    }

    applyInsightEffects(getInsight());
    renderAchievementUI();

    const unlocked = getUnlockedAchievements();
    if (!unlocked['completionist'] && BASE_ACHIEVEMENT_IDS.every(id => Boolean(unlocked[id]))) {
        window.unlockAchievement('completionist');
    }
});

// Easter Egg 1: Konami Code (↑↑↓↓←→←→BA)
(() => {
    const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let konamiIndex = 0;

    document.addEventListener('keydown', (e) => {
        const expectedKey = konamiCode[konamiIndex];
        const actualKey = e.key;

        if (actualKey === expectedKey || actualKey.toLowerCase() === expectedKey.toLowerCase()) {
            // B is also the "go to Writing" shortcut (site.js). Mid-code, it belongs to the Konami code.
            if (konamiIndex === 8) e.preventDefault();
            konamiIndex++;
            if (konamiIndex === konamiCode.length) {
                triggerKonamiEasterEgg();
                konamiIndex = 0;
            }
        } else {
            konamiIndex = actualKey === konamiCode[0] ? 1 : 0;
        }
    }, true);

    function triggerKonamiEasterEgg() {
        window.unlockAchievement('konami');

        const icons = ['star', 'heart', 'zap', 'award', 'sparkles', 'gift', 'coffee', 'music'];
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                createFloatingIcon(icons[Math.floor(Math.random() * icons.length)]);
            }, i * 100);
        }

        const msg = document.createElement('div');
        msg.innerHTML = `
      <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                  background: rgba(251, 191, 36, 0.95); color: black; padding: 2rem 3rem; 
                  border-radius: 0.25rem; font-size: 2rem; font-weight: bold; z-index: 9999;
                  box-shadow: 0 10px 40px rgba(0,0,0,0.3); ${window.matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : 'animation: bounce 0.5s;'}">
        🎉 You found the Konami Code! 🎮
      </div>
    `;
        document.body.appendChild(msg);
        setTimeout(() => msg.remove(), 3000);
    }

    function createFloatingIcon(iconName) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const icon = document.createElement('div');
        const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-${iconName}">
      ${getIconPath(iconName)}
    </svg>`;

        icon.innerHTML = svgIcon;
        icon.style.position = 'fixed';
        icon.style.left = Math.random() * window.innerWidth + 'px';
        icon.style.top = '-50px';
        icon.style.fontSize = (Math.random() * 20 + 20) + 'px';
        icon.style.color = getRandomColor();
        icon.style.zIndex = '9999';
        icon.style.pointerEvents = 'none';
        icon.style.animation = `float ${Math.random() * 3 + 3}s ease-in`;

        document.body.appendChild(icon);
        setTimeout(() => icon.remove(), 6000);
    }

    function getIconPath(name) {
        const paths = {
            'star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>',
            'heart': '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>',
            'zap': '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
            'award': '<circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>',
            'gift': '<polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>',
            'coffee': '<path d="M18 8h1a4 4 0 0 1 0 8h-1"></path><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path><line x1="6" y1="1" x2="6" y2="4"></line><line x1="10" y1="1" x2="10" y2="4"></line><line x1="14" y1="1" x2="14" y2="4"></line>',
            'music': '<path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle>',
            'sparkles': '<path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path>'
        };
        return paths[name] || paths['star'];
    }

    function getRandomColor() {
        const colors = ['#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6', '#10b981', '#ef4444', '#06b6d4'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
})();

// Easter Egg 2: Grant Us Eyes (Double-Click Site Title or explore unique pages for Insight)
(() => {
    document.addEventListener('DOMContentLoaded', () => {
        const siteTitles = document.querySelectorAll('nav a[href="/"]');

        siteTitles.forEach(titleLink => {
            let clickTimer = null;

            titleLink.addEventListener('click', (e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();

                if (clickTimer !== null) {
                    clearTimeout(clickTimer);
                    clickTimer = null;
                    titleLink.style.transition = 'transform 160ms ease';
                    titleLink.style.transform = 'scale(1.12) rotate(-2deg)';
                    setTimeout(() => {
                        titleLink.style.transform = '';
                    }, 220);
                    addInsight(1, true);
                } else {
                    const targetHref = titleLink.getAttribute('href');
                    clickTimer = setTimeout(() => {
                        clickTimer = null;
                        if (window.location.pathname !== targetHref) {
                            window.location.href = targetHref;
                        }
                    }, 230);
                }
            });
        });
    });
})();

// Easter Egg 3: Outpost 31 Blood Test (click "The Thing (1982)" on /about/ or /bloodtest in /ask/)
window.runOutpost31Test = function runOutpost31Test() {
    if (isSecretsMuted()) return;
    document.getElementById('outpost31-card')?.remove();

    const isDark = document.documentElement.classList.contains('dark');
    const card = document.createElement('div');
    card.id = 'outpost31-card';
    card.setAttribute('role', 'status');
    card.style.cssText = [
        'position: fixed',
        'bottom: 1.25rem',
        'left: 1.25rem',
        'z-index: 9998',
        'width: 19rem',
        'padding: 0.85rem 1rem',
        'border: 1px solid var(--accent-color)',
        'border-radius: 0.16rem',
        `background: ${isDark ? '#18181b' : '#f4f3ee'}`,
        `color: ${isDark ? '#f4f4f5' : '#18181b'}`,
        'font-family: var(--font-mono, monospace)',
        'font-size: 0.74rem',
        'line-height: 1.55',
        'box-shadow: 0 6px 24px rgba(0, 0, 0, 0.22)'
    ].join(';');

    const title = document.createElement('div');
    title.textContent = 'OUTPOST 31 · BLOOD SERUM TEST';
    title.style.cssText = 'font-size: 0.66rem; letter-spacing: 0.08em; color: var(--accent-color); font-weight: 700; margin-bottom: 0.35rem;';
    card.appendChild(title);

    const log = document.createElement('div');
    card.appendChild(log);
    document.body.appendChild(card);

    const addLine = (text, highlight = false) => {
        const line = document.createElement('div');
        line.textContent = text;
        if (highlight) {
            line.style.cssText = 'color: #ef4444; font-weight: 700; margin-top: 0.2rem;';
        }
        log.appendChild(line);
    };

    addLine('heating copper wire...');
    setTimeout(() => addLine('agentcart: [clear]'), 550);
    setTimeout(() => addLine('colophon: [clear]'), 1100);
    setTimeout(() => {
        addLine('sample_04: CONTAMINATED: NOT HUMAN.', true);
        document.body.classList.add('outpost31-shake');
        setTimeout(() => document.body.classList.remove('outpost31-shake'), 420);
        window.unlockAchievement('outpost-31');
    }, 1750);
    setTimeout(() => card.remove(), 5500);
};

(() => {
    document.addEventListener('DOMContentLoaded', () => {
        const trigger = document.getElementById('outpost31-trigger');
        if (trigger) {
            trigger.addEventListener('click', () => window.runOutpost31Test());
        }
    });
})();

// Easter Egg 4: 12GB VRAM Miracle (flip dark mode 10x rapidly via #toggleDarkMode or D key)
(() => {
    let flips = 0;
    let resetTimer = null;

    function registerFlip() {
        flips++;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
            flips = 0;
        }, 4000);

        const vram = Math.min(12.0, flips * 1.2).toFixed(1);
        if (flips < 10) {
            const note = flips >= 8 ? ' · tight fit...' : flips >= 5 ? ' · loading weights...' : '';
            showBanner(`VRAM: ${vram} / 12.0 GiB${note}`, 1800);
        } else {
            flips = 0;
            clearTimeout(resetTimer);
            showBanner('⚠️ CUDA out of memory (12.00 GiB). KV cache evicted.', 3600);
            window.unlockAchievement('cuda-oom');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        const themeToggle = document.getElementById('toggleDarkMode');
        if (themeToggle) {
            themeToggle.addEventListener('click', registerFlip);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
        const target = e.target;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
            return;
        }
        if (e.key === 'd' || e.key === 'D') {
            registerFlip();
        }
    });
})();

// Add CSS animations & Vault 76 CRT styles for Easter Eggs
const style = document.createElement('style');
style.textContent = `
  .nav-ask-third-eye {
    opacity: 0;
    transition: opacity 180ms ease;
  }
  .nav-ask:hover .nav-ask-third-eye {
    opacity: 1;
  }
  html.vault-76-mode {
    --accent-color: #15803d;
  }
  html.dark.vault-76-mode {
    --accent-color: #22c55e;
    --accent-solid: #15803d;
  }
  html.vault-76-mode body::after {
    content: '';
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 9996;
    background: repeating-linear-gradient(
      to bottom,
      rgba(22, 163, 74, 0.04) 0px,
      rgba(22, 163, 74, 0.04) 1px,
      transparent 1px,
      transparent 3px
    );
  }
  .amygdala-layer {
    position: absolute;
    inset: 0;
  }
  .amygdala-layer:first-child {
    position: relative;
  }
  .amygdala-body {
    clip-path: polygon(34% 0%, 100% 0%, 100% 45%, 64% 58%, 34% 58%);
  }
  .amygdala-arms-left {
    clip-path: polygon(0% 0%, 40% 0%, 34% 58%, 36% 100%, 0% 100%);
  }
  .amygdala-arms-right {
    clip-path: polygon(63% 42%, 100% 42%, 100% 100%, 48% 100%, 48% 62%);
  }
  @keyframes amygdala-breathe {
    0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
    50% { transform: translate3d(-2px, 4px, 0) scale(1.012); }
  }
  @keyframes amygdala-reach-left {
    0%, 100% { transform: rotate(0deg) translate3d(0, 0, 0); }
    45% { transform: rotate(-2.4deg) translate3d(-3px, 4px, 0); }
    75% { transform: rotate(1.2deg) translate3d(1px, -2px, 0); }
  }
  @keyframes amygdala-reach-right {
    0%, 100% { transform: rotate(0deg) translate3d(0, 0, 0); }
    40% { transform: rotate(2.2deg) translate3d(-2px, 5px, 0); }
    80% { transform: rotate(-1.4deg) translate3d(2px, -1px, 0); }
  }
  @media (prefers-reduced-motion: no-preference) {
    .amygdala-body {
      transform-origin: top right;
      animation: amygdala-breathe 9s ease-in-out infinite;
    }
    .amygdala-arms-left {
      transform-origin: 40% 22%;
      animation: amygdala-reach-left 7.5s ease-in-out infinite;
    }
    .amygdala-arms-right {
      transform-origin: 76% 32%;
      animation: amygdala-reach-right 10.5s ease-in-out infinite;
    }
  }
  @keyframes float {
    0% { transform: translateY(-50px) rotate(0deg); opacity: 1; }
    100% { transform: translateY(100vh) rotate(360deg); opacity: 0; }
  }
  @keyframes bounce {
    0%, 100% { transform: translate(-50%, -50%) scale(1); }
    50% { transform: translate(-50%, -50%) scale(1.1); }
  }
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
  @keyframes outpost31-shake {
    0%, 100% { transform: translate3d(0, 0, 0); }
    20% { transform: translate3d(-4px, 2px, 0); }
    40% { transform: translate3d(4px, -2px, 0); }
    60% { transform: translate3d(-3px, -1px, 0); }
    80% { transform: translate3d(3px, 1px, 0); }
  }
  .outpost31-shake {
    animation: outpost31-shake 0.36s ease-in-out;
  }
  @media (prefers-reduced-motion: reduce) {
    .outpost31-shake { animation: none; }
  }
`;
document.head.appendChild(style);
