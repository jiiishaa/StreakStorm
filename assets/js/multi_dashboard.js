// assets/js/multi_dashboard.js

let globalData = {};

// NOTE: Initialization is now triggered by app.js (refreshDashboardState) when entering the Dashboard view.


function initMultiDashboard() {
    fetchStatus();
    fetchDailyGoals();
}

async function fetchStatus() {
    try {
        const data = await apiCall('game/multi_status.php');

        if (data.status === 'success') {
            const d = data.data;
            document.getElementById('currentXp').innerText = d.total_xp;
            document.getElementById('nextLevelXp').innerText = d.xp_to_next_level;
            document.getElementById('userLevel').innerText = d.current_level + ' Level';
            document.getElementById('levelIcon').innerText = d.current_level.charAt(0);
            document.getElementById('stormLevelName').innerText = d.storm_level.level;
            document.getElementById('stormIcon').innerText = d.storm_level.icon;

            const percent = Math.min(100, (d.total_xp / d.xp_to_next_level) * 100);
            document.getElementById('xpBar').style.width = percent + '%';

            checkBadges(d.global_highest_streak);
            fetchLeaderboard();
            fetchAnalytics();
            fetchChallenges();
        } else if (data.message === 'Unauthorized') {
            window.location.href = 'index.html';
        }
    } catch (e) { console.error(e); }
}

async function fetchDailyGoals() {
    try {
        const data = await apiCall('habits/daily.php');

        if (data.status === 'success') {
            renderHabits(data.goals);
            checkSmartReminders(data.goals);
        }
    } catch (e) { console.error(e); }
}

function renderHabits(goals) {
    const container = document.getElementById('categoriesContainer');
    if (!goals || goals.length === 0) {
        container.innerHTML = '<p class="text-secondary text-center p-4">No habits defined yet. Add a new habit above to start your streaks!</p>';
        return;
    }

    // Group by Category
    const grouped = {};
    goals.forEach(g => {
        if (!grouped[g.category_name]) grouped[g.category_name] = [];
        grouped[g.category_name].push(g);
    });

    let html = '';
    for (const [cat, list] of Object.entries(grouped)) {
        html += `<div class="category-block glass-card p-3 mb-3">
            <h4 class="text-electric-blue mb-2">${cat}</h4>
            <table class="habit-table w-100">
                <tbody>`;

        list.forEach(goal => {
            const isCompleted = goal.status === 'completed';
            const actionBtn = isCompleted
                ? `<button class="btn btn-secondary btn-sm" disabled>Completed</button>`
                : `<button class="btn btn-primary btn-sm pulse-glow" onclick="completeGoal(${goal.id})">Complete</button>
                   <button class="btn btn-secondary btn-sm" onclick="prepFocusMode('${goal.title}')">⏱ Focus</button>`;

            html += `<tr>
                <td style="width:50%; ${isCompleted ? 'text-decoration:line-through;color:gray;' : ''}">${goal.title}</td>
                <td style="width:20%;">${isCompleted ? 'Done ✔' : 'Pending ⏳'}</td>
                <td style="width:30%; text-align:right;">${actionBtn}</td>
            </tr>`;
        });

        html += `</tbody></table></div>`;
    }

    container.innerHTML = html;
}

async function completeGoal(goalId) {
    try {
        const data = await apiCall('habits/complete.php', 'POST', { goal_id: goalId });
        if (data.status === 'success') {
            showToast(`+${data.xp_earned} XP! Goal Completed!`, 'success');
            initMultiDashboard(); // Refresh status and lists
        } else {
            showToast(data.message, 'error');
        }
    } catch (e) { console.error(e); }
}

// CRUDS for Habits & Challenges
function openHabitModal() { document.getElementById('habitModal').style.display = 'flex'; }
function openChallengeModal() { document.getElementById('challengeModal').style.display = 'flex'; }

async function submitNewHabit() {
    const catId = document.getElementById('newHabitCategory').value;
    const title = document.getElementById('newHabitTitle').value;

    if (!title) return alert("Title required");

    try {
        const result = await apiCall('habits/manage.php', 'POST', { category_id: catId, title: title });
        if (result.status === 'success') {
            document.getElementById('habitModal').style.display = 'none';
            showToast('Habit Created!');
            fetchDailyGoals(); // Refetch
        }
    } catch (e) { }
}

async function submitNewChallenge() {
    const name = document.getElementById('newChallengeName').value;
    const cat = document.getElementById('newChallengeCategory').value;
    const dur = document.getElementById('newChallengeDuration').value;

    try {
        const result = await apiCall('game/challenges.php', 'POST', { action: 'create', title: name, category_id: cat, duration_days: dur });
        if (result.status === 'success') {
            document.getElementById('challengeModal').style.display = 'none';
            showToast('Challenge Online!');
            fetchChallenges();
        }
    } catch (e) { }
}

// Feature: Leaderboard
async function fetchLeaderboard() {
    try {
        const data = await apiCall('game/leaderboard.php');
        if (data.status === 'success') {
            let html = '';
            data.leaderboard.forEach(u => {
                html += `<tr>
                <td>#${u.rank}</td>
                <td><strong>${u.username}</strong></td>
                <td>${u.storm_icon} ${u.storm_level_name}</td>
                <td class="text-electric-blue">${u.total_xp} XP</td>
            </tr>`;
            });
            document.getElementById('multiLeaderboardData').innerHTML = html;
        }
    } catch (e) { console.error(e); }
}

// Feature: Challenges
async function fetchChallenges() {
    try {
        const data = await apiCall('game/challenges.php');
        if (data.status === 'success') {
            let html = '';
            data.challenges.forEach(c => {
                const joinBtn = c.joined == 1
                    ? `<span class="text-success">Joined (${c.progress_days}/${c.duration_days})</span>`
                    : `<button class="btn btn-primary btn-sm" onclick="joinChallenge(${c.id})">Join</button>`;

                html += `<div class="glass-card p-3">
                <h4 class="text-neon-purple">${c.title}</h4>
                <p class="text-secondary text-sm">Category: ${c.category_name} ${c.category_icon}</p>
                <div class="flex justify-between items-center mt-3">
                    <span class="text-sm">👥 ${c.participants} Hunters</span>
                    ${joinBtn}
                </div>
            </div>`;
            });
            document.getElementById('challengesContainer').innerHTML = html;
        }
    } catch (e) {
        console.error(e);
    }
}

async function joinChallenge(id) {
    try {
        const r = await apiCall('game/challenges.php', 'POST', { action: 'join', challenge_id: id });
        if (r.status === 'success') {
            fetchChallenges();
            showToast("Joined challenge successfully!");
        }
    } catch (e) { }
}

// Feature: Achievement Badges
function checkBadges(maxStreak) {
    const container = document.getElementById('badgeContainer');
    let badges = [];
    if (maxStreak >= 1) badges.push(`<span>🎯 First Blood</span>`);
    if (maxStreak >= 7) badges.push(`<span>🥉 Bronze Streak (7 Days)</span>`);
    if (maxStreak >= 20) badges.push(`<span>🏋 Multi-Beast (20 Days)</span>`);
    if (maxStreak >= 30) badges.push(`<span>⚡ Code Warrior (30 Days)</span>`);
    if (maxStreak >= 50) badges.push(`<span>📚 Exam Champion (50 Days)</span>`);

    if (badges.length === 0) container.innerHTML = "<p class='text-secondary'>No badges yet. Keep streaking!</p>";
    else container.innerHTML = badges.join('');
}


// Feature: Progress Analytics (Chart.js)
let wpChart, hcChart;
async function fetchAnalytics() {
    try {
        const data = await apiCall('dashboard/multi_stats.php');
        if (data.status === 'success') {
            const c1 = document.getElementById('weeklyProductivityChart').getContext('2d');
            if (wpChart) wpChart.destroy();
            wpChart = new window.Chart(c1, {
                type: 'line',
                data: {
                    labels: data.charts.weekly.labels,
                    datasets: [{
                        label: 'Goals Completed',
                        data: data.charts.weekly.data,
                        borderColor: '#0ea5e9',
                        backgroundColor: 'rgba(14, 165, 233, 0.2)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { labels: { color: '#e2e8f0' } } },
                    scales: {
                        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                        y: { beginAtZero: true, ticks: { color: '#94a3b8', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } }
                    }
                }
            });

            const c2 = document.getElementById('habitCompletionChart').getContext('2d');
            if (hcChart) hcChart.destroy();
            hcChart = new window.Chart(c2, {
                type: 'bar',
                data: {
                    labels: data.charts.completion_rate.labels,
                    datasets: [{
                        label: 'Completion Rate %',
                        data: data.charts.completion_rate.data,
                        backgroundColor: '#8b5cf6',
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { labels: { color: '#e2e8f0' } } },
                    scales: {
                        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
                        y: { max: 100, beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                    }
                }
            });
        }
    } catch (e) {
        console.error('Analytics Error:', e);
    }
}

// Feature: Smart Reminder System
function checkSmartReminders(goals) {
    const pendingGoals = goals.filter(g => g.status === 'pending');
    if (pendingGoals.length > 0) {
        // Find if any category streak is at risk (Assuming we had a logic endpoint for at-risk, 
        // but for now we dynamically remind based on pending goal titles)
        const hour = new Date().getHours();
        if (hour >= 18) { // After 6 PM, remind them!
            const cat = pendingGoals[0].category_name;
            setTimeout(() => {
                showToast(`⚠️ Wait! Your ${cat} streak is about to break! Complete "${pendingGoals[0].title}"!`, 'error');

                // Native Browser Notification API
                if (Notification.permission === 'granted') {
                    new Notification("StreakStorm Warning ⚡", {
                        body: `Don't break your ${cat} streak today! Complete: ${pendingGoals[0].title}`
                    });
                } else if (Notification.permission !== 'denied') {
                    Notification.requestPermission().then(p => {
                        if (p === 'granted') {
                            new Notification("StreakStorm Warning ⚡", { body: `Don't break your ${cat} streak today!` });
                        }
                    });
                }

            }, 3000);
        }
    }
}

// Feature: Focus Mode (Tab-Tracker/Fullscreen)
let focusInterval = null;
let focusSeconds = 25 * 60;

function prepFocusMode(taskName) {
    document.querySelector('[data-target="tab-focus"]').click(); // switch tab
    showToast(`Focusing on: ${taskName}`);
    focusSeconds = 25 * 60;
    updateFocusDisplay();
}

function updateFocusDisplay() {
    const m = Math.floor(focusSeconds / 60).toString().padStart(2, '0');
    const s = (focusSeconds % 60).toString().padStart(2, '0');
    document.getElementById('timerDisplay').innerText = `${m}:${s}`;
}

function startFocusMode() {
    // Request fullscreen
    const elem = document.documentElement;
    if (elem.requestFullscreen) elem.requestFullscreen();
    else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
    else if (elem.msRequestFullscreen) elem.msRequestFullscreen();

    document.getElementById('startFocusBtn').classList.add('hidden');
    document.getElementById('stopFocusBtn').classList.remove('hidden');

    // Add tab switch listener specifically for this session
    document.addEventListener("visibilitychange", handleVisibilityChangeFocus, false);

    focusInterval = setInterval(() => {
        focusSeconds--;
        updateFocusDisplay();
        if (focusSeconds <= 0) {
            stopFocusMode(true);
        }
    }, 1000);
}

function stopFocusMode(success = false) {
    clearInterval(focusInterval);
    document.getElementById('startFocusBtn').classList.remove('hidden');
    document.getElementById('stopFocusBtn').classList.add('hidden');
    document.removeEventListener("visibilitychange", handleVisibilityChangeFocus, false);

    if (document.fullscreenElement) {
        document.exitFullscreen();
    }

    if (success) {
        showToast("Focus session completed! Great work ⚡", "success");
        partyConfetti();
    } else {
        showToast("Focus mode abandoned. The storm weakens...");
    }
}

function handleVisibilityChangeFocus() {
    if (document.visibilityState === 'hidden') {
        // Tab switched!
        showToast("⚠️ DISTRACTION DETECTED! Focus broken! -5 XP Penalty ⚠️", "error");
        // We could theoretically fire a backend request to deduct XP here
        stopFocusMode(false);
    }
}

// Utility
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `glass-card p-3 mb-2 toast-enter`;
    toast.style.borderLeft = `4px solid ${type === 'success' ? '#10b981' : '#ef4444'}`;
    toast.innerHTML = `<strong>${message}</strong>`;

    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 4000);
}

function partyConfetti() {
    if (window.confetti) {
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#0ea5e9', '#8b5cf6', '#fff'] });
    }
}
}
