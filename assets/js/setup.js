// assets/js/setup.js

let selectedCategoryId = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Verify session
    try {
        await apiCall('auth/check_session.php');
        document.getElementById('setupCard').style.display = 'block';
    } catch (e) {
        window.location.href = 'index.html';
        return;
    }

    // Load Categories
    try {
        const res = await apiCall('user/categories.php');
        const grid = document.getElementById('categoryGrid');

        res.data.forEach(cat => {
            const div = document.createElement('div');
            div.className = 'category-card';
            div.dataset.id = cat.id;
            div.innerHTML = `
                <div class="category-icon">${cat.icon}</div>
                <div class="category-name">${cat.name}</div>
            `;

            div.addEventListener('click', () => {
                document.querySelectorAll('.category-card').forEach(c => c.classList.remove('selected'));
                div.classList.add('selected');
                selectedCategoryId = cat.id;
            });

            grid.appendChild(div);
        });
    } catch (e) {
        // Handle error handled in utility
    }

    // Form submission
    const form = document.getElementById('setupForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!selectedCategoryId) {
            showToast('Please select a category', 'error');
            return;
        }

        const payload = {
            category_id: selectedCategoryId,
            target_goal: document.getElementById('targetGoal').value,
            available_hours: document.getElementById('availableHours').value,
            difficulty: document.getElementById('difficulty').value
        };

        try {
            await apiCall('user/preferences.php', 'POST', payload);
            showToast('Setup Complete! Generating Tasks...', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } catch (error) {
            // Notifications handled in utility
        }
    });
});
