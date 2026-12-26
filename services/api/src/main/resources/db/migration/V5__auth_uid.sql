-- Sign-in moved from Firebase to Supabase Auth. The column holds auth.users.id; there is no foreign key because that schema belongs to Supabase.
alter table app_user rename column firebase_uid to auth_uid;
