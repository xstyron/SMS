-- ============================================================
--  Society Management Software — Email Feature Migration
--  Run once against your society_management database.
--  Safe to run multiple times (uses IF NOT EXISTS).
-- ============================================================

-- ─── email_settings ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `email_settings` (
  `id`           INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `society_id`   INT          NOT NULL UNIQUE,
  `sender_name`  VARCHAR(100) DEFAULT NULL COMMENT 'Display name shown in From: field',
  `bill_subject` VARCHAR(200) DEFAULT 'Maintenance Bill - {{BillingMonth}} {{BillingYear}}',
  `bill_body`    TEXT         DEFAULT NULL COMMENT 'Plain-text / template body with {{placeholders}}',
  `footer`       TEXT         DEFAULT NULL COMMENT 'Email footer appended to every bill email',
  `createdAt`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_email_settings_society`
    FOREIGN KEY (`society_id`) REFERENCES `societies` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── email_logs ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `email_logs` (
  `id`              INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `society_id`      INT          NOT NULL,
  `member_id`       INT          DEFAULT NULL,
  `bill_id`         INT          DEFAULT NULL,
  `type`            ENUM('bill','receipt','notice','other') NOT NULL DEFAULT 'bill',
  `recipient_email` VARCHAR(150) NOT NULL,
  `subject`         VARCHAR(300) DEFAULT NULL,
  `status`          ENUM('pending','sent','failed')         NOT NULL DEFAULT 'pending',
  `error_message`   TEXT         DEFAULT NULL,
  `sent_at`         DATETIME     DEFAULT NULL,
  `created_by`      INT          DEFAULT NULL,
  `createdAt`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_email_logs_society`
    FOREIGN KEY (`society_id`) REFERENCES `societies` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_email_logs_member`
    FOREIGN KEY (`member_id`)  REFERENCES `members` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_email_logs_bill`
    FOREIGN KEY (`bill_id`)    REFERENCES `bills` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Useful indexes for log queries
CREATE INDEX IF NOT EXISTS `idx_email_logs_society_status`
  ON `email_logs` (`society_id`, `status`);

CREATE INDEX IF NOT EXISTS `idx_email_logs_bill`
  ON `email_logs` (`bill_id`);

CREATE INDEX IF NOT EXISTS `idx_email_logs_member`
  ON `email_logs` (`member_id`);
