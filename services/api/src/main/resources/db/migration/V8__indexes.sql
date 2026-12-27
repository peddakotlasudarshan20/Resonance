-- "Requests I sent" and "am I connected to this person" had to read the whole table; only the receiving side was indexed.
create index collaboration_request_from_ix on collaboration_request (from_id, created_at desc);

-- PostgreSQL does not index the referring side of a foreign key. Without these, deleting an account, a project or a
-- workspace reads every row of each table that points at it.
create index collaboration_request_project_ix on collaboration_request (project_id) where project_id is not null;
create index collaboration_request_workspace_ix on collaboration_request (workspace_id) where workspace_id is not null;
create index project_update_author_ix on project_update (author_id);
create index report_reporter_ix on report (reporter_id);
create index report_subject_user_ix on report (subject_user_id) where subject_user_id is not null;
create index report_subject_org_ix on report (subject_org_id) where subject_org_id is not null;
create index verification_request_user_ix on verification_request (user_id) where user_id is not null;
create index verification_request_org_ix on verification_request (organisation_id) where organisation_id is not null;
create index appeal_user_ix on appeal (user_id);
create index daily_activity_user_ix on daily_activity (user_id);
