-- Atomically accept team-size submissions using an unguessable collection token.
create or replace function public.submit_team_size_response(
 p_share_token text,p_full_name text,p_email text,p_size text,p_color text,p_quantity integer,p_note text default null
) returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare c public.team_size_collections%rowtype;v_total integer;v_id uuid;
begin
 if length(trim(coalesce(p_full_name,'')))<2 or position('@' in coalesce(p_email,''))<2 then raise exception 'Enter a valid name and email.' using errcode='22023';end if;
 if p_quantity is null or p_quantity<1 or p_quantity>20 then raise exception 'Quantity must be between 1 and 20.' using errcode='22023';end if;
 select * into c from public.team_size_collections where share_token=p_share_token for update;
 if not found or c.status<>'open' then raise exception 'This team size collection is not accepting responses.' using errcode='P0002';end if;
 if c.deadline is not null and c.deadline<now() then raise exception 'The response deadline has passed.' using errcode='P0001';end if;
 select coalesce(sum(quantity),0) into v_total from public.team_size_responses where collection_id=c.id;
 if v_total+p_quantity>c.quantity_limit then raise exception 'This collection has reached its quantity limit.' using errcode='P0001';end if;
 insert into public.team_size_responses(collection_id,full_name,email,size,color,quantity,note)
 values(c.id,trim(p_full_name),lower(trim(p_email)),left(p_size,40),left(p_color,40),p_quantity,left(p_note,500))
 returning id into v_id;
 return v_id;
end;
$$;
revoke all on function public.submit_team_size_response(text,text,text,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.submit_team_size_response(text,text,text,text,text,integer,text) to service_role;
