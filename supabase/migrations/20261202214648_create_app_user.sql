-- Alta de usuario: la fila de app_users y, para Guía y Jefe de guías, el vínculo con un guía (uno ya cargado o uno
-- nuevo con el mismo nombre) en una sola transacción. Auth crea el usuario antes, desde el servidor con la clave de
-- servicio; si esto falla, el servidor lo borra de Auth.
create function public.create_app_user(
  p_id uuid,
  p_email text,
  p_full_name text,
  p_role text,
  p_created_by uuid,
  p_guide_id bigint default null,
  p_guide_phone text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'not_authorized';
  end if;

  insert into public.app_users (id, email, full_name, role, must_change_password, created_by)
  values (p_id, p_email, p_full_name, p_role, true, p_created_by);

  if p_guide_id is not null and p_guide_phone is not null then
    raise exception 'guide_not_linkable';
  end if;

  if p_guide_id is not null then
    -- Solo un guía activo que todavía no tiene usuario. Su nombre y teléfono no se tocan.
    update public.guides set user_id = p_id where id = p_guide_id and user_id is null and active;
    if not found then raise exception 'guide_not_linkable'; end if;
  elsif p_guide_phone is not null then
    insert into public.guides (full_name, phone, user_id, created_by)
    values (p_full_name, p_guide_phone, p_id, p_created_by);
  end if;
end;
$$;

revoke execute on function public.create_app_user(uuid, text, text, text, uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.create_app_user(uuid, text, text, text, uuid, bigint, text) to service_role;

-- Un guía solo se vincula a un usuario de rol Guía o Jefe de guías, venga de esta alta o de Ajustes → Guías.
create function private.guides_user_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.app_users u where u.id = new.user_id and u.role in ('guide', 'guide_lead')) then
    raise exception 'user_not_linkable';
  end if;
  return new;
end;
$$;

create trigger guides_user_role
before insert or update of user_id on public.guides
for each row when (new.user_id is not null)
execute function private.guides_user_role();
