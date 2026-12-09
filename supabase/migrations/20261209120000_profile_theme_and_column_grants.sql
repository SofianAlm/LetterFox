alter table public.profiles
  add column theme text not null default 'midnight'
  check (theme in (
    'midnight', 'dusk', 'ocean', 'aurora', 'slate', 'noir', 'ember', 'plum',
    'velvet', 'forest', 'matinee', 'nordic', 'popcorn', 'sky', 'sage', 'sakura'
  ));

-- Users may only edit their own presentation fields. Before this, the
-- table-wide UPDATE grant let any signed-in user set their own is_admin.
revoke update on public.profiles from anon, authenticated;
revoke update (id, is_admin, created_at) on public.profiles from anon, authenticated;
grant update (display_name, avatar_color, theme) on public.profiles to authenticated;
