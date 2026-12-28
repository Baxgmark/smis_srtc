-- SMIS SRTC : ระบบครูที่ปรึกษาเช็คชื่อ + แจ้งเตือน LINE ผู้ปกครอง
-- รันซ้ำได้ (idempotent)

CREATE TABLE IF NOT EXISTS teachers (
  id            SERIAL PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  teacher_id  INT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_teacher_idx ON sessions(teacher_id);

CREATE TABLE IF NOT EXISTS classrooms (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,          -- เช่น ปวช.1/1
  department  TEXT,                          -- แผนกวิชา
  advisor_id  INT REFERENCES teachers(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS classrooms_advisor_idx ON classrooms(advisor_id);

CREATE TABLE IF NOT EXISTS students (
  id            SERIAL PRIMARY KEY,
  student_code  TEXT NOT NULL UNIQUE,
  prefix        TEXT NOT NULL DEFAULT '',
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  classroom_id  INT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  link_code     TEXT UNIQUE,                 -- เลิกใช้แล้ว (ผู้ปกครองลงทะเบียนด้วย student_code)
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE students ALTER COLUMN link_code DROP NOT NULL;
CREATE INDEX IF NOT EXISTS students_classroom_idx ON students(classroom_id);

-- บัญชี LINE ของผู้ปกครองที่ผูกกับนักเรียน (นักเรียน 1 คนผูกได้หลายบัญชี)
CREATE TABLE IF NOT EXISTS parent_links (
  id            SERIAL PRIMARY KEY,
  student_id    INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  line_user_id  TEXT NOT NULL,
  display_name  TEXT,
  linked_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, line_user_id)
);
CREATE INDEX IF NOT EXISTS parent_links_line_idx ON parent_links(line_user_id);

CREATE TABLE IF NOT EXISTS attendance (
  id               SERIAL PRIMARY KEY,
  student_id       INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  date             DATE NOT NULL,
  status           TEXT NOT NULL CHECK (status IN ('present','late','absent','leave')),
  note             TEXT,
  checked_by       INT REFERENCES teachers(id) ON DELETE SET NULL,
  checked_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  notified_status  TEXT,          -- สถานะล่าสุดที่ส่ง LINE ไปแล้ว (กันส่งซ้ำ)
  notified_note    TEXT,
  notified_at      TIMESTAMPTZ,
  UNIQUE (student_id, date)
);
CREATE INDEX IF NOT EXISTS attendance_date_idx ON attendance(date);

CREATE TABLE IF NOT EXISTS notification_log (
  id             SERIAL PRIMARY KEY,
  attendance_id  INT REFERENCES attendance(id) ON DELETE CASCADE,
  line_user_id   TEXT NOT NULL,
  result         TEXT NOT NULL CHECK (result IN ('sent','failed','dry_run')),
  error          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
