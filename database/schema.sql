-- =====================================================================
-- He thong quan ly hoc sinh (do an J2EE) - Schema MySQL 8
-- Pham vi: 1 hoc ky (cau hinh trong application.yml), 3 vai tro:
--   ADMIN (giao vu), TEACHER (giao vien chu nhiem), PARENT (phu huynh)
-- =====================================================================

SET NAMES utf8mb4;
DROP DATABASE IF EXISTS school_j2ee;
CREATE DATABASE school_j2ee CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE school_j2ee;

-- ---------------------------------------------------------------------
-- Vai tro (3 nhom nguoi dung)
-- ---------------------------------------------------------------------
CREATE TABLE roles (
    id          INT          NOT NULL AUTO_INCREMENT,
    code        VARCHAR(20)  NOT NULL,          -- ADMIN | TEACHER | PARENT
    name        VARCHAR(50)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_roles_code (code)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Tai khoan dang nhap (admin, giao vien chu nhiem, phu huynh)
-- password_hash = NULL neu tai khoan chi dang nhap bang Google
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id              INT           NOT NULL AUTO_INCREMENT,
    username        VARCHAR(50)   NOT NULL,
    email           VARCHAR(120)  NOT NULL,
    password_hash   VARCHAR(100)  NULL,
    full_name       VARCHAR(100)  NOT NULL,
    phone           VARCHAR(15)   NULL,
    gender          VARCHAR(10)   NULL,         -- MALE | FEMALE
    dob             DATE          NULL,
    address         VARCHAR(255)  NULL,
    avatar_url      VARCHAR(255)  NULL,
    role_id         INT           NOT NULL,
    auth_provider   VARCHAR(10)   NOT NULL DEFAULT 'LOCAL',  -- LOCAL | GOOGLE
    google_id       VARCHAR(64)   NULL,
    enabled         BOOLEAN       NOT NULL DEFAULT TRUE,     -- FALSE = bi khoa
    created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_username (username),
    UNIQUE KEY uk_users_email (email),
    UNIQUE KEY uk_users_google_id (google_id),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Token dat lai mat khau (gui qua email)
-- ---------------------------------------------------------------------
CREATE TABLE password_reset_tokens (
    id          INT          NOT NULL AUTO_INCREMENT,
    user_id     INT          NOT NULL,
    token       VARCHAR(100) NOT NULL,
    expires_at  DATETIME     NOT NULL,
    used_at     DATETIME     NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_prt_token (token),
    CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Mon hoc
-- ---------------------------------------------------------------------
CREATE TABLE subjects (
    id          INT          NOT NULL AUTO_INCREMENT,
    code        VARCHAR(20)  NOT NULL,
    name        VARCHAR(100) NOT NULL,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    UNIQUE KEY uk_subjects_code (code),
    UNIQUE KEY uk_subjects_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Lop hoc. Moi lop co toi da 1 GVCN, moi GVCN chu nhiem toi da 1 lop
-- ---------------------------------------------------------------------
CREATE TABLE classes (
    id                    INT          NOT NULL AUTO_INCREMENT,
    name                  VARCHAR(20)  NOT NULL,     -- vd: 10A1
    grade_level           INT          NOT NULL,     -- 10 | 11 | 12
    homeroom_teacher_id   INT          NULL,
    created_at            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_classes_name (name),
    UNIQUE KEY uk_classes_homeroom (homeroom_teacher_id),
    CONSTRAINT fk_classes_teacher FOREIGN KEY (homeroom_teacher_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Ho so hoc sinh (hoc sinh khong dang nhap; phu huynh dang nhap thay)
-- class_id = lop trong hoc ky hien tai (pham vi 1 hoc ky)
-- ---------------------------------------------------------------------
CREATE TABLE students (
    id            INT          NOT NULL AUTO_INCREMENT,
    student_code  VARCHAR(20)  NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    gender        VARCHAR(10)  NULL,               -- MALE | FEMALE
    dob           DATE         NULL,
    phone         VARCHAR(15)  NULL,
    email         VARCHAR(120) NULL,
    address       VARCHAR(255) NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'STUDYING',  -- STUDYING | SUSPENDED | DROPPED | TRANSFERRED
    class_id      INT          NULL,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_students_code (student_code),
    KEY idx_students_class (class_id),
    CONSTRAINT fk_students_class FOREIGN KEY (class_id) REFERENCES classes (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Lien ket phu huynh - hoc sinh (n-n)
-- ---------------------------------------------------------------------
CREATE TABLE parent_students (
    parent_id     INT          NOT NULL,
    student_id    INT          NOT NULL,
    relationship  VARCHAR(20)  NOT NULL DEFAULT 'GUARDIAN',  -- FATHER | MOTHER | GUARDIAN
    PRIMARY KEY (parent_id, student_id),
    CONSTRAINT fk_ps_parent  FOREIGN KEY (parent_id)  REFERENCES users (id)    ON DELETE CASCADE,
    CONSTRAINT fk_ps_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Diem. Moi hoc sinh / mon / loai diem co 1 gia tri.
-- He so: REGULAR (15 phut) x1, TEST_45 (1 tiet) x2, MIDTERM x2, FINAL x3
-- ---------------------------------------------------------------------
CREATE TABLE scores (
    id          INT           NOT NULL AUTO_INCREMENT,
    student_id  INT           NOT NULL,
    subject_id  INT           NOT NULL,
    score_type  VARCHAR(20)   NOT NULL,   -- REGULAR | TEST_45 | MIDTERM | FINAL
    value       DECIMAL(4,2)  NOT NULL,
    updated_by  INT           NULL,
    updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_scores (student_id, subject_id, score_type),
    KEY idx_scores_subject (subject_id),
    CONSTRAINT chk_scores_value CHECK (value >= 0 AND value <= 10),
    CONSTRAINT fk_scores_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
    CONSTRAINT fk_scores_subject FOREIGN KEY (subject_id) REFERENCES subjects (id),
    CONSTRAINT fk_scores_user    FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Khoan thu (hoc phi, BHYT...). class_id NULL = ap dung toan truong
-- ---------------------------------------------------------------------
CREATE TABLE fees (
    id           INT            NOT NULL AUTO_INCREMENT,
    name         VARCHAR(150)   NOT NULL,
    description  VARCHAR(500)   NULL,
    amount       DECIMAL(12,0)  NOT NULL,          -- VND
    due_date     DATE           NULL,
    class_id     INT            NULL,
    created_by   INT            NULL,
    created_at   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_fees_amount CHECK (amount > 0),
    CONSTRAINT fk_fees_class FOREIGN KEY (class_id)   REFERENCES classes (id) ON DELETE CASCADE,
    CONSTRAINT fk_fees_user  FOREIGN KEY (created_by) REFERENCES users (id)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Khoan thu cua tung hoc sinh (sinh ra khi tao khoan thu)
-- ---------------------------------------------------------------------
CREATE TABLE student_fees (
    id          INT            NOT NULL AUTO_INCREMENT,
    fee_id      INT            NOT NULL,
    student_id  INT            NOT NULL,
    amount      DECIMAL(12,0)  NOT NULL,
    status      VARCHAR(10)    NOT NULL DEFAULT 'UNPAID',   -- UNPAID | PAID
    paid_at     DATETIME       NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_student_fees (fee_id, student_id),
    KEY idx_sf_student (student_id),
    CONSTRAINT fk_sf_fee     FOREIGN KEY (fee_id)     REFERENCES fees (id)     ON DELETE CASCADE,
    CONSTRAINT fk_sf_student FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Giao dich thanh toan VNPay
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    id              INT            NOT NULL AUTO_INCREMENT,
    student_fee_id  INT            NOT NULL,
    payer_id        INT            NULL,           -- phu huynh thanh toan
    order_id        VARCHAR(64)    NOT NULL,       -- vnp_TxnRef gui sang VNPay
    request_id      VARCHAR(64)    NOT NULL,
    amount          DECIMAL(12,0)  NOT NULL,
    method          VARCHAR(10)    NOT NULL DEFAULT 'VNPAY',
    status          VARCHAR(10)    NOT NULL DEFAULT 'PENDING',  -- PENDING | SUCCESS | FAILED
    trans_id        VARCHAR(64)    NULL,           -- vnp_TransactionNo VNPay tra ve
    result_code     INT            NULL,
    message         VARCHAR(255)   NULL,
    pay_url         VARCHAR(500)   NULL,
    created_at      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    paid_at         DATETIME       NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_payments_order (order_id),
    KEY idx_payments_sf (student_fee_id),
    CONSTRAINT fk_pay_sf    FOREIGN KEY (student_fee_id) REFERENCES student_fees (id) ON DELETE CASCADE,
    CONSTRAINT fk_pay_payer FOREIGN KEY (payer_id)       REFERENCES users (id)        ON DELETE SET NULL
) ENGINE=InnoDB;
