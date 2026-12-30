-- The research network around projects: communities, opportunities from checked organisations, papers that can be found,
-- notices, and the shared tools inside a workspace.

create table community (
    id          uuid primary key default gen_random_uuid(),
    slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    name        text not null unique,
    description text not null,
    field_id    uuid references research_field on delete set null
);
insert into community (slug, name, description, field_id)
select f.slug, f.name, 'Questions, papers and progress in ' || lower(f.name) || '.', f.id from research_field f where f.slug <> 'other' and f.status = 'APPROVED';
insert into community (slug, name, description, field_id)
select c.slug, c.name, c.description, f.id from (values
  ('ai-machine-learning', 'AI and Machine Learning', 'Models, data and what they can honestly claim.', 'computer-science'),
  ('web-cloud-devops', 'Web, Cloud and DevOps', 'Building and running software: web development, AWS, containers and automation.', 'computer-science'),
  ('quantum-physics', 'Quantum Physics', 'Theory, simulation and experiments at the smallest scale.', 'physics'),
  ('avionics', 'Avionics', 'Flight electronics, navigation and drones.', 'electronics'),
  ('biotechnology', 'Biotechnology', 'Living systems put to work, from genes to fermenters.', 'biology'),
  ('ayurveda-traditional-knowledge', 'Ayurveda and Traditional Knowledge', 'Traditional medicine studied with modern evidence.', 'medicine'),
  ('ideas-for-beginners', 'First Ideas', 'A place to ask anything and show a first idea. No question is too simple.', null)
) as c(slug, name, description, field) left join research_field f on f.slug = c.field;

create table community_member (
    community_id uuid not null references community on delete cascade,
    user_id      uuid not null references app_user on delete cascade,
    joined_at    timestamptz not null,
    primary key (community_id, user_id)
);
create index community_member_user_ix on community_member (user_id);

create table post (
    id           uuid primary key,
    community_id uuid not null references community on delete cascade,
    author_id    uuid not null references app_user on delete cascade,
    kind         text not null check (kind in ('QUESTION', 'DISCUSSION', 'UPDATE', 'PAPER')),
    title        text not null check (length(title) between 3 and 200),
    body         text not null default '' check (length(body) <= 8000),
    link         text not null default '' check (link = '' or link ~ '^https?://'),
    created_at   timestamptz not null
);
create index post_community_ix on post (community_id, created_at desc);
create index post_created_ix on post (created_at desc, id);
create index post_author_ix on post (author_id);
create index post_title_trgm on post using gin (title gin_trgm_ops);

create table post_comment (
    id         uuid primary key,
    post_id    uuid not null references post on delete cascade,
    author_id  uuid not null references app_user on delete cascade,
    body       text not null check (length(body) between 1 and 4000),
    created_at timestamptz not null
);
create index post_comment_post_ix on post_comment (post_id, created_at);
create index post_comment_author_ix on post_comment (author_id);

create table post_vote (
    post_id uuid not null references post on delete cascade,
    user_id uuid not null references app_user on delete cascade,
    primary key (post_id, user_id)
);
create index post_vote_user_ix on post_vote (user_id);
create table comment_vote (
    comment_id uuid not null references post_comment on delete cascade,
    user_id    uuid not null references app_user on delete cascade,
    primary key (comment_id, user_id)
);
create index comment_vote_user_ix on comment_vote (user_id);

-- ---------------------------------------------------------------- organisations reach out
create table organisation_follow (
    organisation_id uuid not null references organisation on delete cascade,
    user_id         uuid not null references app_user on delete cascade,
    primary key (organisation_id, user_id)
);
create index organisation_follow_user_ix on organisation_follow (user_id);
-- The research areas an organisation asked to hear about.
create table organisation_field (
    organisation_id uuid not null references organisation on delete cascade,
    field_id        uuid not null references research_field on delete cascade,
    primary key (organisation_id, field_id)
);
create index organisation_field_field_ix on organisation_field (field_id);

create table opportunity (
    id              uuid primary key,
    organisation_id uuid not null references organisation on delete cascade,
    author_id       uuid references app_user on delete set null,
    kind            text not null check (kind in ('INTERNSHIP', 'JOB', 'COLLABORATION', 'PROBLEM', 'HACKATHON', 'COMPETITION', 'CONFERENCE', 'TRAINING', 'ANNOUNCEMENT')),
    title           text not null check (length(title) between 3 and 160),
    body            text not null check (length(body) between 1 and 6000),
    location        text not null default '',
    link            text not null default '' check (link = '' or link ~ '^https?://'),
    closes_on       date,
    field_id        uuid references research_field on delete set null,
    created_at      timestamptz not null
);
create index opportunity_created_ix on opportunity (created_at desc, id);
create index opportunity_org_ix on opportunity (organisation_id);
create index opportunity_field_ix on opportunity (field_id);
create index opportunity_author_ix on opportunity (author_id);
create table opportunity_skill (
    opportunity_id uuid not null references opportunity on delete cascade,
    skill_id       uuid not null references skill on delete cascade,
    primary key (opportunity_id, skill_id)
);
create index opportunity_skill_ix on opportunity_skill (skill_id);
create table opportunity_interest (
    opportunity_id uuid not null references opportunity on delete cascade,
    user_id        uuid not null references app_user on delete cascade,
    message        text not null check (length(message) between 1 and 1000),
    created_at     timestamptz not null,
    primary key (opportunity_id, user_id)
);
create index opportunity_interest_user_ix on opportunity_interest (user_id);

-- A team decides whether checked companies hear about its milestones. Off until it says yes.
alter table project add column industry_open boolean not null default false;

-- ---------------------------------------------------------------- papers
alter table user_publication add column kind text not null default 'PAPER'
    check (kind in ('PAPER', 'REVIEW', 'CONFERENCE', 'ARTICLE', 'REPORT', 'OTHER'));
alter table user_publication add column summary text not null default '' check (length(summary) <= 3000);
create index user_publication_title_trgm on user_publication using gin (title gin_trgm_ops);

-- ---------------------------------------------------------------- notices
create table notice (
    id         uuid primary key,
    user_id    uuid not null references app_user on delete cascade,
    kind       text not null,
    actor_id   uuid references app_user on delete cascade,
    subject    text not null default '',
    path       text not null check (path like '/%'),
    created_at timestamptz not null,
    read_at    timestamptz
);
create index notice_user_ix on notice (user_id, created_at desc);
create index notice_actor_ix on notice (actor_id);

-- ---------------------------------------------------------------- inside a workspace
create table workspace_task (
    id           uuid primary key,
    workspace_id uuid not null references workspace on delete cascade,
    title        text not null check (length(title) between 1 and 200),
    assignee_id  uuid references app_user on delete set null,
    due_on       date,
    done_at      timestamptz,
    created_at   timestamptz not null
);
create index workspace_task_ix on workspace_task (workspace_id, created_at);
create index workspace_task_assignee_ix on workspace_task (assignee_id);
create table workspace_note (
    id           uuid primary key,
    workspace_id uuid not null references workspace on delete cascade,
    title        text not null check (length(title) between 1 and 160),
    body         text not null default '' check (length(body) <= 20000),
    updated_by   uuid references app_user on delete set null,
    updated_at   timestamptz not null,
    version      int not null default 1
);
create index workspace_note_ix on workspace_note (workspace_id, updated_at desc);
create index workspace_note_editor_ix on workspace_note (updated_by);
create table workspace_file (
    id           uuid primary key,
    workspace_id uuid not null references workspace on delete cascade,
    uploader_id  uuid references app_user on delete set null,
    name         text not null check (length(name) between 1 and 200),
    size         int not null check (size > 0),
    content      bytea not null,
    created_at   timestamptz not null
);
alter table workspace_file alter column content set storage external;
create index workspace_file_ix on workspace_file (workspace_id, created_at desc);
create index workspace_file_uploader_ix on workspace_file (uploader_id);
