<?php
// router.php
// This simple router allows testing via PHP's built-in web server.
// Usage: php -S localhost:8000 router.php

$path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);

// Serve static assets correctly
if (preg_match('/\.(?:png|jpg|jpeg|gif|css|js)$/', $path)) {
    return false;
}

// Route API calls directly
if (strpos($path, '/api/') === 0) {
    include __DIR__ . $path;
    return;
}

// Map root URLs to views/
switch ($path) {
    case '/':
    case '/index.html':
        include 'views/index.html';
        break;
    case '/setup.html':
        include 'views/setup.html';
        break;
    case '/dashboard.html':
        include 'views/dashboard.html';
        break;
    default:
        // Attempt to serve file if it exists, else return 404
        if (file_exists(__DIR__ . $path)) {
            return false;
        } else {
            http_response_code(404);
            echo "404 Not Found";
        }
        break;
}
?>
