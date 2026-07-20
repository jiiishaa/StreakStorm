<?php
require_once __DIR__ . '/api/config/database.php';
try {
    $db = Database::getConnection();
    $sql = file_get_contents(__DIR__ . '/database/migration_multi_category.sql');
    $db->exec($sql);
    echo "Migration successfully executed.\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
