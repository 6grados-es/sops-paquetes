-- La tabla de la puerta. Pégalo en Supabase → SQL Editor (o que lo aplique tu Claude) una sola vez.
-- Con la seguridad por filas encendida y sin ninguna regla, la clave pública no puede leer ni escribir nada:
-- solo entra el servidor, con la clave secreta.
create table if not exists public.entrada_datos (
  k text primary key,
  v jsonb not null,
  caduca timestamptz
);
alter table public.entrada_datos enable row level security;
revoke all on public.entrada_datos from anon, authenticated;
grant select, insert, update, delete on public.entrada_datos to service_role;

create or replace function public.entrada_sumar(p_k text, p_ttl int, p_tope int)
returns int language plpgsql set search_path = '' as $$
declare n int;
begin
  delete from public.entrada_datos where caduca < now();
  insert into public.entrada_datos as d (k, v, caduca)
  values (p_k, to_jsonb(1), now() + make_interval(secs => p_ttl))
  on conflict (k) do update set
    v = to_jsonb((d.v #>> '{}')::int + 1),
    caduca = case when (d.v #>> '{}')::int + 1 = p_tope then now() + make_interval(secs => p_ttl) else d.caduca end
  returning (v #>> '{}')::int into n;
  return n;
end $$;

create or replace function public.entrada_cambiar(p_k text, p_antes jsonb, p_despues jsonb)
returns boolean language plpgsql set search_path = '' as $$
begin
  update public.entrada_datos set v = p_despues where k = p_k and v = p_antes;
  return found;
end $$;

revoke all on function public.entrada_sumar(text, int, int) from public, anon, authenticated;
revoke all on function public.entrada_cambiar(text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.entrada_sumar(text, int, int) to service_role;
grant execute on function public.entrada_cambiar(text, jsonb, jsonb) to service_role;
