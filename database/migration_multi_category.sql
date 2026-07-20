-- Migration script for Multi-Category System features
USE streakstorm_db;

-- Habits Table
CREATE TABLE IF NOT EXISTS Habits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES Categories(id) ON DELETE CASCADE
);

-- Category_Streaks Table
CREATE TABLE IF NOT EXISTS Category_Streaks (
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    current_streak INT DEFAULT 0,
    highest_streak INT DEFAULT 0,
    last_activity_date DATE,
    PRIMARY KEY (user_id, category_id),
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES Categories(id) ON DELETE CASCADE
);

-- Daily_Goals Table (Replaces generic Tasks logic for new multi-dash)
CREATE TABLE IF NOT EXISTS Daily_Goals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    habit_id INT NOT NULL,
    scheduled_for DATE NOT NULL,
    status ENUM('pending', 'completed') DEFAULT 'pending',
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (habit_id) REFERENCES Habits(id) ON DELETE CASCADE,
    UNIQUE KEY user_habit_date_unique (user_id, habit_id, scheduled_for)
);

-- Challenges Table
CREATE TABLE IF NOT EXISTS Challenges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    category_id INT NOT NULL,
    duration_days INT NOT NULL,
    creator_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES Categories(id) ON DELETE CASCADE,
    FOREIGN KEY (creator_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- User_Challenges Table
CREATE TABLE IF NOT EXISTS User_Challenges (
    user_id INT NOT NULL,
    challenge_id INT NOT NULL,
    progress_days INT DEFAULT 0,
    status ENUM('active', 'completed', 'failed') DEFAULT 'active',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, challenge_id),
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (challenge_id) REFERENCES Challenges(id) ON DELETE CASCADE
);
