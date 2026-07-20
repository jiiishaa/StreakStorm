-- StreakStorm Database Schema

CREATE DATABASE IF NOT EXISTS streakstorm_db;
USE streakstorm_db;

-- Users Table
CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    current_level VARCHAR(20) DEFAULT 'Beginner',
    total_xp INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE IF NOT EXISTS Categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    icon VARCHAR(100)
);

-- Pre-populate some popular categories
INSERT IGNORE INTO Categories (name, description, icon) VALUES
('College Coding', 'Build tech projects and learn coding languages', '💻'),
('Public Exams', 'UPSC, SSC, State PSC preparation', '📚'),
('Fitness', 'Bodybuilding, sports training, general fitness', '💪'),
('Music/Arts', 'Learn instruments, dance, cooking', '🎨'),
('Professional Career', 'Upskilling, networking, job prep', '🚀');

-- User Preferences Table (Links users, goals, daily hours and categories)
CREATE TABLE IF NOT EXISTS User_Preferences (
    user_id INT PRIMARY KEY,
    category_id INT NOT NULL,
    target_goal TEXT,
    available_hours DECIMAL(4, 2) DEFAULT 2.0,
    difficulty VARCHAR(20) DEFAULT 'Medium',
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES Categories(id)
);

-- Tasks Table
CREATE TABLE IF NOT EXISTS Tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    type ENUM('study', 'workout', 'skill', 'revision', 'reflection', 'meditation') NOT NULL,
    xp_reward INT DEFAULT 20,
    status ENUM('pending', 'completed') DEFAULT 'pending',
    scheduled_for DATE NOT NULL,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- XP Logging Table (To track point history)
CREATE TABLE IF NOT EXISTS XP_Log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    xp_gained INT NOT NULL,
    reason VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Streak Records Table
CREATE TABLE IF NOT EXISTS Streak_Record (
    user_id INT PRIMARY KEY,
    current_streak INT DEFAULT 0,
    highest_streak INT DEFAULT 0,
    last_activity_date DATE,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Mood Tracking Table
CREATE TABLE IF NOT EXISTS Mood_Log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    mood_score INT NOT NULL CHECK (mood_score BETWEEN 1 AND 5), -- 1(Terrible) to 5(Great)
    energy_level INT NOT NULL CHECK (energy_level BETWEEN 1 AND 5),
    sleep_hours DECIMAL(4, 2),
    logged_at DATE NOT NULL,
    UNIQUE KEY user_date_unique (user_id, logged_at),
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Achievements definitions
CREATE TABLE IF NOT EXISTS Achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    badge_icon VARCHAR(100),
    requirement_type VARCHAR(50), -- e.g., 'total_xp', 'streak', 'tasks_completed'
    requirement_value INT NOT NULL
);

-- Insert base achievements
INSERT IGNORE INTO Achievements (name, description, badge_icon, requirement_type, requirement_value) VALUES
('First Blood', 'Complete your very first task', '🎯', 'tasks_completed', 1),
('Bronze Streak', 'Maintain a 7-day streak', '🥉', 'streak', 7),
('Silver Streak', 'Maintain a 30-day streak', '🥈', 'streak', 30),
('Gold Streak', 'Maintain a 100-day streak', '🥇', 'streak', 100),
('Storm Mode Initiated', 'Complete all daily tasks', '⚡', 'storm_mode', 1);

-- Link users to unlocked achievements
CREATE TABLE IF NOT EXISTS User_Achievements (
    user_id INT,
    achievement_id INT,
    unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, achievement_id),
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (achievement_id) REFERENCES Achievements(id) ON DELETE CASCADE
);

-- Career Progress Tracking
CREATE TABLE IF NOT EXISTS Career_Progress (
    user_id INT PRIMARY KEY,
    category_id INT,
    milestones_completed INT DEFAULT 0,
    progress_percent DECIMAL(5, 2) DEFAULT 0.00,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES Categories(id)
);
