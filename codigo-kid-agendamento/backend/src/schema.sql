-- Esquema do banco de dados - Código Kid Fortaleza (PostgreSQL)

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id                SERIAL PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  category          TEXT NOT NULL CHECK (category IN ('robotica', 'games')),
  short_description TEXT NOT NULL,
  description       TEXT NOT NULL,
  age_min           INTEGER NOT NULL,
  age_max           INTEGER NOT NULL,
  duration_minutes  INTEGER NOT NULL DEFAULT 60,
  topics            TEXT[] NOT NULL DEFAULT '{}',
  icon              TEXT NOT NULL DEFAULT 'bi-cpu',
  color             TEXT NOT NULL DEFAULT '#F1CB0B',
  sort_order        INTEGER NOT NULL DEFAULT 0
);

-- Horários semanais recorrentes em que há aula experimental
CREATE TABLE IF NOT EXISTS schedules (
  id         SERIAL PRIMARY KEY,
  course_id  INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  weekday    SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0 = domingo
  start_time TIME NOT NULL,
  end_time   TIME NOT NULL,
  capacity   INTEGER NOT NULL CHECK (capacity > 0),
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);
CREATE INDEX IF NOT EXISTS schedules_course_idx ON schedules(course_id);

-- Datas sem aula (feriados, recesso)
CREATE TABLE IF NOT EXISTS blocked_dates (
  date   DATE PRIMARY KEY,
  reason TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bookings (
  id               SERIAL PRIMARY KEY,
  code             TEXT NOT NULL UNIQUE,
  course_id        INTEGER NOT NULL REFERENCES courses(id),
  -- Os dados do horário são copiados para o agendamento, então remover um
  -- horário não apaga nem altera agendamentos já feitos.
  schedule_id      INTEGER REFERENCES schedules(id) ON DELETE SET NULL,
  class_date       DATE NOT NULL,
  start_time       TIME NOT NULL,
  end_time         TIME NOT NULL,
  student_name     TEXT NOT NULL,
  guardian_name    TEXT NOT NULL,
  email            TEXT NOT NULL,
  phone            TEXT NOT NULL,
  status           TEXT NOT NULL DEFAULT 'agendado'
                   CHECK (status IN ('agendado', 'confirmado', 'cancelado')),
  reminder_count   INTEGER NOT NULL DEFAULT 0,
  last_reminder_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bookings_slot_idx ON bookings(schedule_id, class_date);
CREATE INDEX IF NOT EXISTS bookings_date_idx ON bookings(class_date);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings(status);
