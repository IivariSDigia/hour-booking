CREATE TABLE hour_entry (
    id BIGINT NOT NULL AUTO_INCREMENT,
    project_id BIGINT NOT NULL,
    work_date DATE NOT NULL,
    duration_minutes INTEGER NOT NULL,
    CONSTRAINT pk_hour_entry PRIMARY KEY (id),
    CONSTRAINT fk_hour_entry_project FOREIGN KEY (project_id) REFERENCES project (id),
    CONSTRAINT chk_hour_entry_duration_minutes CHECK (duration_minutes BETWEEN 1 AND 1440)
);

CREATE INDEX idx_hour_entry_work_date ON hour_entry (work_date);
