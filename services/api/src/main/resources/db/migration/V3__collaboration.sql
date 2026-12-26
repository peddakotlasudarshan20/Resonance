-- Projects, collaboration requests and private workspaces.

create table project (
    id          uuid primary key,
    owner_id    uuid not null references app_user on delete cascade,
    field_id    uuid references research_field on delete set null,
    title       text not null check (length(title) between 3 and 140),
    problem     text not null default '',
    description text not null default '',
    objective   text not null default '',
    -- What the team says about its own work. The evidence is in project_update; Resonance never declares a result correct.
    stage       text not null check (stage in ('IDEA', 'HYPOTHESIS', 'THEORY', 'MATHEMATICS', 'COMPUTATION', 'SIMULATION',
                    'EXPERIMENT_PLANNED', 'EXPERIMENT_RUNNING', 'EXPERIMENT_RESULTS', 'REPLICATED', 'PUBLISHED')),
    visibility  text not null check (visibility in ('MEMBERS', 'TEAM')),
    created_at  timestamptz not null,
    updated_at  timestamptz not null
);
create index project_updated_ix on project (updated_at desc, id);
create index project_owner_ix on project (owner_id);
create index project_field_ix on project (field_id);
create index project_title_trgm on project using gin (title gin_trgm_ops);

create table project_skill (
    project_id uuid not null references project on delete cascade,
    skill_id   uuid not null references skill on delete cascade,
    primary key (project_id, skill_id)
);
create index project_skill_ix on project_skill (skill_id);

create table project_member (
    project_id uuid not null references project on delete cascade,
    user_id    uuid not null references app_user on delete cascade,
    joined_at  timestamptz not null,
    primary key (project_id, user_id)
);
create index project_member_user_ix on project_member (user_id);

-- The contribution history. Rows are added, never edited.
create table project_update (
    id         uuid primary key,
    project_id uuid not null references project on delete cascade,
    author_id  uuid references app_user on delete set null,
    stage      text not null,
    kind       text not null check (kind in ('NOTE', 'THEORY', 'SIMULATION', 'EXPERIMENT', 'REVIEW')),
    body       text not null check (length(body) between 1 and 4000),
    link       text not null default '' check (link = '' or link ~ '^https?://'),
    created_at timestamptz not null
);
create index project_update_ix on project_update (project_id, created_at desc);

create table workspace (
    id         uuid primary key,
    project_id uuid unique references project on delete set null,
    created_at timestamptz not null
);
create table workspace_member (
    workspace_id uuid not null references workspace on delete cascade,
    user_id      uuid not null references app_user on delete cascade,
    read_at      timestamptz not null,
    primary key (workspace_id, user_id)
);
create index workspace_member_user_ix on workspace_member (user_id);

create table message (
    id           uuid primary key,
    workspace_id uuid not null references workspace on delete cascade,
    author_id    uuid not null references app_user on delete cascade,
    body         text not null check (length(body) between 1 and 4000),
    created_at   timestamptz not null
);
create index message_workspace_ix on message (workspace_id, created_at desc);
create index message_author_ix on message (author_id);

create table collaboration_request (
    id           uuid primary key,
    from_id      uuid not null references app_user on delete cascade,
    to_id        uuid not null references app_user on delete cascade,
    project_id   uuid references project on delete cascade,
    message      text not null check (length(message) between 1 and 1000),
    status       text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN')),
    workspace_id uuid references workspace on delete set null,
    created_at   timestamptz not null,
    decided_at   timestamptz,
    check (from_id <> to_id)
);
create unique index collaboration_request_open_uq on collaboration_request
    (from_id, to_id, coalesce(project_id, '00000000-0000-0000-0000-000000000000'::uuid)) where status = 'PENDING';
create index collaboration_request_to_ix on collaboration_request (to_id, created_at desc);
