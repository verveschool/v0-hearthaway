begin;
select pg_advisory_xact_lock(hashtext('hearthaway catalogue import'));
do $$
declare
  data jsonb := $data$[{"key": "classic-plus", "name": "Classic Plus", "price": 451, "images": ["/accommodation/vita/0c219d860152532f.webp", "/accommodation/vita/5342e5c118b8b6ca.webp", "/accommodation/vita/e40f82e63ce181de.webp"], "originalImages": ["https://assets2.brandfolder.io/bf-boulder-prod/f62kbp2pvzqp6t7cj4gs97x/v/59356211/original/VITASTUDENT_LEWISHAM_APRIL2021%2053.jpg?w=2500", "https://assets2.brandfolder.io/bf-boulder-prod/m4958scvth55tv8h2m5ckvb3/v/59356209/original/VITASTUDENT_LEWISHAM_APRIL2021%2046.jpg?w=2500", "https://assets2.brandfolder.io/bf-boulder-prod/mxwjnjm38vw76ht58sgm5m3/v/59356210/original/VITASTUDENT_LEWISHAM_APRIL2021%2047.jpg?w=2500"]}, {"key": "premium", "name": "Premium", "price": 459, "images": ["https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2062.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2055_RT.jpg?w=2500"], "originalImages": ["https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2062.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2055_RT.jpg?w=2500"]}, {"key": "deluxe", "name": "Deluxe", "price": 564, "images": ["https://www.vitastudent.com/wp-content/uploads/2023/02/DELUXE-ROOM-3304-VITA-LEWISHAM-AUG-20221352-RT-3.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(1).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/02/DELUXE-ROOM-3304-VITA-LEWISHAM-AUG-20221352-RT-7.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(8).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(4).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(5).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(11).jpg?w=2500"], "originalImages": ["https://www.vitastudent.com/wp-content/uploads/2023/02/DELUXE-ROOM-3304-VITA-LEWISHAM-AUG-20221352-RT-3.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(1).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/02/DELUXE-ROOM-3304-VITA-LEWISHAM-AUG-20221352-RT-7.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(8).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(4).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(5).jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/DELUXE%20ROOM%203304%20VITA%20-%20LEWISHAM%20-%20AUG%2020221352%20-%20RT%20(11).jpg?w=2500"]}, {"key": "ultimate-vita", "name": "Ultimate Vita", "price": 549, "images": ["https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2060_RT.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2054_RT.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2055_RT.jpg?w=2500"], "originalImages": ["https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2060_RT.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2054_RT.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2055_RT.jpg?w=2500"]}, {"key": "accessible-room", "name": "Accessible Room", "price": null, "images": ["https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2062.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2061.jpg?w=2500"], "originalImages": ["https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2062.jpg?w=2500", "https://www.vitastudent.com/wp-content/uploads/2023/03/VITASTUDENT_LEWISHAM_APRIL2021%2061.jpg?w=2500"]}]$data$::jsonb;
  source_id text := 'vita-lewisham-2027-20261201';
  owner_id uuid;
  room_id uuid;
  room_slug text;
  next_order integer;
  next_ordinal integer;
  media_ordinal integer := 0;
  entry jsonb;
  photo jsonb;
  payload jsonb;
  rent numeric;
begin
  select id into strict owner_id from catalogue.properties where slug='london-vita-student-lewisham' and provider='vita-student';
  if not exists (select 1 from public.ha_catalogue_properties where id=owner_id) then raise exception 'Lewisham is not published'; end if;
  insert into catalogue_staging.source_snapshots(source_commit,snapshot)
  values(source_id,jsonb_build_object('source','https://www.vitastudent.com/en/cities/london/lewisham-exchange/','checkedOn','2026-12-01','academicYear','2027/28','rooms',data))
  on conflict (source_commit) do nothing;
  select coalesce(max(sort_order),0) into next_order from public.ha_catalogue_rooms;
  select coalesce(max(ordinal),0) into next_ordinal from public.ha_catalogue_rooms where property_id=owner_id;
  for entry in select value from jsonb_array_elements(data) loop
    room_slug := 'london-vita-student-lewisham--' || (entry->>'key');
    if exists(select 1 from catalogue.rooms where slug=room_slug and property_id<>owner_id) then raise exception 'Room ownership conflict for %', room_slug; end if;
    insert into catalogue.rooms(slug,property_id,source_key,identity_basis)
    values(room_slug,owner_id,null,'provider room category')
    on conflict (slug) do nothing;
    select id into strict room_id from catalogue.rooms where slug=room_slug and property_id=owner_id;
    rent := (entry->>'price')::numeric;
    payload := jsonb_build_object('name',entry->>'name','image',entry->'images'->>0,'images',entry->'images',
      'status',null,'available',null,'priceFrom',rent,'pricePerNight',null,'nightlyPriceLabel',null,
      'priceLabel',case when rent is null then '' else '£' || rent::text || '/week · 2027/28 (checked 1 Dec 2026)' end,
      'academicYear','2027/28','minimumOccupancy',null,'maximumOccupancy',null,
      'sourceRent',case when rent is null then null else jsonb_build_object('currency','GBP','period','week','amountMinor',(rent*100)::int) end);
    if not exists(select 1 from public.ha_catalogue_rooms where id=room_id) then
      next_order := next_order + 1; next_ordinal := next_ordinal + 1;
      insert into public.ha_catalogue_rooms(id,slug,property_id,ordinal,sort_order,search_text,payload,card_payload)
      values(room_id,room_slug,owner_id,next_ordinal,next_order,lower('London Vita Student Lewisham Exchange ' || (entry->>'name')),payload,payload);
    end if;
    for photo in select value from jsonb_array_elements(entry->'images') loop
      media_ordinal := media_ordinal + 1;
      insert into catalogue.media(property_id,room_id,source_commit,ordinal,role,url,provenance)
      values(owner_id,room_id,source_id,media_ordinal,'room-gallery',photo#>>'{}',jsonb_build_object('sourcePage','https://www.vitastudent.com/en/cities/london/lewisham-exchange/','originals',entry->'originalImages'))
      on conflict (source_commit,ordinal) do nothing;
    end loop;
    if rent is not null then
      insert into catalogue.price_observations(source_commit,property_id,room_id,observation_key,amount,currency,period,source_url,academic_year,confidence,provenance)
      values(source_id,owner_id,room_id,room_slug,rent,'GBP','week','https://www.vitastudent.com/en/cities/london/lewisham-exchange/','2027/28','published',jsonb_build_object('checkedOn','2026-12-01'))
      on conflict (source_commit,observation_key) do nothing;
    end if;
  end loop;
  update public.ha_catalogue_properties set search_text=search_text || ' classic plus premium deluxe ultimate vita accessible room'
  where id=owner_id and search_text not like '%classic plus premium deluxe ultimate vita accessible room%';
end $$;
commit;
