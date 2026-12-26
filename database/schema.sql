-- ============================================================================
-- CivicPulse AI - MySQL Database Schema (Phase 4)
-- Database: civicpulse_db
-- Compatible with MySQL 8.0+ / MySQL Workbench
-- ============================================================================

CREATE DATABASE IF NOT EXISTS civicpulse_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE civicpulse_db;

-- 1. Users (Citizens & Municipal Administrators)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('citizen', 'admin') NOT NULL DEFAULT 'citizen',
  city VARCHAR(100) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Municipal Departments
CREATE TABLE IF NOT EXISTS departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL UNIQUE,
  head_name VARCHAR(120) DEFAULT NULL,
  contact_email VARCHAR(160) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Civic Issue Categories
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  department_id INT NOT NULL,
  default_priority ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  CONSTRAINT fk_categories_department
    FOREIGN KEY (department_id) REFERENCES departments(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 4. Civic Complaints
CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tracking_id VARCHAR(24) NOT NULL UNIQUE,
  user_id INT DEFAULT NULL,
  category_id INT NOT NULL,
  department_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(255) NOT NULL,
  coordinates VARCHAR(80) DEFAULT NULL,
  priority ENUM('Critical', 'High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  priority_score TINYINT UNSIGNED NOT NULL DEFAULT 50,
  ai_confidence DECIMAL(4, 2) DEFAULT NULL,
  ai_reason VARCHAR(255) DEFAULT NULL,
  is_duplicate BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('Submitted', 'In Progress', 'Resolved') NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_complaints_status (status),
  INDEX idx_complaints_tracking (tracking_id),
  CONSTRAINT fk_complaints_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_complaints_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_complaints_department
    FOREIGN KEY (department_id) REFERENCES departments(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 5. Complaint Status Audit Logs
CREATE TABLE IF NOT EXISTS complaint_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  status ENUM('Submitted', 'In Progress', 'Resolved') NOT NULL,
  note VARCHAR(255) DEFAULT NULL,
  changed_by VARCHAR(120) DEFAULT 'System',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_logs_complaint
    FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- 6. Photo / Media Attachments
CREATE TABLE IF NOT EXISTS attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  file_name VARCHAR(255) DEFAULT 'issue-photo.jpg',
  file_data LONGTEXT NOT NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_attachments_complaint
    FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- ============================================================================
-- Seed Data (Demo Accounts, Departments, Categories & Sample Complaints)
-- Demo password for seeded users: demo1234
-- ============================================================================

INSERT IGNORE INTO users (id, full_name, email, password_hash, role, city) VALUES
  (1, 'Aarav Sharma', 'citizen@civicpulse.local', 'civicpulse_salt_2026:d9a6e458b239e72b3218cc36ce698f70920a865e6354c70724ae032b02570d93', 'citizen', 'Bengaluru'),
  (2, 'Municipal Admin', 'admin@civicpulse.local', 'civicpulse_salt_2026:d9a6e458b239e72b3218cc36ce698f70920a865e6354c70724ae032b02570d93', 'admin', 'Bengaluru');

INSERT IGNORE INTO departments (id, code, name, head_name, contact_email) VALUES
  (1, 'DEPT-RD', 'Roads & Infrastructure', 'Eng. Rajesh Kulkarni', 'roads@civicpulse.local'),
  (2, 'DEPT-SW', 'Sanitation & Waste', 'Dr. Kavita Deshmukh', 'sanitation@civicpulse.local'),
  (3, 'DEPT-WS', 'Water Supply', 'Eng. Suresh Nair', 'water@civicpulse.local'),
  (4, 'DEPT-EL', 'Electrical & Lighting', 'Eng. Ananya Rao', 'electrical@civicpulse.local'),
  (5, 'DEPT-DR', 'Drainage & Sewage', 'Eng. Vivek Menon', 'drainage@civicpulse.local');

INSERT IGNORE INTO categories (id, name, department_id, default_priority) VALUES
  (1, 'Potholes', 1, 'High'),
  (2, 'Garbage', 2, 'Medium'),
  (3, 'Water Leakage', 3, 'High'),
  (4, 'Streetlight', 4, 'Medium'),
  (5, 'Drainage', 5, 'High');

INSERT IGNORE INTO complaints
  (id, tracking_id, user_id, category_id, department_id, title, description, location, coordinates, priority, priority_score, ai_confidence, ai_reason, is_duplicate, status, created_at)
VALUES
  (1, 'CP-2026-1001', 1, 1, 1,
   'Deep Pothole – MG Road',
   'Large pothole on the left lane causing traffic congestion and posing a safety hazard to two-wheelers during peak evening hours.',
   'MG Road, Near Central Bus Stand', '12.9716, 77.5946',
   'Critical', 86, 0.99, 'Seeded sample critical road issue.', FALSE, 'In Progress', '2026-12-22 10:15:00'),

  (2, 'CP-2026-1003', 1, 3, 3,
   'Water Pipeline Leak – Ward 5',
   'Continuous clean drinking water leaking from an underground pipe joint right beside the corner medical store.',
   'Ward 5, 4th Cross Lakeview Layout', '12.9891, 77.5512',
   'High', 75, 0.95, 'Seeded sample water supply issue.', FALSE, 'Submitted', '2026-12-24 09:30:00'),

  (3, 'CP-2026-1004', 1, 4, 4,
   'Streetlight Outage – Lane 3',
   'Three consecutive LED streetlight poles stopped working after sunset, leaving the entire pedestrian stretch dark.',
   'Lane 3, Shanti Nagar', '12.9569, 77.5988',
   'Medium', 55, 0.92, 'Seeded sample lighting issue.', FALSE, 'Resolved', '2026-12-18 18:45:00');

INSERT IGNORE INTO complaint_logs (id, complaint_id, status, note, changed_by) VALUES
  (1, 1, 'Submitted', 'Complaint logged by citizen.', 'Aarav Sharma'),
  (2, 1, 'In Progress', 'Assigned to Roads & Infrastructure crew.', 'Municipal Admin'),
  (3, 2, 'Submitted', 'Complaint logged by citizen.', 'Aarav Sharma'),
  (4, 3, 'Submitted', 'Complaint logged by citizen.', 'Aarav Sharma'),
  (5, 3, 'Resolved', 'LED bulbs replaced and tested.', 'Municipal Admin');
