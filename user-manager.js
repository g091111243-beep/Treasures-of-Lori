/**
 * User Manager System
 * Handles user registration and game progress tracking.
 * All data stored locally - no external database.
 */
class UserManager {
    static STORAGE_KEY_USER = 'lori_treasure_user';
    static STORAGE_KEY_ALL_USERS = 'lori_treasure_all_users';

    constructor() {
        this.currentUser = this.loadUser();
        this.allUsers = this.loadAllUsers();
        this.isAdmin = new URLSearchParams(window.location.search).get('admin') === 'true';
        this.init();
    }

    init() {
        this.checkDataPurge();
        this.syncOldWins();
        const isIndex = window.location.pathname.endsWith('index.html')
            || window.location.pathname.endsWith('/')
            || window.location.pathname === '';

        if (isIndex) {
            this.renderDashboard();
            if (!this.currentUser && !this.isAdmin) {
                this.showRegistrationModal();
            } else {
                this.updateWelcomeMessage();
            }
        }
    }

    checkDataPurge() {
        if (localStorage.getItem('lori_v2_purged') !== 'true') {
            localStorage.clear();
            localStorage.setItem('lori_v2_purged', 'true');
            console.log('One-time system purge executed.');
            this.currentUser = null;
            this.allUsers = [];
        }
    }

    syncOldWins() {
        if (!this.currentUser) return;
        const games = ['lori', 'church', 'dendro', 'museum'];
        let updated = false;
        games.forEach(gameId => {
            if (localStorage.getItem(`${gameId}_solved`) === 'true') {
                if (!this.currentUser.gamesWon.includes(gameId)) {
                    this.currentUser.gamesWon.push(gameId);
                    updated = true;
                }
            }
        });
        if (updated) {
            this.currentUser.wins = this.currentUser.gamesWon.length;
            this.saveUser(this.currentUser);
        }
    }

    loadUser() {
        const user = localStorage.getItem(UserManager.STORAGE_KEY_USER);
        return user ? JSON.parse(user) : null;
    }

    loadAllUsers() {
        const users = localStorage.getItem(UserManager.STORAGE_KEY_ALL_USERS);
        return users ? JSON.parse(users) : [];
    }

    saveUser(user) {
        localStorage.setItem(UserManager.STORAGE_KEY_USER, JSON.stringify(user));
        const index = this.allUsers.findIndex(u => u.id === user.id);
        if (index !== -1) {
            this.allUsers[index] = user;
        } else {
            this.allUsers.push(user);
        }
        localStorage.setItem(UserManager.STORAGE_KEY_ALL_USERS, JSON.stringify(this.allUsers));
    }

    register(name, lastname, age) {
        if (!name || !lastname || !age) return;

        // Check if user already exists (by name and lastname)
        const existingUser = this.allUsers.find(u =>
            u.name.toLowerCase() === name.trim().toLowerCase() &&
            u.lastname.toLowerCase() === lastname.trim().toLowerCase()
        );

        if (existingUser) {
            this.currentUser = existingUser;
            this.currentUser.age = parseInt(age);
            this.saveUser(this.currentUser);
        } else {
            const newUser = {
                id: Date.now().toString(),
                name: name.trim(),
                lastname: lastname.trim(),
                age: parseInt(age),
                wins: 0,
                gamesWon: []
            };
            this.currentUser = newUser;
            this.saveUser(newUser);
        }

        this.hideRegistrationModal();
        this.syncOldWins();
        this.renderDashboard();
        this.updateWelcomeMessage();
    }

    recordWin(gameId) {
        if (!this.currentUser) return;
        if (!this.currentUser.gamesWon.includes(gameId)) {
            this.currentUser.gamesWon.push(gameId);
            this.currentUser.wins = this.currentUser.gamesWon.length;
            this.saveUser(this.currentUser);
            console.log(`Win recorded for game: ${gameId}. Total: ${this.currentUser.wins}/4`);
        }
    }

    deleteUser(userId) {
        if (!this.isAdmin) return;
        if (confirm('Վստա՞հ եք, որ ուզում եք ջնջել այս մասնակցին:')) {
            this.allUsers = this.allUsers.filter(u => u.id !== userId);
            localStorage.setItem(UserManager.STORAGE_KEY_ALL_USERS, JSON.stringify(this.allUsers));
            if (this.currentUser && this.currentUser.id === userId) {
                this.logout();
            } else {
                this.renderDashboard();
            }
        }
    }

    logout() {
        if (confirm('Վստա՞հ եք, որ ուզում եք դուրս գալ:')) {
            localStorage.clear();
            localStorage.setItem('lori_v2_purged', 'true'); // Keep this flag so we don't purge again instantly
            this.currentUser = null;
            location.href = 'index.html'; // Force redirect to index and reload
        }
    }

    clearAllData() {
        if (!this.isAdmin) return;
        if (confirm('Վստա՞հ եք, որ ուզում եք ջնջել ԲՈԼՈՐ տվյալները:')) {
            localStorage.clear();
            localStorage.setItem('lori_v2_purged', 'true');
            window.location.reload();
        }
    }

    showRegistrationModal() {
        const modal = document.getElementById('registration-modal');
        if (modal) modal.style.display = 'flex';
    }

    hideRegistrationModal() {
        const modal = document.getElementById('registration-modal');
        if (modal) modal.style.display = 'none';
    }

    updateWelcomeMessage() {
        const welcomeEl = document.getElementById('user-welcome');
        if (welcomeEl && this.currentUser) {
            const progress = `${this.currentUser.wins}/4`;
            welcomeEl.innerHTML = `
                <span class="welcome-name">👋 ${this.currentUser.name} ${this.currentUser.lastname}</span>
                <span class="welcome-progress">${progress} ✅</span>
                <button onclick="userManager.logout()" class="logout-btn" title="Դուրս գալ">🚪</button>
            `;
        }
    }

    renderDashboard() {
        this.currentUser = this.loadUser();
        this.allUsers = this.loadAllUsers();

        const dashboard = document.getElementById('leaderboard-body');
        const championsContainer = document.getElementById('champions-container');
        const sectionTitle = document.querySelector('.section-title');

        if (!dashboard || championsContainer === null) return;

        const sortedUsers = [...this.allUsers].sort((a, b) => b.wins - a.wins);

        if (sectionTitle) {
            sectionTitle.childNodes[0].textContent = 'Մասնակիցների Առաջընթաց ';
        }
        const participantsLabel = document.getElementById('participants-label');
        if (participantsLabel) {
            participantsLabel.innerHTML = `👥 ${this.allUsers.length}`;
        }

        // Render ALL participants table (sorted by wins, no cap)
        dashboard.innerHTML = '';
        let rank = 1;

        sortedUsers.forEach(user => {
            const isCurrentUser = this.currentUser && user.id === this.currentUser.id;
            const progressPct = (user.wins / 4) * 100;

            // Pick color class based on wins
            const colorClass = user.wins === 4 ? 'progress-100'
                             : user.wins === 3 ? 'progress-75'
                             : user.wins === 2 ? 'progress-50'
                             : user.wins === 1 ? 'progress-25'
                             : 'progress-0';

            const row = document.createElement('tr');
            if (isCurrentUser) row.classList.add('current-user-row');

            row.innerHTML = `
                <td class="rank-cell">${rank}</td>
                <td class="name-cell">
                    ${user.name} ${user.lastname}
                    ${isCurrentUser ? '<span class="you-tag">(Դու)</span>' : ''}
                    ${this.isAdmin ? `<button onclick="userManager.deleteUser('${user.id}')" class="delete-btn">🗑️</button>` : ''}
                </td>
                <td class="progress-cell">
                    <div class="progress-bar-wrap ${colorClass}">
                        <div class="progress-bar-fill" style="width:${progressPct}%"></div>
                    </div>
                    <span class="progress-text">${user.wins}/4</span>
                </td>
            `;
            dashboard.appendChild(row);
            rank++;
        });
        // Render Champions section — only show if there are winners (no placeholder text)
        championsContainer.innerHTML = '';
        const champions = sortedUsers.filter(user => user.wins === 4);

        if (champions.length > 0) {
            champions.forEach(user => {
                const isCurrentUser = this.currentUser && user.id === this.currentUser.id;
                const card = document.createElement('div');
                card.className = 'champion-card' + (isCurrentUser ? ' is-me' : '');
                card.innerHTML = `
                    <div class="champion-icon">🏆</div>
                    <div>
                        <div class="champion-name">
                            ${user.name} ${user.lastname}
                            ${isCurrentUser ? '<span class="you-tag">(Դու)</span>' : ''}
                            ${this.isAdmin ? `<button onclick="userManager.deleteUser('${user.id}')" class="delete-btn">🗑️</button>` : ''}
                        </div>
                        <div class="champion-status">Լոռվա Գանձերի Պահապան ✦</div>
                    </div>
                `;
                championsContainer.appendChild(card);
            });
        }

        // Admin clear button
        if (this.isAdmin) {
            const existingBtn = document.getElementById('admin-clear-btn');
            if (existingBtn) existingBtn.remove();

            const clearBtnContainer = document.createElement('div');
            clearBtnContainer.id = 'admin-clear-btn';
            clearBtnContainer.style.cssText = 'text-align:center; margin-top:20px; width:100%;';
            clearBtnContainer.innerHTML = `
                <button onclick="userManager.clearAllData()" class="btn btn-secondary" style="border-color:#ff4d4d; color:#ff4d4d;">
                    ⚠️ Ջնջել բոլոր տվյալները (Reset)
                </button>
            `;
            const dashboardGrid = document.querySelector('.dashboard-grid');
            if (dashboardGrid) dashboardGrid.after(clearBtnContainer);
        }
    }
}

const userManager = new UserManager();
window.userManager = userManager;
