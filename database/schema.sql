-- ==================================================================
-- Contact Management System - MySQL schema
-- Run this file once in MySQL Workbench / MySQL CLI.
-- Hibernate (ddl-auto=update) can also create the table automatically.
-- ==================================================================

CREATE DATABASE IF NOT EXISTS contact_management_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE contact_management_db;

CREATE TABLE IF NOT EXISTS contacts (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    name           VARCHAR(100)  NOT NULL,
    mobile_number  VARCHAR(10)   NOT NULL,
    email          VARCHAR(150)  NOT NULL,
    category       VARCHAR(20)   NOT NULL,
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_contacts_mobile UNIQUE (mobile_number),
    CONSTRAINT uk_contacts_email UNIQUE (email),
    INDEX idx_contacts_name (name),
    INDEX idx_contacts_category (category),
    INDEX idx_contacts_created_at (created_at),
    INDEX idx_contacts_updated_at (updated_at)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- Optional sample rows for a quick visual check. Delete this block if you
-- prefer to start with an empty address book.
-- INSERT INTO contacts (name, mobile_number, email, category, created_at, updated_at)
-- VALUES
--   ('Aarav Sharma', '9876543210', 'aarav.sharma@example.com', 'FAMILY', NOW(6), NOW(6)),
--   ('Priya Patel',  '9876543211', 'priya.patel@example.com',  'FRIENDS', NOW(6), NOW(6)),
--   ('Rohan Verma',  '9876543212', 'rohan.verma@example.com',  'COLLEGE', NOW(6), NOW(6)),
--   ('Dr. Meera Iyer','9876543213','meera.iyer@example.com',   'FACULTY', NOW(6), NOW(6));
