-- Barrett Financial Group Analytics Portal
-- Initial database schema for Aurora PostgreSQL

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Departments
CREATE TABLE IF NOT EXISTS departments (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  code        VARCHAR(20)  NOT NULL UNIQUE,
  head_count  INTEGER NOT NULL DEFAULT 0,
  budget      BIGINT  NOT NULL DEFAULT 0,
  ytd_spend   BIGINT  NOT NULL DEFAULT 0,
  status      VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  manager     VARCHAR(100),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Revenue records (quarterly)
CREATE TABLE IF NOT EXISTS revenue_records (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id INTEGER NOT NULL REFERENCES departments(id),
  year          INTEGER NOT NULL,
  quarter       VARCHAR(2) NOT NULL CHECK (quarter IN ('Q1','Q2','Q3','Q4')),
  revenue       BIGINT NOT NULL DEFAULT 0,
  expenses      BIGINT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (department_id, year, quarter)
);

-- Job openings
CREATE TABLE IF NOT EXISTS job_openings (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id INTEGER NOT NULL REFERENCES departments(id),
  title         VARCHAR(200) NOT NULL,
  status        VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'filled')),
  opened_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at     TIMESTAMPTZ
);

-- File records
CREATE TABLE IF NOT EXISTS file_records (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(500) NOT NULL,
  type            VARCHAR(10)  NOT NULL CHECK (type IN ('xlsx','csv','pdf','json')),
  size            BIGINT NOT NULL DEFAULT 0,
  status          VARCHAR(20) NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','processed','failed')),
  s3_key          TEXT,
  textract_job_id VARCHAR(200),
  raw_json        TEXT,
  uploaded_by     VARCHAR(200),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_revenue_dept_year   ON revenue_records(department_id, year);
CREATE INDEX IF NOT EXISTS idx_job_openings_dept   ON job_openings(department_id, status);
CREATE INDEX IF NOT EXISTS idx_file_records_status ON file_records(status);
CREATE INDEX IF NOT EXISTS idx_file_records_type   ON file_records(type);

-- Seed departments
INSERT INTO departments (name, code, head_count, budget, ytd_spend, status, manager) VALUES
  ('Administration',       'ADMIN', 12,  850000,  412000,  'active', 'Sarah Mitchell'),
  ('Business Intelligence','BI',     8, 1200000,  567000,  'active', 'David Chen'),
  ('Compliance',           'COMP',   6,  750000,  321000,  'active', 'Rachel Torres'),
  ('Corporate Origin',     'CORP',  15, 2100000,  987000,  'active', 'James Whitfield'),
  ('Correspondent',        'CORR',  22, 3500000, 1654000,  'active', 'Lisa Park'),
  ('HUB',                  'HUB',   18, 2800000, 1342000,  'active', 'Marcus Johnson'),
  ('Human Resources',      'HR',     9,  680000,  298000,  'active', 'Angela Davis'),
  ('Marketing',            'MKT',   11, 1500000,  743000,  'active', 'Kevin Brooks'),
  ('Payroll',              'PAY',    5,  450000,  198000,  'active', 'Diane Foster'),
  ('Processing',           'PROC',  28, 4200000, 1987000,  'active', 'Robert Kim'),
  ('Recruiting',           'REC',    7,  620000,  287000,  'active', 'Tanya Williams'),
  ('Sales',                'SALES', 34, 5800000, 2654000,  'active', 'Chris Barrett'),
  ('Barrett Real Estate',  'BRE',   19, 3200000, 1487000,  'active', 'Nicole Barrett')
ON CONFLICT (code) DO NOTHING;
