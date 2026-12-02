-- Math Dictionary Book - MySQL 8
CREATE DATABASE IF NOT EXISTS math_dictionary CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE math_dictionary;

CREATE TABLE IF NOT EXISTS categories (
  id   TINYINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL UNIQUE
);
INSERT IGNORE INTO categories (name) VALUES ('Algebra'), ('Calculus'), ('Trigonometry'), ('Probability'), ('Statistics'),
  ('Number Theory'), ('Discrete Mathematics'), ('Mathematical Logic'), ('Linear Algebra'), ('Mathematical Proofs'), ('Geometry');

CREATE TABLE IF NOT EXISTS terms (
  id                 INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  english_term       VARCHAR(255) NOT NULL,
  vietnamese_meaning VARCHAR(255) NOT NULL,
  ipa                VARCHAR(255) NULL,
  category_id        TINYINT UNSIGNED NOT NULL,
  definition_en      TEXT NULL,
  definition_vi      TEXT NULL,
  example            TEXT NULL,
  geogebra_url       VARCHAR(500) NULL,   -- link GeoGebra riêng (tùy chọn); trống thì dùng link tìm kiếm theo tên
  first_letter       CHAR(1) GENERATED ALWAYS AS (UPPER(LEFT(english_term, 1))) STORED,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_term_category (english_term, category_id),
  KEY idx_letter (first_letter),
  KEY idx_vi (vietnamese_meaning),
  CONSTRAINT fk_term_category FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Nhật ký các lần upload của admin
CREATE TABLE IF NOT EXISTS import_logs (
  id         INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  file_name  VARCHAR(255) NOT NULL,
  mode       ENUM('merge','replace') NOT NULL,
  inserted   INT NOT NULL DEFAULT 0,
  skipped    INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Bookmark lưu ở localStorage của trình duyệt (không cần tài khoản người dùng).
