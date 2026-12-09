-- Community Tray, automatic (KT, 8 Dec 2026): every cast finished in the resin lab is kept in the shared tray,
-- shown in 3D, and counted. A cast is still only its 8x8 colour sample; from the 3D bench it also records which
-- mold it came from (a short id such as 'custard'), so the tray can rebuild that cap. Never a name or a photo.
alter table public.community_keycaps add column design text check (design is null or design ~ '^[a-z]{2,12}$');

create or replace function public.keycap_feed(p_before_time timestamptz default null,p_before_id uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'texture',texture,'design',design,'created_at',created_at) order by created_at desc,id desc),'[]'::jsonb)
  from (select id,texture,design,created_at from public.community_keycaps where status='public'
    and (p_before_time is null or (created_at,id)<(p_before_time,p_before_id))
    order by created_at desc,id desc limit 25) x;
$$;
create or replace function public.keycap_mine(p_author uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'texture',texture,'design',design,'status',status,'created_at',created_at) order by created_at desc),'[]'::jsonb)
  from (select id,texture,design,status,created_at from public.community_keycaps where author_id=p_author order by created_at desc limit 100) x;
$$;
-- The number the counter shows: casts in the tray right now (withdrawn ones and ones held for review are not counted).
create function public.keycap_count()
returns bigint language sql stable security invoker set search_path='' as $$
  select count(*) from public.community_keycaps where status='public';
$$;

-- Saving is automatic now, so the limits are wider. They still stop one visitor, or a script, from flooding the tray.
drop function public.keycap_submit(uuid,text);
create function public.keycap_submit(p_author uuid,p_texture text,p_design text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_id uuid; v_status text;
begin
  if p_texture is null or p_texture !~ '^[0-9a-f]{192}$' then return jsonb_build_object('ok',false,'status',400,'error','Invalid cast texture.'); end if;
  if p_design is not null and p_design !~ '^[a-z]{2,12}$' then return jsonb_build_object('ok',false,'status',400,'error','Invalid cast design.'); end if;
  perform pg_advisory_xact_lock(64158205);
  select id,status into v_id,v_status from public.community_keycaps where author_id=p_author and texture=p_texture;
  if found then
    if v_status<>'public' then return jsonb_build_object('ok',false,'status',409,'error','This exact cast has already been removed.'); end if;
    return jsonb_build_object('ok',true,'id',v_id,'existing',true);
  end if;
  if exists(select 1 from public.wall_bans where user_id=p_author) then
    return jsonb_build_object('ok',false,'status',403,'error','Posting is unavailable for this visitor.');
  end if;
  if (select count(*) from public.community_keycaps where author_id=p_author and created_at>now()-interval '10 minutes')>=6
  or (select count(*) from public.community_keycaps where author_id=p_author and created_at>now()-interval '1 day')>=30
  or (select count(*) from public.community_keycaps where author_id=p_author)>=500 then
    return jsonb_build_object('ok',false,'status',429,'error','Cast sharing limit reached. Please try again later.');
  end if;
  if (select count(*) from public.community_keycaps where created_at>now()-interval '1 day')>=500
  or (select count(*) from public.community_keycaps)>=50000 then
    return jsonb_build_object('ok',false,'status',429,'error','The community collection is full for now.');
  end if;
  insert into public.community_keycaps(author_id,texture,design) values(p_author,p_texture,p_design) returning id into v_id;
  return jsonb_build_object('ok',true,'id',v_id,'existing',false);
end $$;
revoke all on function public.keycap_submit(uuid,text,text),public.keycap_count() from public,anon,authenticated;
grant execute on function public.keycap_submit(uuid,text,text),public.keycap_count() to service_role;
