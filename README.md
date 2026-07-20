# StreakStorm

**Build Your Winning Habit.**

StreakStorm is a gamified productivity and career-building platform that transforms daily discipline into a game-like growth system. Designed for college students, aspirants, fitness enthusiasts, and professionals.

## 🌟 Core Features
- **Gamified Growth**: Earn XP by completing tasks, unlock levels from *Beginner* to *Legend*.
- **Smart Timetable Generation**: Automated daily tasks based on user goals, available hours, and category (Coding, Fitness, Exams, etc.).
- **Storm Mode ⚡**: Complete all daily tasks to trigger lightning animations and bonus XP loops.
- **Well-being Tracking**: Daily mood, sleep, and energy monitoring.
- **Analytics Dashboard**: Weekly XP charts and task distribution graphs powered by Chart.js.
- **Premium UI**: Storm-themed electric blue and neon purple color palette with sleek glassmorphism design.

## 🛠 Tech Stack
- **Frontend**: HTML5, Vanilla CSS3 (Custom Variables, Flexbox, CSS Grid), Vanilla JavaScript, Chart.js, canvas-confetti.
- **Backend**: Native PHP 8+ (PDO, Sessions, Secure Password Hashing).
- **Database**: MySQL (Relational, Normalized).

## 🚀 Local Setup & Deployment Instructions

### Prerequisites
- PHP 7.4 or higher
- MySQL / MariaDB (via XAMPP, WAMP, or standalone)
- A web server (Apache/Nginx) or use PHP's built-in server.

### 1. Database Configuration
1. Open your MySQL client (e.g., phpMyAdmin or command line).
2. Create a new database named `streakstorm_db`.
3. Import the schema running this command or executing the file in your SQL client:
   ```bash
   mysql -u root -p streakstorm_db < database/schema.sql
   ```
4. Configure the database credentials in `api/config/database.php` if your local environment utilizes a password for the `root` user.
   ```php
   define('DB_USER', 'root');
   define('DB_PASS', ''); // Set your DB password here
   ```

### 2. Running the Application
**Option A: Using PHP Built-in Server (Recommended for quick testing)**
1. Open your terminal in the root directory of the project.
2. If your router setup requires URL rewriting to map root requests to `views/`, use the provided `router.php`. (Created in next step).
3. Start the server:
   ```bash
   php -S localhost:8000 router.php
   ```
4. Visit `http://localhost:8000` in your web browser.

**Option B: Using XAMPP/WAMP (Apache)**
1. Move the `StreakStrom` folder into your `htdocs` or `www` directory.
2. Configure Apache to point the document root to this folder, or access it directly via `http://localhost/StreakStrom`.
3. You may need to create an `.htaccess` file if you want to map routes cleanly, but the base `.html` pages and `/api/` folders are structured functionally.

### 3. Usage Flow
- **Registration**: Start at the landing page and register a new account.
- **Onboarding**: Choose a category (e.g., College Coding) and set your daily available hours.
- **Dashboard**: View your randomly generated tasks for the day based on your selected category.
- **Completion**: Click "Complete" on a task to see XP gain, streak calculation, and potential UI animations (Confetti on Level up!).

## 📁 Project Structure
```text
StreakStrom/
├── api/                  # PHP Backend 
│   ├── auth/             # Login, Register, Session management
│   ├── config/           # Database PDO connection
│   ├── dashboard/        # Chart stats and mood tracking
│   ├── game/             # Gamification logic (XP, Levels, Streaks)
│   ├── tasks/            # Daily task generation and completion
│   └── user/             # Preferences and Categories
├── assets/               # Frontend Assets
│   ├── css/              # Glassmorphism and animations
│   └── js/               # Frontend logic (AJAX calls)
├── database/             # MySQL schemas
├── views/                # HTML Templates (index, setup, dashboard)
└── README.md             # This documentation
```

---
*Developed as a premier productivity platform suitable for college submission and live hosting.*
