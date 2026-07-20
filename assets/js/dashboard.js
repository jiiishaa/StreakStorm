// assets/js/dashboard.js

let xpChartInstance = null;
let taskChartInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Verify Authentication
    try {
        const session = await apiCall('auth/check_session.php');
        document.getElementById('userName').textContent = session.username;
        document.getElementById('dateDisplay').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    } catch (e) {
        window.location.href = 'index.html';
        return;
    }

    // Initialize Dashboard Calls
    await loadGameStatus();
    await loadDailyTasks();
    await loadStats();

    // Setup Logout
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        try {
            await apiCall('auth/logout.php');
            window.location.href = 'index.html';
        } catch (e) { }
    });

    // Setup Mood Logging
    document.getElementById('moodForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = {
            mood_score: document.getElementById('moodScore').value,
            energy_level: document.getElementById('energyLevel').value,
            sleep_hours: document.getElementById('sleepHours').value
        };

        try {
            const res = await apiCall('dashboard/mood.php', 'POST', payload);
            showToast(res.message, 'success');
            document.getElementById('moodForm').reset();
        } catch (e) { }
    });
});

async function loadGameStatus() {
    try {
        const res = await apiCall('game/status.php');
        const data = res.data;

        document.getElementById('userLevel').textContent = `${data.current_level} Level`;
        document.getElementById('levelIcon').textContent = data.current_level.charAt(0);
        document.getElementById('streakCount').textContent = data.current_streak;
        document.getElementById('currentXp').textContent = data.total_xp;
        document.getElementById('nextLevelXp').textContent = data.xp_to_next_level;

        // Animate XP Bar
        const xpPercentage = Math.min(100, Math.max(0, (data.total_xp / data.xp_to_next_level) * 100));
        setTimeout(() => {
            document.getElementById('xpBar').style.width = `${xpPercentage}%`;
        }, 100);

        // Handle Level Up Animation
        if (data.level_up) {
            triggerConfetti();
            showToast(`LEVEL UP! You are now ${data.current_level}!`, 'success');
        }

        // Storm Mode
        const profileCard = document.getElementById('userProfileCard');
        if (data.storm_mode_active) {
            profileCard.classList.add('storm-mode');
            if (!profileCard.dataset.stormed) {
                showToast('⚡ STORM MODE ACTIVATED! All tasks completed.', 'success');
                profileCard.dataset.stormed = 'true';
            }
        }
    } catch (e) {
        // error handling inside utils
    }
}

async function loadDailyTasks() {
    try {
        const res = await apiCall('tasks/daily.php');
        const taskList = document.getElementById('taskList');
        taskList.innerHTML = '';

        if (res.tasks && res.tasks.length > 0) {
            res.tasks.forEach(task => {
                const li = document.createElement('li');
                li.className = `task-item ${task.status === 'completed' ? 'completed' : ''}`;

                let icon = '📝';
                if (task.type === 'workout') icon = '💪';
                if (task.type === 'study') icon = '📚';
                if (task.type === 'skill') icon = '🛠';
                if (task.type === 'meditation') icon = '🧘';

                li.innerHTML = `
                    <div class="task-info">
                        <h4>${icon} ${task.title}</h4>
                        <div class="task-meta">Type: ${task.type.charAt(0).toUpperCase() + task.type.slice(1)} | <span class="task-xp">+${task.xp_reward} XP</span></div>
                    </div>
                    ${task.status === 'pending'
                        ? `<button class="btn btn-primary btn-complete" onclick="completeTask(${task.id})">Complete</button>`
                        : `<span class="text-secondary text-gradient">✔ Done</span>`
                    }
                `;
                taskList.appendChild(li);
            });
        } else {
            taskList.innerHTML = '<li class="text-center text-secondary py-4">No tasks found.</li>';
        }
    } catch (e) {
        if (e.message && e.message.includes('setup')) {
            window.location.href = 'setup.html';
        }
    }
}

window.completeTask = async function (taskId) {
    try {
        const res = await apiCall('tasks/complete.php', 'POST', { task_id: taskId });
        showToast(res.message + ` (+${res.xp_earned} XP)`, 'success');

        // Reload views
        await loadDailyTasks();
        await loadGameStatus();
        await loadStats();
    } catch (e) { }
}

async function loadStats() {
    try {
        const res = await apiCall('dashboard/stats.php');
        const data = res.data;

        // XP Chart
        const ctxXp = document.getElementById('xpChart').getContext('2d');
        if (xpChartInstance) xpChartInstance.destroy();

        Chart.defaults.color = '#94a3b8';
        Chart.defaults.font.family = "'Outfit', sans-serif";

        xpChartInstance = new Chart(ctxXp, {
            type: 'line',
            data: {
                labels: data.xp_chart.labels,
                datasets: [{
                    label: 'XP Gained',
                    data: data.xp_chart.data,
                    borderColor: '#0ea5e9',
                    backgroundColor: 'rgba(14, 165, 233, 0.2)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { grid: { color: 'rgba(255,255,255,0.05)' } }
                },
                plugins: { legend: { display: false } }
            }
        });

        // Task Distribution Chart
        const ctxTask = document.getElementById('taskChart').getContext('2d');
        if (taskChartInstance) taskChartInstance.destroy();

        const labels = data.task_distribution.map(item => item.type.charAt(0).toUpperCase() + item.type.slice(1));
        const chartData = data.task_distribution.map(item => item.count);
        const colors = ['#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

        taskChartInstance = new Chart(ctxTask, {
            type: 'doughnut',
            data: {
                labels: labels.length ? labels : ['No Data'],
                datasets: [{
                    data: chartData.length ? chartData : [1],
                    backgroundColor: chartData.length ? colors.slice(0, labels.length) : ['rgba(255,255,255,0.1)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: { position: 'right', labels: { color: '#f8fafc' } }
                }
            }
        });

    } catch (e) { }
}

function triggerConfetti() {
    var duration = 3 * 1000;
    var animationEnd = Date.now() + duration;
    var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

    function randomInRange(min, max) {
        return Math.random() * (max - min) + min;
    }

    var interval = setInterval(function () {
        var timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
            return clearInterval(interval);
        }

        var particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
    }, 250);
}
