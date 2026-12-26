alter table profile add column photo_url text;
alter table profile add column university text not null default '';
alter table profile add column phone text;
alter table profile add column phone_verified boolean not null default false;

create table user_publication (
    id          uuid primary key,
    user_id     uuid not null references app_user on delete cascade,
    title       text not null check (length(title) between 1 and 300),
    authors     text not null default '',
    venue       text not null default '',
    year        int check (year between 1900 and 2100),
    url         text,
    created_at  timestamptz not null default now()
);
create index user_publication_user_ix on user_publication (user_id, created_at desc);

create table user_achievement (
    id          uuid primary key,
    user_id     uuid not null references app_user on delete cascade,
    title       text not null check (length(title) between 1 and 200),
    description text not null default '',
    year        int check (year between 1900 and 2100),
    created_at  timestamptz not null default now()
);
create index user_achievement_user_ix on user_achievement (user_id, created_at desc);
