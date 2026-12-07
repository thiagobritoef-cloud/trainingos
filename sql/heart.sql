-- =====================================================================
-- HEART do TrainingOS (dez/2026)
-- Rodar UMA vez no Supabase: SQL Editor > New query > colar > Run.
-- Cria a tabela de eventos do modo série a série e a função que o
-- painel admin usa para o "T" (Task success) do HEART.
-- Os outros indicadores (H, E, A, R) já vêm de painel_admin.
-- =====================================================================

create table if not exists public.eventos_ux (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  tipo        text not null,               -- serie_inicio | serie_fim | serie_abandono
  dados       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists eventos_ux_tipo_data on public.eventos_ux (tipo, created_at);

alter table public.eventos_ux enable row level security;
drop policy if exists "aluno registra os proprios eventos" on public.eventos_ux;
create policy "aluno registra os proprios eventos"
  on public.eventos_ux for insert to authenticated
  with check (auth.uid() = user_id);
-- (sem policy de select: só a função abaixo, como admin, lê os eventos)

create or replace function public.painel_heart(dias int default 28)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r   jsonb;
  ini timestamptz := now() - make_interval(days => greatest(coalesce(dias, 28), 1));
begin
  if not exists (select 1 from profiles where id = auth.uid() and coalesce(is_admin, false)) then
    raise exception 'acesso negado';
  end if;

  with validos as (
    -- mesmos cortes do painel: sem admin, sem conta de teste, sem duplicada
    -- (to_jsonb evita erro se alguma dessas colunas não existir)
    select p.id
    from profiles p
    where not coalesce(p.is_admin, false)
      and coalesce((to_jsonb(p)->>'teste')::boolean, false) = false
      and coalesce((to_jsonb(p)->>'conta_teste')::boolean, false) = false
      and (to_jsonb(p)->>'duplicada_de') is null
  ),
  ev as (
    select e.* from eventos_ux e
    join validos v on v.id = e.user_id
    where e.created_at >= ini
  )
  select jsonb_build_object(
    'dias',                 dias,
    'alunos',               (select count(distinct user_id) from ev),
    'sessoes_iniciadas',    (select count(*) from ev where tipo = 'serie_inicio'),
    'sessoes_finalizadas',  (select count(*) from ev where tipo = 'serie_fim'),
    'sessoes_completas',    (select count(*) from ev where tipo = 'serie_fim' and coalesce((dados->>'pct')::int, 0) >= 80),
    'sessoes_abandonadas',  (select count(*) from ev where tipo = 'serie_abandono'),
    'pct_series_media',     (select round(avg((dados->>'pct')::numeric), 0) from ev where tipo = 'serie_fim'),
    'minutos_mediana',      (select round((percentile_cont(0.5) within group (order by (dados->>'segundos')::numeric) / 60)::numeric, 0)
                               from ev where tipo = 'serie_fim'),
    'abandono_por_exercicio', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
                                 from (select dados->>'exercicio' as k, count(*) as n
                                       from ev where tipo = 'serie_abandono' group by 1) x)
  ) into r;

  return r;
end
$$;

revoke all on function public.painel_heart(int) from public;
grant execute on function public.painel_heart(int) to authenticated;
