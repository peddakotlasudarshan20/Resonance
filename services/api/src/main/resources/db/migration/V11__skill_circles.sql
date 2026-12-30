-- Skill Circles: three people, none of whom could swap with another directly, each give one skill and receive one.
create table circle (
    id           uuid primary key,
    -- The three people in a fixed order, so the same three cannot have two open circles.
    people       text not null,
    status       text not null default 'OPEN' check (status in ('OPEN', 'CLOSED', 'ENDED')),
    workspace_id uuid references workspace on delete set null,
    created_at   timestamptz not null,
    decided_at   timestamptz
);
create unique index circle_open_uq on circle (people) where status = 'OPEN';
create index circle_people_ix on circle (people, created_at desc);

create table circle_member (
    circle_id uuid not null references circle on delete cascade,
    -- Seat 0 gives to seat 1, 1 to 2, and 2 to 0.
    seat      smallint not null check (seat between 0 and 2),
    user_id   uuid not null references app_user on delete cascade,
    skill_id  uuid not null references skill on delete cascade,
    joined_at timestamptz,
    primary key (circle_id, seat),
    unique (circle_id, user_id)
);
create index circle_member_user_ix on circle_member (user_id);
