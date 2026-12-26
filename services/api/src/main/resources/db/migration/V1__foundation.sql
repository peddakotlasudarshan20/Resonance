create extension if not exists pg_trgm;

-- ---------------------------------------------------------------- reference data
-- Categories, identities and organisation types are rows, not code, so a new kind of
-- member (investor, publisher, government agency) is one insert, not a rebuild.
create table account_category (
    code            text primary key,
    name            text not null,
    description     text not null,
    self_selectable boolean not null,
    sort_order      int not null
);

create table identity_type (
    code          text primary key,
    category_code text not null references account_category,
    name          text not null,
    dashboard     text not null,
    sort_order    int not null
);

create table organisation_type (
    code          text primary key,
    category_code text not null references account_category,
    name          text not null,
    sort_order    int not null
);

create table research_field (
    id         uuid primary key default gen_random_uuid(),
    slug       text not null unique,
    name       text not null,
    mode_n     int not null default 1,
    mode_m     int not null default 2,
    status     text not null default 'APPROVED' check (status in ('APPROVED', 'PENDING', 'REJECTED')),
    created_by uuid,
    created_at timestamptz not null default now(),
    check (mode_n <> mode_m)
);
create unique index research_field_name_uq on research_field (lower(name));

create table subtopic (
    id         uuid primary key default gen_random_uuid(),
    field_id   uuid not null references research_field on delete cascade,
    name       text not null,
    status     text not null default 'APPROVED' check (status in ('APPROVED', 'PENDING', 'REJECTED')),
    created_by uuid,
    created_at timestamptz not null default now()
);
create unique index subtopic_name_uq on subtopic (field_id, lower(name));

create table skill (
    id         uuid primary key default gen_random_uuid(),
    name       text not null,
    status     text not null default 'APPROVED' check (status in ('APPROVED', 'PENDING', 'REJECTED')),
    created_by uuid,
    created_at timestamptz not null default now()
);
create unique index skill_name_uq on skill (lower(name));

-- ---------------------------------------------------------------- people
create table app_user (
    id                   uuid primary key,
    firebase_uid         text not null unique,
    email                text not null,
    email_verified       boolean not null default false,
    display_name         text not null check (length(display_name) between 1 and 80),
    date_of_birth        date not null,
    status               text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED')),
    suspended_reason     text,
    terms_accepted_at    timestamptz not null,
    onboarded_at         timestamptz,
    sessions_valid_after timestamptz,
    last_seen_at         timestamptz,
    created_at           timestamptz not null,
    version              bigint not null default 0
);
create index app_user_email_ix on app_user (lower(email));
create index app_user_created_ix on app_user (created_at desc, id);
create index app_user_name_trgm on app_user using gin (display_name gin_trgm_ops);

alter table research_field add foreign key (created_by) references app_user on delete set null;
alter table subtopic add foreign key (created_by) references app_user on delete set null;
alter table skill add foreign key (created_by) references app_user on delete set null;

create table profile (
    user_id           uuid primary key references app_user on delete cascade,
    headline          text not null default '',
    bio               text not null default '',
    curiosity         text not null default '',
    help_needed       text not null default '',
    learning_goals    text not null default '',
    education         text not null default '',
    affiliation       text not null default '',
    experience        text not null default '',
    country           text check (country ~ '^[A-Z]{2}$'),
    availability      text check (availability in ('FEW_HOURS', 'HALF_DAY', 'DAY', 'MORE', 'NOT_NOW')),
    open_to_mentoring boolean not null default false,
    discoverable      boolean not null default true,
    visibility        text not null default 'MEMBERS' check (visibility in ('PUBLIC', 'MEMBERS', 'PRIVATE')),
    updated_at        timestamptz not null default now(),
    version           bigint not null default 0
);

create table profile_section_visibility (
    user_id    uuid not null references profile on delete cascade,
    section    text not null check (section in ('ABOUT', 'BACKGROUND', 'SKILLS', 'GOALS', 'LOCATION', 'AVAILABILITY')),
    visibility text not null check (visibility in ('PUBLIC', 'MEMBERS', 'CONNECTIONS', 'PRIVATE')),
    primary key (user_id, section)
);

-- One person, many professional identities.
create table user_identity (
    user_id       uuid not null references app_user on delete cascade,
    identity_code text not null references identity_type,
    is_primary    boolean not null default false,
    primary key (user_id, identity_code)
);
create unique index user_identity_primary_uq on user_identity (user_id) where is_primary;

create table user_language (
    user_id uuid not null references app_user on delete cascade,
    code    text not null check (code ~ '^[a-z]{2,3}$'),
    primary key (user_id, code)
);
create table user_field (
    user_id  uuid not null references app_user on delete cascade,
    field_id uuid not null references research_field on delete cascade,
    primary key (user_id, field_id)
);
create index user_field_field_ix on user_field (field_id);
create table user_subtopic (
    user_id     uuid not null references app_user on delete cascade,
    subtopic_id uuid not null references subtopic on delete cascade,
    primary key (user_id, subtopic_id)
);
create index user_subtopic_ix on user_subtopic (subtopic_id);
create table user_skill (
    user_id  uuid not null references app_user on delete cascade,
    skill_id uuid not null references skill on delete cascade,
    kind     text not null check (kind in ('OFFERS', 'NEEDS')),
    primary key (user_id, skill_id, kind)
);
create index user_skill_ix on user_skill (skill_id, kind);

create table daily_activity (
    day     date not null,
    user_id uuid not null references app_user on delete cascade,
    primary key (day, user_id)
);

-- ---------------------------------------------------------------- organisations
create table organisation (
    id             uuid primary key,
    slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    type_code      text not null references organisation_type,
    name           text not null check (length(name) between 2 and 120),
    summary        text not null default '',
    about          text not null default '',
    website        text not null default '',
    country        text not null check (country ~ '^[A-Z]{2}$'),
    verified_at    timestamptz,
    verified_basis text,
    created_at     timestamptz not null,
    version        bigint not null default 0
);
create index organisation_type_ix on organisation (type_code, name);
create index organisation_name_trgm on organisation using gin (name gin_trgm_ops);

create table organisation_member (
    organisation_id          uuid not null references organisation on delete cascade,
    user_id                  uuid not null references app_user on delete cascade,
    role                     text not null check (role in ('OWNER', 'ADMIN', 'MANAGER', 'MEMBER')),
    title                    text not null default '',
    joined_at                timestamptz not null,
    affiliation_confirmed_at timestamptz,
    affiliation_confirmed_by uuid references app_user on delete set null,
    primary key (organisation_id, user_id)
);
create index organisation_member_user_ix on organisation_member (user_id);

-- Accepting needs a signed-in account whose confirmed email matches, so the link itself is not a secret.
create table organisation_invitation (
    id              uuid primary key,
    organisation_id uuid not null references organisation on delete cascade,
    email           text not null check (email = lower(email)),
    role            text not null check (role in ('OWNER', 'ADMIN', 'MANAGER', 'MEMBER')),
    status          text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'DECLINED', 'REVOKED')),
    invited_by      uuid references app_user on delete set null,
    created_at      timestamptz not null,
    expires_at      timestamptz not null
);
create unique index organisation_invitation_open_uq on organisation_invitation (organisation_id, email) where status = 'PENDING';
create index organisation_invitation_email_ix on organisation_invitation (email) where status = 'PENDING';

-- ---------------------------------------------------------------- platform staff
create table platform_permission (
    code        text primary key,
    description text not null
);
create table platform_role (
    code        text primary key,
    name        text not null,
    description text not null,
    rank        int not null unique
);
create table platform_role_permission (
    role_code       text not null references platform_role,
    permission_code text not null references platform_permission,
    primary key (role_code, permission_code)
);
create table user_platform_role (
    user_id    uuid not null references app_user on delete cascade,
    role_code  text not null references platform_role,
    granted_by uuid,
    granted_at timestamptz not null,
    primary key (user_id, role_code)
);
create table staff_invitation (
    id         uuid primary key,
    email      text not null check (email = lower(email)),
    role_code  text not null references platform_role,
    token_hash text not null unique,
    status     text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'REVOKED')),
    invited_by uuid references app_user on delete set null,
    created_at timestamptz not null,
    expires_at timestamptz not null
);
create unique index staff_invitation_open_uq on staff_invitation (email, role_code) where status = 'PENDING';

create table staff_mfa (
    user_id         uuid primary key references app_user on delete cascade,
    secret_cipher   text not null,
    confirmed_at    timestamptz,
    last_step       bigint not null default 0,
    failed_attempts int not null default 0,
    locked_until    timestamptz
);
create table staff_recovery_code (
    user_id   uuid not null references staff_mfa on delete cascade,
    code_hash text not null,
    primary key (user_id, code_hash)
);
create table staff_session (
    token_hash  text primary key,
    user_id     uuid not null references app_user on delete cascade,
    verified_at timestamptz not null,
    expires_at  timestamptz not null
);
create index staff_session_user_ix on staff_session (user_id);

-- ---------------------------------------------------------------- trust
create table verification_request (
    id              uuid primary key,
    kind            text not null check (kind in ('STUDENT', 'FACULTY', 'RESEARCHER', 'PROFESSIONAL', 'ORGANISATION')),
    user_id         uuid references app_user on delete cascade,
    organisation_id uuid references organisation on delete cascade,
    requested_by    uuid references app_user on delete set null,
    evidence_note   text not null,
    evidence_url    text not null default '',
    status          text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'DECLINED')),
    decision_note   text,
    decided_by      uuid,
    created_at      timestamptz not null,
    decided_at      timestamptz,
    check ((kind = 'ORGANISATION') = (organisation_id is not null)),
    check ((user_id is null) <> (organisation_id is null))
);
create unique index verification_open_user_uq on verification_request (user_id, kind) where status = 'PENDING' and user_id is not null;
create unique index verification_open_org_uq on verification_request (organisation_id) where status = 'PENDING' and organisation_id is not null;
create index verification_queue_ix on verification_request (status, created_at);

create table user_badge (
    user_id    uuid not null references app_user on delete cascade,
    kind       text not null check (kind in ('STUDENT', 'FACULTY', 'RESEARCHER', 'PROFESSIONAL')),
    checked_at timestamptz not null,
    basis      text not null,
    primary key (user_id, kind)
);

create table user_block (
    user_id    uuid not null references app_user on delete cascade,
    blocked_id uuid not null references app_user on delete cascade,
    created_at timestamptz not null,
    primary key (user_id, blocked_id),
    check (user_id <> blocked_id)
);
create index user_block_reverse_ix on user_block (blocked_id);

create table report (
    id              uuid primary key,
    reporter_id     uuid references app_user on delete set null,
    subject_user_id uuid references app_user on delete cascade,
    subject_org_id  uuid references organisation on delete cascade,
    reason          text not null check (reason in ('FAKE_ACCOUNT', 'IMPERSONATION', 'HARASSMENT', 'SPAM', 'COPYRIGHT', 'OTHER')),
    details         text not null,
    status          text not null default 'OPEN' check (status in ('OPEN', 'RESOLVED', 'DISMISSED')),
    resolution      text,
    resolved_by     uuid,
    created_at      timestamptz not null,
    resolved_at     timestamptz,
    check ((subject_user_id is null) <> (subject_org_id is null))
);
create index report_queue_ix on report (status, created_at);

create table appeal (
    id          uuid primary key,
    user_id     uuid not null references app_user on delete cascade,
    message     text not null,
    status      text not null default 'OPEN' check (status in ('OPEN', 'UPHELD', 'REINSTATED')),
    decision    text,
    decided_by  uuid,
    created_at  timestamptz not null,
    decided_at  timestamptz
);
create unique index appeal_open_uq on appeal (user_id) where status = 'OPEN';

-- ---------------------------------------------------------------- operations
-- Append-only and hash-chained. No foreign keys: a record outlives the account it is about.
create table audit_log (
    id          bigint primary key,
    occurred_at timestamptz not null,
    actor_id    uuid,
    action      text not null,
    target_type text not null,
    target_id   text not null,
    reason      text not null,
    detail      text not null,
    prev_hash   text not null,
    hash        text not null unique
);
create index audit_log_actor_ix on audit_log (actor_id, id desc);

create function audit_log_is_append_only() returns trigger language plpgsql as $$
begin
    raise exception 'audit_log is append-only';
end $$;
create trigger audit_log_no_change before update or delete on audit_log
    for each row execute function audit_log_is_append_only();
create trigger audit_log_no_truncate before truncate on audit_log
    for each statement execute function audit_log_is_append_only();

create table outbox_event (
    id           uuid primary key,
    type         text not null,
    payload      text not null,
    attempts     int not null default 0,
    next_attempt timestamptz not null,
    last_error   text,
    created_at   timestamptz not null
);
create index outbox_event_due_ix on outbox_event (next_attempt);

create table idempotency_key (
    user_id     uuid not null references app_user on delete cascade,
    operation   text not null,
    key         text not null,
    resource_id uuid not null,
    created_at  timestamptz not null default now(),
    primary key (user_id, operation, key)
);
