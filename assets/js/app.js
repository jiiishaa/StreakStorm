// assets/js/app.js

/**
 * StreakStorm SPA Controller
 * Handles Routing, State, API calls, and UI Updates with seamless mock fallback.
 */

// --- STATE & CONFIG ---
const STATE = {
    view: 'landing', // 'landing', 'setup', 'dashboard'
    user: null,
    preferences: null,
    stats: {
        level: 'Beginner', xp: 0, nextXp: 300, streak: 0, lastLogin: null,
        history: [], // weekly xp
        taskCounts: { study: 0, workout: 0, skill: 0, reflection: 0 }
    },
    tasks: [],
    useMock: false // Automatically switches to true if backend fails
};

// Mock Initial Data
const MOCK_CATEGORIES = [
    { id: 1, name: 'College Coding', icon: '💻' },
    { id: 2, name: 'Public Exams', icon: '📚' },
    { id: 3, name: 'Fitness', icon: '💪' },
    { id: 4, name: 'Career Prep', icon: '🚀' },
    { id: 5, name: 'Govt Services', icon: '🏛️' },
    { id: 6, name: 'Arts & Music', icon: '🎨' },
    { id: 7, name: 'Languages', icon: '🗣️' },
    { id: 8, name: 'Cooking', icon: '🍳' },
    { id: 9, name: 'Sports', icon: '🏀' },
    { id: 'custom', name: 'Custom Path', icon: '✏️' }
];

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', async () => {
    initTheme();
    attachGlobalListeners();

    // Attempt session check
    try {
        const res = await apiCall('auth/check_session.php');
        if (res.authenticated) {
            STATE.user = { id: res.user_id, username: res.username };
            await checkSetupAndRoute();
        } else {
            switchView('landing');
        }
    } catch (e) {
        // If the error is not a network error, the backend is reachable but returned an error (e.g. 401, 500, or invalid JSON)
        if (e.message !== 'Failed to fetch' && !e.message.includes('NetworkError') && !e.message.includes('invalid response')) {
            console.error("Session check returned an error:", e.message);
            switchView('landing');
            return;
        }
        
        // API failed (Network error or invalid backend). Switch to Mock mode.
        console.warn('Backend unreachable or invalid. Switching to Offline Demo Mode.');
        STATE.useMock = true;
        // In Mock mode, do not auto-login on first load to prevent confusion.
        // Always show the landing page.
        switchView('landing');
    }
});

// --- ROUTER ---
function switchView(viewName) {
    document.querySelectorAll('.view').forEach(el => {
        el.classList.remove('active');
        setTimeout(() => el.classList.add('hidden'), 400); // wait for fade
    });

    setTimeout(() => {
        const target = document.getElementById(`view-${viewName}`);
        target.classList.remove('hidden');
        // Trigger reflow
        void target.offsetWidth;
        target.classList.add('active');
        STATE.view = viewName;
    }, 450);
}

// --- API LAYER (WITH MOCK FALLBACK) ---
async function apiCall(endpoint, method = 'GET', body = null) {
    if (STATE.useMock) {
        return mockApiHandle(endpoint, method, body);
    }

    const options = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' };
    if (body) options.body = JSON.stringify(body);

    try {
        const response = await fetch(`api/${endpoint}`, options);
        let data;
        try {
            data = await response.json();
        } catch (parseError) {
            console.error("JSON Parse Error. The endpoint returned invalid JSON. Check network tab.");
            throw new Error("Server returned invalid response. Ensure backend is running and path is correct.");
        }
        if (!response.ok || data.status === 'error') throw new Error(data.message || 'API Error');
        return data;
    } catch (error) {
        throw error;
    }
}

// Simulated backend logic for beautiful demoing
async function mockApiHandle(endpoint, method, body) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (endpoint === 'auth/login.php' || endpoint === 'auth/register.php') {
                const user = { id: 1, username: body.username || 'DemoRunner' };
                localStorage.setItem('ss_mock_user', JSON.stringify(user));
                STATE.user = user;
                resolve({ status: 'success', message: 'Auth successful', user_id: 1, username: user.username });
            }
            if (endpoint === 'user/preferences.php') {
                if (method === 'POST') {
                    localStorage.setItem('ss_mock_prefs', JSON.stringify(body));
                    STATE.preferences = body;
                    resolve({ status: 'success', message: 'Preferences saved.' });
                } else {
                    if (STATE.preferences) resolve({ data: STATE.preferences });
                    else reject(new Error('No preferences'));
                }
            }
            if (endpoint === 'user/categories.php') resolve({ data: MOCK_CATEGORIES });

            if (endpoint === 'tasks/daily.php') {
                if (!STATE.tasks.length) {
                    const catName = STATE.preferences?.custom_name || STATE.preferences?.category_name || 'General';
                    const categories = catName.split(',').map(s => s.trim()).filter(Boolean);
                    const primaryCat = categories[0] || 'General';

                    // Healthy 24-hr schedule template
                    let schedule = [];
                    
                    // Morning Routine (Health & Clarity)
                    schedule.push({ id: 91, time: '06:00 AM', title: `Wake Up & Hydrate (2L Water)`, type: 'reflection', xp_reward: 10, status: 'pending' });
                    schedule.push({ id: 92, time: '07:00 AM', title: `Morning Workout / Sun Exposure`, type: 'workout', xp_reward: 20, status: 'pending' });
                    
                    // Deep Work / Category Focus 1
                    let focus1Title = `Deep Work Session: ${primaryCat}`;
                    if (primaryCat.includes('Coding') || primaryCat.includes('Career')) focus1Title = 'Code Core Logic / Learn Syntax';
                    else if (primaryCat.includes('Exam') || primaryCat.includes('Govt')) focus1Title = 'Read Standard Syllabus Books';
                    else if (primaryCat.includes('Fitness')) focus1Title = 'Heavy Compound Lifting Session';
                    schedule.push({ id: 101, time: '09:00 AM', title: focus1Title, type: 'study', xp_reward: 40, status: 'pending' });

                    // Midday Reset
                    schedule.push({ id: 93, time: '01:00 PM', title: `Healthy High-Protein Lunch & Walk`, type: 'reflection', xp_reward: 15, status: 'pending' });

                    // Deep Work / Category Focus 2
                    let focus2Title = `Implement ${primaryCat} Skill`;
                    if (primaryCat.includes('Coding') || primaryCat.includes('Career')) focus2Title = 'Build Project / Debugging';
                    else if (primaryCat.includes('Exam') || primaryCat.includes('Govt')) focus2Title = 'Solve Mock Tests & Analyze';
                    else if (primaryCat.includes('Fitness')) focus2Title = 'Mobility Work & Meal Prep';
                    schedule.push({ id: 102, time: '03:00 PM', title: focus2Title, type: 'skill', xp_reward: 30, status: 'pending' });

                    // Evening Winding Down
                    schedule.push({ id: 94, time: '07:00 PM', title: `Light Dinner & Review Tomorrow's Plan`, type: 'reflection', xp_reward: 10, status: 'pending' });
                    schedule.push({ id: 95, time: '10:00 PM', title: `Digital Sunset (No Screens) & Sleep`, type: 'reflection', xp_reward: 10, status: 'pending' });

                    STATE.tasks = schedule;
                }
                resolve({ tasks: STATE.tasks });
            }

            if (endpoint === 'tasks/complete.php') {
                const t = STATE.tasks.find(x => x.id == body.task_id);
                if (t) {
                    t.status = 'completed';
                    STATE.stats.xp += t.xp_reward;
                    STATE.stats.taskCounts[t.type] = (STATE.stats.taskCounts[t.type] || 0) + 1;

                    // Mock level scale
                    if (STATE.stats.xp >= STATE.stats.nextXp) {
                        STATE.stats.level = STATE.stats.level === 'Beginner' ? 'Performer' : 'Achiever';
                        STATE.stats.nextXp += 1000;
                        triggerConfetti();
                        showToast(`LEVEL UP! You are now ${STATE.stats.level}!`, 'success');
                    }
                    localStorage.setItem('ss_mock_stats', JSON.stringify(STATE.stats));
                    resolve({ status: 'success', message: 'Task Completed', xp_earned: t.xp_reward });
                }
            }

            if (endpoint === 'game/status.php') {
                const allDone = STATE.tasks.length > 0 && STATE.tasks.every(t => t.status === 'completed');
                resolve({
                    data: {
                        total_xp: STATE.stats.xp,
                        current_level: STATE.stats.level,
                        xp_to_next_level: STATE.stats.nextXp,
                        current_streak: STATE.stats.streak || 1,
                        storm_mode_active: allDone
                    }
                });
            }

            if (endpoint === 'dashboard/stats.php') {
                resolve({
                    data: {
                        xp_chart: {
                            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'],
                            data: [120, 200, 150, 300, 80, 250, STATE.stats.xp]
                        },
                        task_distribution: Object.keys(STATE.stats.taskCounts).filter(k => STATE.stats.taskCounts[k] > 0).map(k => ({
                            type: k, count: STATE.stats.taskCounts[k]
                        }))
                    }
                });
            }
            if (endpoint === 'dashboard/mood.php') {
                resolve({ message: 'Mood logged successfully' });
            }

            if (endpoint === 'dashboard/leaderboard.php') {
                const isRanked = STATE.stats.xp > 0;
                let peers = [
                    { name: 'AlexTheGreat', level: 'Titan', xp: 14500, isUser: false },
                    { name: 'FitnessFreak99', level: 'Achiever', xp: 12200, isUser: false },
                    { name: 'CodeNinja', level: 'Master', xp: 11800, isUser: false },
                    { name: 'ZenMaster', level: 'Performer', xp: 9500, isUser: false },
                    { name: 'NightOwl', level: 'Performer', xp: 8200, isUser: false }
                ];

                const prefixes = ['Pro', 'Iron', 'Shadow', 'Neo', 'Cyber', 'Tech', 'Fit', 'Gym', 'Study', 'Zen', 'Elite', 'Alpha', 'Omega', 'Nova', 'Star'];
                const badges = ['Hunter', 'Ninja', 'Guru', 'Master', 'Bot', 'Beast', 'Runner', 'Fox', 'Wolf', 'Hero', 'Knight', 'Lord', 'King', 'Queen'];
                for (let i = 0; i < 25; i++) {
                    const name = prefixes[Math.floor(Math.random()*prefixes.length)] + badges[Math.floor(Math.random()*badges.length)] + Math.floor(Math.random()*99);
                    peers.push({
                        name: name,
                        level: (i < 5) ? 'Achiever' : (i < 15 ? 'Performer' : 'Beginner'),
                        xp: Math.floor(Math.random() * 8000) + 100,
                        isUser: false
                    });
                }

                if (isRanked) {
                    peers.push({
                        name: STATE.user?.username || 'You',
                        level: STATE.stats.level,
                        xp: STATE.stats.xp,
                        isUser: true
                    });
                }
                peers.sort((a, b) => b.xp - a.xp);
                resolve({ data: peers });
            }
            
            // If it reaches here without matching, reject to trigger fallback logic
            if (![
                'auth/login.php', 'auth/register.php', 'user/preferences.php', 'user/categories.php',
                'tasks/daily.php', 'tasks/complete.php', 'game/status.php', 'dashboard/stats.php',
                'dashboard/mood.php', 'dashboard/leaderboard.php'
            ].includes(endpoint)) {
                reject(new Error("Endpoint not mockable: " + endpoint));
            }

        }, 300); // 300ms network delay simulation
    });
}


// --- VIEW LOGIC ---

// 1. Landing 
function attachGlobalListeners() {
    // Auth Toggles
    const loginBtn = document.getElementById('showLogin');
    const registerBtn = document.getElementById('showRegister');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    loginBtn?.addEventListener('click', () => {
        loginBtn.classList.add('active'); registerBtn.classList.remove('active');
        loginForm.classList.remove('hidden'); registerForm.classList.add('hidden');
    });
    registerBtn?.addEventListener('click', () => {
        registerBtn.classList.add('active'); loginBtn.classList.remove('active');
        registerForm.classList.remove('hidden'); loginForm.classList.add('hidden');
    });

    // Auth Submits
    loginForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ident = document.getElementById('loginIdent').value;
        const pass = document.getElementById('loginPass').value;
        try {
            const res = await apiCall('auth/login.php', 'POST', { username: ident, password: pass });
            if (res && res.user_id) {
                STATE.user = { id: res.user_id, username: res.username };
            }
            showToast('Welcome back to the Storm.', 'success');
            await checkSetupAndRoute();
        } catch (err) { showToast(err.message, 'error'); }
    });

    registerForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('regUsername').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPass').value;
        try {
            const res = await apiCall('auth/register.php', 'POST', { username, email, password });
            if (res && res.user_id) {
                STATE.user = { id: res.user_id, username: username };
            }
            showToast('Account Created!', 'success');
            switchView('setup');
            initSetup();
        } catch (err) { showToast(err.message, 'error'); }
    });

    // Change Path / Categories
    document.getElementById('changePathBtn')?.addEventListener('click', () => {
        switchView('setup');
        initSetup();
    });

    // Logout
    document.getElementById('logoutBtn')?.addEventListener('click', async () => {
        try {
            if (!STATE.useMock) await apiCall('auth/logout.php');
            localStorage.clear();
            STATE.user = null; STATE.preferences = null; STATE.tasks = [];
            switchView('landing');
            showToast('Logged out.', 'success');
        } catch (e) { }
    });
}

async function checkSetupAndRoute() {
    try {
        const prefs = await apiCall('user/preferences.php');
        if (prefs?.data) {
            STATE.preferences = prefs.data;
            switchView('dashboard');
            initDashboard();
        } else {
            switchView('setup');
            initSetup();
        }
    } catch (e) {
        switchView('setup');
        initSetup();
    }
}

// 2. Setup
async function initSetup() {
    let selectedIds = [];

    // Clone form early to prevent erasing inner grid event listeners
    const form = document.getElementById('setupForm');
    const newForm = form.cloneNode(true);
    form.parentNode.replaceChild(newForm, form);

    const grid = document.getElementById('categoryGrid');
    grid.innerHTML = '<div class="w-100 text-center text-secondary">Loading...</div>';

    try {
        const res = await apiCall('user/categories.php');
        STATE.availableCategories = res.data; // Store for dynamic lookups
        grid.innerHTML = '';
        res.data.forEach(cat => {
            const div = document.createElement('div');
            div.className = 'category-card';
            div.innerHTML = `<span class="category-icon">${cat.icon}</span><span class="category-name">${cat.name}</span>`;
            div.addEventListener('click', () => {
                const idx = selectedIds.indexOf(cat.id);
                if (idx > -1) {
                    selectedIds.splice(idx, 1);
                    div.classList.remove('selected');
                } else {
                    selectedIds.push(cat.id);
                    div.classList.add('selected');
                }

                const customContainer = document.getElementById('customCategoryContainer');
                if (selectedIds.includes('custom')) {
                    customContainer.classList.remove('hidden');
                } else {
                    customContainer.classList.add('hidden');
                }

                // Dynamic Goal Suggestions Based on Category Selection
                const goalInput = document.getElementById('targetGoal');
                const goalDatalist = document.getElementById('goalSuggestions');
                let placeholders = 'e.g. Define your own ultimate goal';
                let options = ['Consistency', 'Mastery', 'Discipline'];

                switch (cat.name) {
                    case 'College Coding': placeholders = "e.g. Master React, Land FAANG job"; options = ["Master React", "Learn Data Structures", "Build Fullstack Portfolio"]; break;
                    case 'Public Exams': placeholders = "e.g. Clear UPSC 2026, SSC Rank 1"; options = ["Clear UPSC Prelims", "SSC CGL Tier 1", "State PSC Rank"]; break;
                    case 'Fitness': placeholders = "e.g. Lose 10kg, Lift 100kg Bench"; options = ["Lose 10kg", "Build Muscle Mass", "Run a Marathon"]; break;
                    case 'Professional Career': case 'Career Prep': placeholders = "e.g. Get Promoted, Switch to Tech"; options = ["Get Promoted", "Acing Interviews", "Leadership Skills"]; break;
                    case 'Govt Services': placeholders = "e.g. IAS Officer, Bank PO"; options = ["Bank PO", "Railway Exams", "Defense Services"]; break;
                    case 'Arts & Music': case 'Music/Arts': placeholders = "e.g. Learn Guitar, Paint Portraits"; options = ["Learn Guitar", "Master Piano", "Digital Illustration"]; break;
                    case 'Languages': placeholders = "e.g. Fluent Spanish, Pass JLPT N3"; options = ["Fluent Spanish", "Pass JLPT N3", "Conversational French"]; break;
                    case 'Cooking': placeholders = "e.g. Healthy Meal Prep, Master Baking"; options = ["Healthy Meal Prep", "Master Baking", "Chef Certification"]; break;
                    case 'Sports': placeholders = "e.g. Win Local Tournament, Improve Stamina"; options = ["Win Local Tournament", "Improve Stamina", "Join a Club Team"]; break;
                }

                goalInput.placeholder = placeholders;
                if (goalDatalist) {
                    goalDatalist.innerHTML = options.map(opt => `<option value="${opt}"></option>`).join('');
                }

                // Auto-populate Ultimate Goal
                let selectedCategoryNames = [];
                selectedIds.forEach(id => {
                    if (id !== 'custom') {
                        const name = STATE.availableCategories?.find(c => c.id == id)?.name || MOCK_CATEGORIES.find(c => c.id == id)?.name;
                        if (name) selectedCategoryNames.push(name);
                    } else {
                        selectedCategoryNames.push('Custom Path');
                    }
                });
                goalInput.value = selectedCategoryNames.length > 0 ? "Mastering: " + selectedCategoryNames.join(', ') : '';
            });
            grid.appendChild(div);
        });

        newForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (selectedIds.length === 0) return showToast('Select at least one category!', 'error');

            let finalCategoryNames = [];

            selectedIds.forEach(id => {
                if (id === 'custom') {
                    const customInput = document.getElementById('customCategoryInput').value.trim();
                    if (customInput) finalCategoryNames.push(customInput);
                } else {
                    let name = STATE.availableCategories?.find(c => c.id == id)?.name || MOCK_CATEGORIES.find(c => c.id == id)?.name;
                    if (name) {
                        // Standardize naming to match timetable code keywords
                        if (name === 'College Coding' || name === 'Professional Career') name = 'Coding';
                        if (name === 'Public Exams' || name === 'Govt Services') name = 'Exam';
                        if (name === 'Arts & Music' || name === 'Music/Arts') name = 'Music';
                        finalCategoryNames.push(name);
                    }
                }
            });

            if (selectedIds.includes('custom') && document.getElementById('customCategoryInput').value.trim() === '') {
                return showToast('Please type your custom category name.', 'error');
            }

            const payload = {
                category_id: selectedIds.join(','),
                custom_name: finalCategoryNames.join(', '),
                target_goal: document.getElementById('targetGoal').value,
                available_hours: document.getElementById('availableHours').value,
                difficulty: document.getElementById('difficulty').value
            };

            await apiCall('user/preferences.php', 'POST', payload);

            try {
                const prefsResult = await apiCall('user/preferences.php');
                if (prefsResult?.data) {
                    STATE.preferences = prefsResult.data;
                }
            } catch (err) { }

            showToast('Generating your multi-focus regimen...', 'success');
            setTimeout(() => { switchView('dashboard'); initDashboard(); }, 1200);
        });
    } catch (e) { showToast('Error loading categories', 'error'); }
}


// 3. Dashboard
let xpChartInstance = null;
let taskChartInstance = null;

async function initDashboard() {
    const dashUserName = document.getElementById('dashUserName');
    if (dashUserName) dashUserName.textContent = STATE.user?.username || 'Hunter';
    
    const dateDisplay = document.getElementById('dateDisplay');
    if (dateDisplay) dateDisplay.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

    // Mood Form
    const moodForm = document.getElementById('moodForm');
    if (moodForm) {
        const newMoodForm = moodForm.cloneNode(true);
        moodForm.parentNode.replaceChild(newMoodForm, moodForm);

        newMoodForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await apiCall('dashboard/mood.php', 'POST', {
                    mood_score: document.getElementById('moodScore').value,
                    energy_level: document.getElementById('energyLevel').value,
                    sleep_hours: 8 // default for mock
                });
                showToast('Check-in saved. Keep grinding.', 'success');
                newMoodForm.reset();
            } catch (e) { }
        });
    }

    await refreshDashboardState();
}

// Simple global function for gamified toasts
function showGamifiedToast(title, message, type = 'success', icon = '🔥') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="text-2xl">${icon}</div>
        <div>
            <div class="font-bold text-sm text-gradient">${title}</div>
            <div class="text-xs text-secondary">${message}</div>
        </div>
    `;

    container.appendChild(toast);

    // Auto-remove after 4s
    setTimeout(() => {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 400); // match css transition
    }, 4000);
}

// Randomly simulate social/system pings to make it feel "alive"
function simulateAppPings() {
    const pings = [
        { t: 'Stormbreaker99', m: 'Overtook you on the leaderboard!', type: 'warning', i: '⚠️' },
        { t: 'System', m: 'Don\'t forget your water habit today.', type: 'info', i: '💧' },
        { t: 'Daily Grind', m: 'Someone just hit a 100-day streak!', type: 'success', i: '🌟' }
    ];

    // Random chance every 45-90 seconds
    setInterval(() => {
        if (Math.random() > 0.5 && STATE.user) {
            const p = pings[Math.floor(Math.random() * pings.length)];
            showGamifiedToast(p.t, p.m, p.type, p.i);
        }
    }, 60000);
}

// Ensure simulateAppPings starts when dashboard loads
const _dashboardInit = initDashboardTabs;
function initDashboardTabs() {
    _dashboardInit();
    if (!window._pingsStarted) {
        window._pingsStarted = true;
        setTimeout(simulateAppPings, 5000); // First ping 5s after load
    }
}

async function refreshDashboardState() {
    try {
        // Status
        const statusRes = await apiCall('game/status.php');
        const stats = statusRes.data;

        if (document.getElementById('userLevel')) document.getElementById('userLevel').textContent = `${stats.current_level} Level`;
        if (document.getElementById('levelIcon')) document.getElementById('levelIcon').textContent = stats.current_level.charAt(0);
        if (document.getElementById('streakCount')) document.getElementById('streakCount').textContent = stats.current_streak;

        // XP Animation Counter
        if (document.getElementById('currentXp')) animateValue(document.getElementById('currentXp'), parseInt(document.getElementById('currentXp').textContent) || 0, stats.total_xp, 1000);
        if (document.getElementById('nextLevelXp')) document.getElementById('nextLevelXp').textContent = stats.xp_to_next_level;

        const pct = Math.min(100, (stats.total_xp / stats.xp_to_next_level) * 100);
        if (document.getElementById('xpBar')) document.getElementById('xpBar').style.width = `${pct}%`;

        // Update Circular Ring Math
        const ring = document.getElementById('levelProgressRing');
        if (ring) {
            const circumference = 400; // From CSS stroke-dasharray
            const offset = circumference - (pct / 100) * circumference;
            // Delay ring animation slightly for better effect
            setTimeout(() => {
                ring.style.strokeDashoffset = offset;
            }, 300);
        }

        // Storm logic
        const profile = document.querySelector('.user-profile');
        const banner = document.getElementById('stormModeBanner');
        if (profile && banner) {
            if (stats.storm_mode_active) {
                profile.classList.add('pulse-glow', 'border-electric');
                banner.classList.remove('hidden');
            } else {
                profile.classList.remove('pulse-glow', 'border-electric');
                banner.classList.add('hidden');
            }
        }

        // Tasks
        const tasksRes = await apiCall('tasks/daily.php');
        const ul = document.getElementById('taskList');
        ul.innerHTML = '';
        if (tasksRes.tasks && tasksRes.tasks.length > 0) {
            tasksRes.tasks.forEach(task => {
                const li = document.createElement('li');
                li.className = `task-item ${task.status === 'completed' ? 'completed' : ''}`;
                li.onclick = () => window.completeTask(task.id);

                const timeBadge = task.time ? `<span class="task-meta-badge" style="background: rgba(255,255,255,0.1); color: var(--text-primary);"><i class="fa-regular fa-clock"></i> ${task.time}</span>` : '';

                li.innerHTML = `
                    <div class="task-checkbox">
                        <i class="fa-solid fa-check"></i>
                    </div>
                    <div class="task-info">
                        <h4 class="task-title">${task.title}</h4>
                        <div class="mt-1">
                            ${timeBadge}
                            <span class="task-meta-badge">${task.type}</span>
                            <span class="task-xp-badge">
                                <i class="fa-solid fa-bolt"></i> +${task.xp_reward} XP
                            </span>
                            <button class="btn btn-secondary btn-sm ms-2" style="font-size: 0.7rem; padding: 2px 6px;" onclick="event.stopPropagation(); prepFocusMode('${task.title}')">⏱️ Focus</button>
                        </div>
                    </div>
                `;
                ul.appendChild(li);
            });
        }

        // Charts
        const chartRes = await apiCall('dashboard/stats.php');
        renderCharts(chartRes.data);

        // Init Tabs and Fetch auxiliary data
        initDashboardTabs();
        if (window.fetchChallenges) window.fetchChallenges();

    } catch (err) {
        if (err.message.includes('setup')) { switchView('setup'); initSetup(); }
    }
}

function initDashboardTabs() {
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // Mobile Menu Toggle
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const mainNav = document.getElementById('mainNav');

    if (mobileBtn && mainNav) {
        // Prevent duplicate listeners
        const newMobileBtn = mobileBtn.cloneNode(true);
        mobileBtn.parentNode.replaceChild(newMobileBtn, mobileBtn);

        newMobileBtn.addEventListener('click', () => {
            mainNav.classList.toggle('show-mobile');
        });
    }

    navBtns.forEach(btn => {
        // Prevent duplicate bound events by cloning
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);

        newBtn.addEventListener('click', () => {
            // Unset active
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            tabContents.forEach(tc => { tc.classList.remove('active'); tc.classList.add('hidden'); });

            // Set active
            newBtn.classList.add('active');
            const targetId = newBtn.getAttribute('data-target');
            const target = document.getElementById(targetId);
            
            if (target) {
                target.classList.remove('hidden');
                // Trigger reflow for animation
                void target.offsetWidth;
                target.classList.add('active');
            }
            if (mainNav) mainNav.classList.remove('show-mobile'); // close menu on mobile

            // Trigger specific data loads based on tab
            if (targetId === 'tab-overview') fetchActionPlan();
            if (targetId === 'tab-timetable') {
                if (document.getElementById('timetableResult').innerHTML.includes('Select a duration')) {
                    generateTimetable(30); // Default populate
                }
            }
            if (targetId === 'tab-achievements') fetchAchievements();
            if (targetId === 'tab-analytics') fetchAnalytics();
            if (targetId === 'tab-leaderboard') fetchLeaderboard();
        });
    });

    // Initial load for overview
    fetchActionPlan();
}

function populateProfile() {
    document.getElementById('profileName').value = STATE.user?.username || 'Hunter';
    document.getElementById('profileEmail').value = STATE.user?.email || (STATE.user?.username ? `${STATE.user.username}@streakstorm.com` : 'hunter@streakstorm.com');
    document.getElementById('profileGoal').value = STATE.preferences?.target_goal || 'Mastering the Craft';
    document.getElementById('profileHours').value = (STATE.preferences?.available_hours || '2') + ' Hours Daily';
}

// --- NEW FEATURES (MOCK IMPLEMENTATIONS) ---

window.generateTimetable = function (days) {
    const customName = STATE.preferences?.custom_name;
    const catName = customName || STATE.preferences?.category_name || STATE.availableCategories?.find(c => c.id == STATE.preferences?.category_id)?.name || 'General Grinding';

    const container = document.getElementById('timetableResult');
    container.innerHTML = `<div class="w-100 text-center text-secondary py-4" style="grid-column: 1/-1;">Generating ${days}-day optimized path for ${catName}...</div>`;

    setTimeout(() => {
        let html = '';
        const phases = days == 30 ? 4 : (days == 180 ? 6 : 12);
        const chunk = Math.floor(days / phases);

        const cats = catName.split(',').map(s => s.trim()).filter(Boolean);
        const numCats = cats.length || 1;

        for (let i = 1; i <= phases; i++) {
            let currentCat = cats[(i - 1) % numCats];
            let focus = "";
            let desc = "";

            if (currentCat.includes('Coding') || currentCat.includes('Career')) {
                focus = i <= phases / 3 ? "Syntax & Core Algorithms" : (i <= (phases / 3) * 2 ? "Full-Stack Portfolio Projects" : "System Design & Interview Prep");
                desc = `Code ${STATE.preferences?.available_hours || 2} hours daily. 70% building, 30% theory.`;
            } else if (currentCat.includes('Gym') || currentCat.includes('Fitness')) {
                focus = i <= phases / 3 ? "Form & Hypertrophy Base" : (i <= (phases / 3) * 2 ? "Strength & Progressive Overload" : "Cutting & Peak Physique");
                desc = `Lift ${STATE.preferences?.available_hours || 2} hours daily. Prioritize protein intake and sleep.`;
            } else if (currentCat.includes('Sport')) {
                focus = i <= phases / 3 ? "Conditioning & Agility" : (i <= (phases / 3) * 2 ? "Sport-Specific Skill Drills" : "Match Play & Tactics");
                desc = `Train ${STATE.preferences?.available_hours || 2} hours daily. Focus on explosive movements and endurance.`;
            } else if (currentCat.includes('Exam') || currentCat.includes('Govt')) {
                focus = i <= phases / 3 ? "Syllabus Breakdown & Core Textbooks" : (i <= (phases / 3) * 2 ? "Extensive Revision & Short Notes" : "Daily Mock Tests & Analytics");
                desc = `Study ${STATE.preferences?.available_hours || 2} hours daily. 80% Retention, 20% New Material.`;
            } else if (currentCat.includes('Cook')) {
                focus = i <= phases / 3 ? "Knife Skills & Essential Sauces" : (i <= (phases / 3) * 2 ? "Advanced Techniques & Baking" : "Menu Design & Plating");
                desc = `Rehearse recipes ${STATE.preferences?.available_hours || 2} hours daily. Focus on flavor profiling.`;
            } else if (currentCat.includes('Music') || currentCat.includes('Arts')) {
                focus = i <= phases / 3 ? "Scales, Chords & Theory" : (i <= (phases / 3) * 2 ? "Repertoire & Composition" : "Live Performance Checks");
                desc = `Practice ${STATE.preferences?.available_hours || 2} hours daily with recorded feedback loops.`;
            } else {
                focus = i <= phases / 3 ? `Fundamentals of ${currentCat}` : (i <= (phases / 3) * 2 ? `Deep Practice of ${currentCat}` : `${currentCat} Mastery & Review`);
                desc = `Allocate ${STATE.preferences?.available_hours || 2} hours daily to ${currentCat}. Focus 70% on execution, 30% on learning.`;
            }

            let subTasksHTML = '';
            const numSubTasks = 5;
            for (let j = 1; j <= numSubTasks; j++) {
                subTasksHTML += `
                    <div class="phase-task-item" onclick="togglePhaseTask(this, event)">
                        <div class="phase-task-checkbox"></div>
                        <div class="phase-task-text">Step ${j}: ${focus} block ${j}</div>
                    </div>
                `;
            }

            html += `
            <div class="plan-item fade-in expandable-phase" style="animation-delay: ${i * 0.1}s" onclick="togglePhase(this)">
                <div class="phase-header">
                    <div>
                        <div class="text-secondary mb-1 font-medium">Phase ${i} (Days ${((i - 1) * chunk) + 1}-${i * chunk})</div>
                        <h4 class="mb-2 text-gradient">${focus}</h4>
                        <p class="text-sm phase-desc">${desc}</p>
                    </div>
                    <div class="phase-toggle-icon"><i class="fa-solid fa-chevron-down"></i></div>
                </div>
                <div class="phase-tasks-container hidden">
                    <div class="phase-tasks-list">
                        ${subTasksHTML}
                        <div class="phase-completion-msg hidden text-success text-center text-sm font-bold mt-2">
                            <i class="fa-solid fa-check-circle"></i> Phase Complete!
                        </div>
                    </div>
                </div>
            </div>`;
        }
        container.innerHTML = html;
        showToast(`Timetable Generated for ${days} Days!`, 'success');
    }, 600);
};

// Global toggle for clicking a Phase card
window.togglePhase = function (el) {
    el.classList.toggle('active');
    const container = el.querySelector('.phase-tasks-container');
    const icon = el.querySelector('.phase-toggle-icon i');
    if (el.classList.contains('active')) {
        container.classList.remove('hidden');
        icon.classList.remove('fa-chevron-down');
        icon.classList.add('fa-chevron-up');
    } else {
        container.classList.add('hidden');
        icon.classList.remove('fa-chevron-up');
        icon.classList.add('fa-chevron-down');
    }
};

// Global toggle for completing a task inside a phase
window.togglePhaseTask = function (el, e) {
    e.stopPropagation(); // prevent toggling the parent phase

    // Check if previous sibling tasks are completed (enforce sequential order)
    let prev = el.previousElementSibling;
    while (prev) {
        if (!prev.classList.contains('completed') && prev.classList.contains('phase-task-item')) {
            showToast('Complete previous steps first!', 'warning');
            return;
        }
        prev = prev.previousElementSibling;
    }

    el.classList.toggle('completed');
    const checkbox = el.querySelector('.phase-task-checkbox');
    if (el.classList.contains('completed')) {
        checkbox.innerHTML = '<i class="fa-solid fa-check"></i>';
    } else {
        checkbox.innerHTML = '';

        // Uncheck all subsequent tasks if we uncheck this one
        let next = el.nextElementSibling;
        while (next && next.classList.contains('phase-task-item')) {
            next.classList.remove('completed');
            next.querySelector('.phase-task-checkbox').innerHTML = '';
            next = next.nextElementSibling;
        }
    }

    // Check if phase is fully completed
    const list = el.closest('.phase-tasks-list');
    const items = list.querySelectorAll('.phase-task-item');
    const allDone = Array.from(items).every(item => item.classList.contains('completed'));

    const msg = list.querySelector('.phase-completion-msg');
    if (allDone) {
        msg.classList.remove('hidden');
        // Grant some mock XP for phase completion
        if (STATE.stats) {
            STATE.stats.xp += 100;
            showToast('Phase Fully Completed! +100 XP', 'success');
        }
    } else {
        msg.classList.add('hidden');
    }
};

function fetchActionPlan() {
    const customName = STATE.preferences?.custom_name;
    const catName = customName || STATE.preferences?.category_name || STATE.availableCategories?.find(c => c.id == STATE.preferences?.category_id)?.name || 'Your Goal';
    
    const nameElem = document.getElementById('actionCategoryName');
    if (nameElem) nameElem.textContent = catName;

    const cats = catName.split(',').map(s => s.trim()).filter(Boolean);
    let steps = [];

    cats.forEach((currentCat, idx) => {
        let catSteps = [];
        if (currentCat.includes('Coding') || currentCat.includes('Career')) {
            catSteps = ["Read documentation", "Write code (Storm Mode)", "Commit changes"];
        } else if (currentCat.includes('Gym') || currentCat.includes('Fitness')) {
            catSteps = ["Dynamic stretching", "Compound movements", "Consume high-protein meal"];
        } else if (currentCat.includes('Sport')) {
            catSteps = ["Athletic warmup", "Agility drills", "Review tactics"];
        } else if (currentCat.includes('Exam') || currentCat.includes('Govt')) {
            catSteps = ["Read current affairs", "Deep focus block", "Attempt MCQs"];
        } else if (currentCat.includes('Cook')) {
            catSteps = ["Mise en place", "Execute recipe", "Clean kitchen"];
        } else {
            catSteps = [`Prepare workspace for ${currentCat}`, `Execute ${currentCat} quests`, "Log your progress"];
        }
        steps = steps.concat(catSteps.map(s => `[${currentCat}] ${s}`));
    });

    if (steps.length > 5) steps = steps.slice(0, 5); // Don't overflow widget

    // Add numbers back
    steps = steps.map((s, i) => `${i + 1}. ${s}`);

    const container = document.getElementById('actionPlanContent');
    if (!container) return;
    container.className = 'action-widget-grid';
    container.innerHTML = steps.map((s, i) => `
        <div class="action-card fade-in" style="animation-delay:${i * 0.1}s">
            <div class="action-step-num">Step 0${i + 1}</div>
            <div class="action-card-text">${s.replace(/^\d+\.\s*/, '')}</div>
        </div>
    `).join('');
}

function fetchAchievements() {
    const customName = STATE.preferences?.custom_name;
    const catName = customName || STATE.preferences?.category_name || STATE.availableCategories?.find(c => c.id == STATE.preferences?.category_id)?.name || 'General';

    let achievements = [];
    let allAchievements = [];
    const base = STATE.stats;

    const cats = catName.split(',').map(s => s.trim()).filter(Boolean);

    cats.forEach(currentCat => {
        if (currentCat.includes('Gym') || currentCat.includes('Fitness')) {
            allAchievements.push(
                { icon: '🏋️', name: 'First Pump', desc: 'Completed your first workout.', locked: false },
                { icon: '🔥', name: 'Iron Will', desc: 'Reached a 3-day gym streak.', locked: (base.streak < 3) },
                { icon: '🦍', name: 'Silverback', desc: 'Activated Storm Mode 5 times.', locked: true }
            );
        } else if (currentCat.includes('Sport')) {
            allAchievements.push(
                { icon: '👟', name: 'First Sweat', desc: 'Completed your first training session.', locked: false },
                { icon: '🔥', name: 'Relentless Athlete', desc: 'Reached a 3-day training streak.', locked: (base.streak < 3) },
                { icon: '⚡', name: 'In the Zone', desc: 'Activated Storm Mode 5 times.', locked: true }
            );
        } else if (currentCat.includes('Coding') || currentCat.includes('Career')) {
            allAchievements.push(
                { icon: '⌨️', name: 'Hello World', desc: 'Completed your first coding task.', locked: false },
                { icon: '🔥', name: 'Git Commit Streak', desc: 'Reached a 3-day streak.', locked: (base.streak < 3) },
                { icon: '👑', name: '10x Engineer', desc: 'Reached Achiever Level.', locked: (base.level !== 'Achiever') }
            );
        } else if (currentCat.includes('Exam') || currentCat.includes('Govt')) {
            allAchievements.push(
                { icon: '📖', name: 'First Chapter', desc: 'Completed your first study block.', locked: false },
                { icon: '🔥', name: 'Relentless Student', desc: 'Reached a 3-day study streak.', locked: (base.streak < 3) },
                { icon: '🎓', name: 'Rank Holder', desc: 'Reached Achiever Level.', locked: (base.level !== 'Achiever') }
            );
        } else if (currentCat.includes('Cook')) {
            allAchievements.push(
                { icon: '🔪', name: 'First Slice', desc: 'Completed your first cooking prep.', locked: false },
                { icon: '🔥', name: 'Sizzling Streak', desc: 'Cooked for 3 days straight.', locked: (base.streak < 3) },
                { icon: '👨‍🍳', name: 'Master Chef Mode', desc: 'Activated Storm Mode 5 times.', locked: true }
            );
        } else {
            allAchievements.push(
                { icon: '🌱', name: `Begin ${currentCat}`, desc: `Started ${currentCat}.`, locked: false },
                { icon: '🔥', name: `Streak in ${currentCat}`, desc: 'Reached a 3-day streak.', locked: (base.streak < 3) },
                { icon: '👑', name: `${currentCat} Mastery`, desc: 'Reached Achiever Level.', locked: (base.level !== 'Achiever') }
            );
        }
    });

    if (allAchievements.length > 5) {
        achievements = allAchievements.slice(0, 5);
    } else {
        achievements = allAchievements;
        const filler = [
            { icon: '⚡', name: 'Stormbringer', desc: 'Activated Storm Mode 5 times.', locked: true },
            { icon: '🏆', name: 'Dedicated', desc: 'Reached Achiever Level.', locked: (base.level !== 'Achiever') },
            { icon: '🎖️', name: 'Consistency', desc: 'Logged mood for 7 days straight.', locked: true }
        ];
        let j = 0;
        while (achievements.length < 5 && j < filler.length) {
            achievements.push(filler[j]);
            j++;
        }
    }

    const container = document.getElementById('achievementsGrid') || document.getElementById('badgeContainer');
    if (!container) return;
    container.innerHTML = achievements.map((a, i) => `
        <div class="achievement-card ${a.locked ? 'locked' : ''} fade-in" style="animation-delay:${i * 0.1}s">
            <div class="text-4xl mb-2">${a.icon}</div>
            <div class="font-bold text-sm mb-1">${a.name}</div>
            <div class="text-xs text-secondary">${a.desc}</div>
            ${a.locked ? '<div class="text-xs text-danger mt-2">🔒 Locked</div>' : '<div class="text-xs text-success mt-2">⭐ Unlocked</div>'}
        </div>
    `).join('');
}

function fetchAnalytics() {
    const base = STATE.stats;
    const completedTasks = STATE.tasks.filter(t => t.status === 'completed');
    const totalTasks = STATE.tasks.length;

    // Gamified Analytics calculations
    const xpEarnedToday = completedTasks.reduce((sum, t) => sum + t.xp_reward, 0);
    // Mocking 7-day stats based on current session
    const totalXpEarned = base.xp > 0 ? base.xp : xpEarnedToday * (base.streak > 0 ? base.streak : 1);

    const missed = totalTasks - completedTasks.length;
    const rate = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

    // Mock perfect days based on streak or completion rate
    const perfectDays = rate === 100 ? base.streak + 1 : base.streak;

    animateValue(document.getElementById('gainValue'), 0, totalXpEarned, 1500);
    animateValue(document.getElementById('lossValue'), 0, missed, 1000);

    // Animate completion rate and perfect days
    animateValue(document.getElementById('completionRate'), 0, rate, 1200, '%');
    animateValue(document.getElementById('perfectDays'), 0, perfectDays, 1000);
}

async function fetchLeaderboard() {
    let userRank = '--';
    const container = document.getElementById('leaderboardContent') || document.getElementById('multiLeaderboardData');
    const podiumEl = document.getElementById('podiumDisplay');
    const listEl = document.getElementById('multiLeaderboardData');
    if (!container) return;
    
    let leaderboardData = [];

    try {
        const res = await apiCall('dashboard/leaderboard.php');
        if (res.data) leaderboardData = res.data;
    } catch (e) {
        if (STATE.useMock) {
            leaderboardData = [
                { name: 'AlexTheGreat', level: 'Titan', xp: 14500, isUser: false },
                { name: 'FitnessFreak99', level: 'Achiever', xp: 12200, isUser: false },
                { name: 'CodeNinja', level: 'Master', xp: 11800, isUser: false },
                { name: 'ZenMaster', level: 'Performer', xp: 9500, isUser: false },
                { name: 'NightOwl', level: 'Performer', xp: 8200, isUser: false },
                { name: STATE.preferences?.custom_name || 'You', level: STATE.stats.level, xp: STATE.stats.xp || 500, isUser: true }
            ];
            // Generate 25 extra mock competitors to make the list 30+
            const prefixes = ['Pro', 'Iron', 'Shadow', 'Neo', 'Cyber', 'Tech', 'Fit', 'Gym', 'Study', 'Zen'];
            const badges = ['Hunter', 'Ninja', 'Guru', 'Master', 'Bot', 'Beast', 'Runner', 'Fox', 'Wolf', 'Hero'];
            for (let i = 0; i < 25; i++) {
                const name = prefixes[Math.floor(Math.random()*prefixes.length)] + badges[Math.floor(Math.random()*badges.length)] + Math.floor(Math.random()*99);
                leaderboardData.push({
                    name: name,
                    level: (i < 5) ? 'Achiever' : (i < 15 ? 'Performer' : 'Beginner'),
                    xp: Math.floor(Math.random() * 8000) + 100,
                    isUser: false
                });
            }
        } else {
            if (container.tagName === 'TBODY') {
                container.innerHTML = '<tr><td colspan="4" class="text-secondary text-center">Failed to load leaderboard.</td></tr>';
            } else {
                container.innerHTML = '<p class="text-secondary text-center">Failed to load leaderboard.</p>';
            }
            return;
        }
    }

    // --- Render Gamified Leaderboard ---
    leaderboardData.sort((a, b) => b.xp - a.xp);

    // If it's the old table format (unlikely on dashboard, but safe guard)
    if (container.tagName === 'TBODY') {
        container.innerHTML = leaderboardData.map((user, index) => {
            if (user.isUser) userRank = index + 1;
            return `
                <tr class="${user.isUser ? 'bg-primary text-white' : ''}">
                    <td>#${index + 1}</td>
                    <td class="font-medium">${user.name}</td>
                    <td class="text-secondary">${user.level}</td>
                    <td class="font-bold text-electric-blue">${user.xp} XP</td>
                </tr>
            `;
        }).join('');
    } else {
        // New Array Layout
        if (!listEl) return;
        
        // Extract top 5 for Podium
        const top5 = leaderboardData.slice(0, 5);
        const rest = leaderboardData.slice(5);

        // Reorder top5 so Rank 1 is in the middle (e.g. 4, 2, 1, 3, 5 visual order)
        let visualPodium = [];
        if (top5.length >= 5) visualPodium = [top5[4], top5[1], top5[0], top5[2], top5[3]];
        else if (top5.length === 4) visualPodium = [top5[1], top5[0], top5[2], top5[3]];
        else if (top5.length === 3) visualPodium = [top5[1], top5[0], top5[2]];
        else visualPodium = top5;

        // Create a mapping of original rank to visual item to keep numbers correct
        const getRankInfo = (user) => {
            const exactRank = leaderboardData.indexOf(user) + 1;
            
            // Heights
            let h = '150px';
            if (exactRank === 2) h = '120px';
            if (exactRank === 3) h = '95px';
            if (exactRank === 4) h = '75px';
            if (exactRank === 5) h = '60px';

            // Gradients
            let bg = 'background: linear-gradient(180deg, #f59e0b, #b45309);'; // Gold
            if (exactRank === 2) bg = 'background: linear-gradient(180deg, #94a3b8, #475569);'; // Silver
            if (exactRank === 3) bg = 'background: linear-gradient(180deg, #b45309, #78350f);'; // Bronze
            if (exactRank === 4) bg = 'background: linear-gradient(180deg, #0ea5e9, #0284c7);'; // Blue Iron
            if (exactRank === 5) bg = 'background: linear-gradient(180deg, #ef4444, #b91c1c);'; // Red Iron
            
            // Image Maps
            let img = 'assets/img/gold.png';
            if (exactRank === 2) img = 'assets/img/silver.png';
            if (exactRank === 3) img = 'assets/img/bronze.png';
            if (exactRank === 4) img = 'assets/img/rank4.png';
            if (exactRank === 5) img = 'assets/img/rank5.png';

            return { rank: exactRank, height: h, background: bg, image: img };
        };

        if (podiumEl) {
            podiumEl.innerHTML = visualPodium.map((u, i) => {
                const info = getRankInfo(u);
                
                // Track user rank if they are in top 5
                if (u.isUser) userRank = info.rank;

                return `
                    <div class="podium-place" style="animation-delay:${info.rank*0.15}s; align-items: center;">
                        <img src="${info.image}" alt="Champion Mascot" class="champion-mascot" />
                        <div class="podium-name">${u.name} ${u.isUser?'<br><span class="text-xs text-electric-blue">YOU</span>':''}</div>
                        <div class="podium-block" style="height: ${info.height}; ${info.background}">
                            <div class="podium-rank">${info.rank}</div>
                            <div class="podium-xp">${u.xp} XP</div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        // Render Rest of List
        listEl.innerHTML = rest.map((u, i) => {
            const actualRank = i + 6;
            if (u.isUser) userRank = actualRank;
            return `
                <div class="leader-item ${u.isUser ? 'is-user' : ''} flex justify-between p-3 rounded slide-up" style="animation-delay:${i*0.1}s; margin-bottom: 0.5rem;">
                    <div class="flex items-center gap-4">
                        <div class="leader-rank-badge">#${actualRank}</div>
                        <div>
                            <div class="font-bold ${u.isUser?'text-white':'text-secondary'} text-lg">${u.name} ${u.isUser?'<span class="text-xs bg-electric px-2 py-1 rounded ml-2 shadow-lg">YOU</span>':''}</div>
                            <div class="text-sm opacity-80 mt-1">${u.level}</div>
                        </div>
                    </div>
                    <div class="flex items-center font-bold text-electric-blue text-xl bg-black bg-opacity-20 px-3 py-1 rounded-lg border border-electric opacity-80">
                        ${u.xp} <i class="fa-solid fa-bolt ml-2 text-warning"></i>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Update user profile badge
    const badgeElem = document.getElementById('rankBadge');
    if (badgeElem && userRank !== '--') badgeElem.innerText = userRank;
}

window.completeTask = async function (id) {
    try {
        const res = await apiCall('habits/complete.php', 'POST', { goal_id: id });
        showToast(`Task Crushed! +${res.xp_earned} XP ⚡`, 'success');
        await refreshDashboardState();
    } catch (e) {
        if (STATE.useMock) {
            const task = STATE.tasks.find(x => x.id === id);
            if (task) {
                task.status = 'completed';
                STATE.stats.xp += 20;
                showToast(`Task Crushed! +20 XP ⚡`, 'success');
                await refreshDashboardState();
            }
        }
    }
}

let xpChartInstances = [];
let taskChartInstances = [];

function renderCharts(data) {
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    // Cleanup old charts
    xpChartInstances.forEach(c => c.destroy());
    xpChartInstances = [];
    taskChartInstances.forEach(c => c.destroy());
    taskChartInstances = [];

    // XP Charts Setup
    const xpCanvases = document.querySelectorAll('.xp-chart-canvas, #weeklyProductivityChart, #xpChart');
    xpCanvases.forEach(xpCanvas => {
        const ctxXp = xpCanvas.getContext('2d');
        const inst = new Chart(ctxXp, {
            type: 'line',
            data: {
                labels: data.xp_chart.labels,
                datasets: [{
                    label: 'XP Earned',
                    data: data.xp_chart.data,
                    borderColor: '#0ea5e9',
                    backgroundColor: 'rgba(14, 165, 233, 0.15)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#8b5cf6',
                    pointBorderWidth: 2,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.03)' } },
                    x: { grid: { color: 'rgba(255,255,255,0.03)' } }
                },
                plugins: { legend: { display: false } }
            }
        });
        xpChartInstances.push(inst);
    });

    // Task Donut
    const taskCanvases = document.querySelectorAll('.task-chart-canvas, #habitCompletionChart, #taskChart');
    taskCanvases.forEach(taskCanvas => {
        const ctxTask = taskCanvas.getContext('2d');
        const l = data.task_distribution.map(d => d.type);
        const v = data.task_distribution.map(d => d.count);
        const cols = ['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b'];

        const inst = new Chart(ctxTask, {
            type: 'doughnut',
            data: {
                labels: l.length ? l : ['No Tasks'],
                datasets: [{
                    data: v.length ? v : [1],
                    backgroundColor: v.length ? cols : ['rgba(255,255,255,0.05)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '75%',
                plugins: { legend: { position: 'right' } }
            }
        });
        taskChartInstances.push(inst);
    });

    // Streak Pie Chart
    const streakCanvas = document.getElementById('streakPieChart');
    if (streakCanvas) {
        const ctxStreak = streakCanvas.getContext('2d');
        const streakData = [data.xp_chart.data.reduce((a,b)=>a+b,0), 300]; // Mocking Gain vs Loss data for pure demo

        new Chart(ctxStreak, {
            type: 'pie',
            data: {
                labels: ['Gains', 'Losses'],
                datasets: [{
                    data: streakData,
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderWidth: 2,
                    borderColor: '#141b2d'
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: '#f8fafc' } } }
            }
        });
    }
}

// --- FOCUS MODE ---
let focusInterval = null;
let focusSeconds = 25 * 60;

window.prepFocusMode = function (taskName) {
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

window.startFocusMode = function () {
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

window.stopFocusMode = function (success = false) {
    clearInterval(focusInterval);
    document.getElementById('startFocusBtn').classList.remove('hidden');
    document.getElementById('stopFocusBtn').classList.add('hidden');
    document.removeEventListener("visibilitychange", handleVisibilityChangeFocus, false);

    if (document.fullscreenElement) {
        document.exitFullscreen();
    }

    if (success) {
        showToast("Focus session completed! Great work ⚡", "success");
        triggerConfetti();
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



// --- UTILITIES ---
function initTheme() {
    const btn = document.getElementById('themeToggle');
    const saved = localStorage.getItem('ss_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);

    btn?.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme');
        const nxt = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', nxt);
        localStorage.setItem('ss_theme', nxt);
    });
}

function showToast(msg, type = 'success') {
    const box = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = msg;
    box.appendChild(t);
    setTimeout(() => {
        t.classList.add('hiding');
        setTimeout(() => t.remove(), 300);
    }, 3000);
}

function animateValue(obj, start, end, duration, suffix = '') {
    if (!obj) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start) + suffix;
        if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
}

function triggerConfetti() {
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
    confetti(Object.assign({}, defaults, { particleCount: 100, origin: { y: 0.6 } }));
}

// --- HABITS & CHALLENGES (MODALS) ---
window.openHabitModal = function () { 
    const m = document.getElementById('habitModal'); 
    m.classList.remove('hidden'); 
    m.style.display = 'flex'; 
}
window.openChallengeModal = function () { 
    const m = document.getElementById('challengeModal'); 
    m.classList.remove('hidden'); 
    m.style.display = 'flex'; 
}

window.submitNewHabit = async function () {
    const catId = document.getElementById('newHabitCategory').value;
    const title = document.getElementById('newHabitTitle').value;
    const timeVal = document.getElementById('newHabitTime').value;

    if (!title) return showToast("Title required", "error");

    let formattedTime = '';
    if (timeVal) {
        const [h, m] = timeVal.split(':');
        const hour = parseInt(h);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        formattedTime = `${hour12.toString().padStart(2, '0')}:${m} ${ampm}`;
    }

    try {
        const result = await apiCall('tasks/manage.php', 'POST', { category_id: catId, title: title, time: formattedTime });
        if (result.status === 'success') {
            document.getElementById('habitModal').style.display = 'none';
            showToast('Habit Created!');
            refreshDashboardState(); // Refetch
        }
    } catch (e) {
        if (STATE.useMock) {
            document.getElementById('habitModal').style.display = 'none';
            showToast('Habit Created! (Demo Mode)');
            
            STATE.tasks.push({ 
                id: Date.now(), 
                title: title, 
                type: 'skill', 
                time: formattedTime,
                xp_reward: 20, 
                status: 'pending', 
                category_name: 'Custom' 
            });

            // Sort tasks chronologically if they have times
            STATE.tasks.sort((a, b) => {
                if (!a.time) return 1;
                if (!b.time) return -1;
                const parseTime = (tstr) => {
                    const match = tstr.match(/(\d+):(\d+)\s*(AM|PM)/i);
                    if (!match) return 0;
                    let h = parseInt(match[1]);
                    if (match[3].toUpperCase() === 'PM' && h < 12) h += 12;
                    if (match[3].toUpperCase() === 'AM' && h === 12) h = 0;
                    return h * 60 + parseInt(match[2]);
                };
                return parseTime(a.time) - parseTime(b.time);
            });

            refreshDashboardState();
        }
    }
}

window.submitNewChallenge = async function () {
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
    } catch (e) {
        if (STATE.useMock) {
            document.getElementById('challengeModal').style.display = 'none';
            showToast('Challenge Online! (Demo Mode)');
            fetchChallenges();
        }
    }
}

window.fetchChallenges = async function () {
    try {
        const data = await apiCall('game/challenges.php');
        renderChallenges(data.challenges || []);
    } catch (e) {
        if (STATE.useMock) {
            const customName = STATE.preferences?.custom_name;
            const catName = customName || STATE.preferences?.category_name || STATE.availableCategories?.find(c => c.id == STATE.preferences?.category_id)?.name || 'General';
            const firstCat = catName.split(',')[0].trim() || 'General';
            
            let mockChallenges = [
                { id: 101, title: `7-Day ${firstCat} Binge`, category_name: firstCat, category_icon: '🎯', participants: Math.floor(Math.random() * 100) + 20, duration_days: 7, joined: 0 },
                { id: 102, title: `30-Day ${firstCat} Mastery`, category_name: firstCat, category_icon: '🏆', participants: Math.floor(Math.random() * 200) + 50, duration_days: 30, joined: 1, progress_days: 12 }
            ];
            
            // Add a secondary random one just to fill it out
            if (firstCat !== 'Coding') {
                mockChallenges.push({ id: 103, title: '7-Day Code Binge', category_name: 'Coding', category_icon: '💻', participants: 42, duration_days: 7, joined: 0 });
            } else {
                mockChallenges.push({ id: 103, title: '30-Day Aesthetic', category_name: 'Fitness', category_icon: '💪', participants: 128, duration_days: 30, joined: 0 });
            }
            
            renderChallenges(mockChallenges);
        }
    }
}

function renderChallenges(challenges) {
    const container = document.getElementById('challengesContainer');
    if (!container) return;

    if (challenges.length === 0) {
        container.innerHTML = '<p class="text-secondary text-center" style="grid-column: 1/-1;">No community challenges active. Create one!</p>';
        return;
    }

    let html = '';
    challenges.forEach(c => {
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
    container.innerHTML = html;
}

window.joinChallenge = async function (id) {
    try {
        const r = await apiCall('game/challenges.php', 'POST', { action: 'join', challenge_id: id });
        if (r.status === 'success') {
            fetchChallenges();
            showToast("Joined challenge successfully!");
        }
    } catch (e) {
        if (STATE.useMock) {
            showToast("Joined challenge successfully! (Demo Mode)", "success");
            fetchChallenges();
        }
    }
}


