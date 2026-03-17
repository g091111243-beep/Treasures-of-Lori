/* ============================================================
   ACHIEVEMENT SYSTEM — Լոռվա Գանձերը
   Manages badges, toasts, and sounds for game completions
   ============================================================ */

class AchievementManager {

    static BADGES = [
        {
            id: 'first_step',
            icon: '🗺️',
            name: 'Առաջին Քայլ',
            desc: 'Ավարտեցիր 1 խաղ',
            condition: (wins) => wins >= 1
        },
        {
            id: 'explorer',
            icon: '🔍',
            name: 'Հետախույզ',
            desc: 'Ավարտեցիր 2 խաղ',
            condition: (wins) => wins >= 2
        },
        {
            id: 'guardian',
            icon: '⚔️',
            name: 'Պահապան',
            desc: 'Ավարտեցիր 3 խաղ',
            condition: (wins) => wins >= 3
        },
        {
            id: 'legend',
            icon: '👑',
            name: 'Լոռու Լեգենդ',
            desc: 'Ավարտեցիր բոլոր 4 խաղը',
            condition: (wins) => wins >= 4
        },
    ];

    static getEarned(userId) {
        const key = `achievements_${userId}`;
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
    }

    static saveEarned(userId, earned) {
        localStorage.setItem(`achievements_${userId}`, JSON.stringify(earned));
    }

    static checkAndAward(userId, wins, extraData = {}) {
        if (!userId) return;
        const earned = this.getEarned(userId);
        const newlyEarned = [];

        for (const badge of this.BADGES) {
            if (!earned.includes(badge.id) && badge.condition(wins, extraData)) {
                earned.push(badge.id);
                newlyEarned.push(badge);
            }
        }

        if (newlyEarned.length > 0) {
            this.saveEarned(userId, earned);
            // Show toasts one after another with delay
            newlyEarned.forEach((badge, i) => {
                setTimeout(() => {
                    this.showToast(badge);
                    this.playAchievementSound();
                }, i * 1800);
            });
        }

        return newlyEarned;
    }

    static showToast(badge) {
        // Remove existing toast
        const existing = document.getElementById('achievement-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'achievement-toast';
        toast.className = 'achievement-toast';
        toast.innerHTML = `
            <div class="achievement-toast-glow"></div>
            <div class="achievement-toast-icon">${badge.icon}</div>
            <div class="achievement-toast-body">
                <div class="achievement-toast-label">🏅 Badge Unlocked!</div>
                <div class="achievement-toast-name">${badge.name}</div>
                <div class="achievement-toast-desc">${badge.desc}</div>
            </div>
        `;
        document.body.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            requestAnimationFrame(() => toast.classList.add('achievement-toast--visible'));
        });

        // Auto-dismiss after 4s
        setTimeout(() => {
            toast.classList.remove('achievement-toast--visible');
            setTimeout(() => toast.remove(), 600);
        }, 4000);
    }

    static playAchievementSound() {
        if (window.soundManager) {
            window.soundManager.playAchievement();
        }
    }

    /**
     * Render badge grid into a container element
     */
    static renderBadges(userId, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const earned = this.getEarned(userId);
        container.innerHTML = '';

        const grid = document.createElement('div');
        grid.className = 'badge-grid';

        for (const badge of this.BADGES) {
            const isEarned = earned.includes(badge.id);
            const item = document.createElement('div');
            item.className = 'badge-item' + (isEarned ? ' badge-item--earned' : ' badge-item--locked');
            item.innerHTML = `
                <div class="badge-icon">${isEarned ? badge.icon : '🔒'}</div>
                <div class="badge-name">${badge.name}</div>
                <div class="badge-desc">${badge.desc}</div>
            `;
            grid.appendChild(item);
        }

        container.appendChild(grid);
    }
}

window.AchievementManager = AchievementManager;
