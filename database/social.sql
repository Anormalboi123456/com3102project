-- ============================================================
-- HSU Student App — Social Networking Tables
-- Import into phpMyAdmin after user_accounts.sql
-- ============================================================

USE hsu_student_app;

-- ---------- FRIENDSHIPS ----------
CREATE TABLE IF NOT EXISTS friendships (
  friendship_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  requester_username VARCHAR(80) NOT NULL,
  addressee_username VARCHAR(80) NOT NULL,
  status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_friend_pair (requester_username, addressee_username),
  INDEX idx_addressee_status (addressee_username, status),
  INDEX idx_requester_status (requester_username, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- ASSIGNMENT REFERENCES ----------
CREATE TABLE IF NOT EXISTS assignment_references (
  reference_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  module_code VARCHAR(32) NULL,
  reference_type ENUM('Book', 'Article', 'Website', 'Video', 'Other') NOT NULL DEFAULT 'Website',
  url VARCHAR(500) NULL,
  description TEXT NULL,
  shared_by VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ref_module (module_code),
  INDEX idx_ref_shared_by (shared_by),
  INDEX idx_ref_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- SEED REFERENCES (only if empty) ----------
INSERT INTO assignment_references (title, module_code, reference_type, url, description, shared_by)
SELECT * FROM (
  SELECT
    'Next.js Official Documentation' AS title,
    'COM3102' AS module_code,
    'Website' AS reference_type,
    'https://nextjs.org/docs' AS url,
    'Best starting point for App Router, server components, and routing.' AS description,
    's2024001' AS shared_by
  UNION ALL
  SELECT
    'PHP PDO Tutorial – Prepared Statements',
    'COM3102',
    'Article',
    'https://www.php.net/manual/en/book.pdo.php',
    'Official guide on using PDO safely with MariaDB.',
    's2023005'
  UNION ALL
  SELECT
    'Designing Web APIs (O''Reilly)',
    'COM3102',
    'Book',
    NULL,
    'Good reference for REST design, authentication, and error handling.',
    's2024001'
  UNION ALL
  SELECT
    'Introduction to Business Analytics',
    'BBA1001',
    'Website',
    'https://www.investopedia.com/terms/b/business-analytics.asp',
    'Clear overview useful for Year 1 BBA assignments.',
    's2023005'
) AS seed_refs
WHERE NOT EXISTS (SELECT 1 FROM assignment_references LIMIT 1);
