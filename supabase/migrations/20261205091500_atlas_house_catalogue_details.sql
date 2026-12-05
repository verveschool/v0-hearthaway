-- Atlas House property details verified against the operator's listing.
-- Keep the reviewed building copy when the StuRents refresh replaces the payload.
create or replace function catalogue.apply_atlas_house_details()
returns trigger language plpgsql set search_path = pg_catalog as $$
declare
  details constant jsonb := $details$
  {
    "address": "79 Heavitree Road, EX1 2FR",
    "description": "Atlas House is student accommodation on Heavitree Road in Exeter, across from the University of Exeter’s St Luke’s Campus. Choose an en-suite room in a shared flat or a self-contained studio. Residents have a separate study room, a shared lounge and an outdoor courtyard. Waitrose is next door.",
    "sourceUrl": "https://wearehomesforstudents.com/student-Accommodation/exeter/atlas-house",
    "amenities": ["Separate study room", "Communal lounge and TV", "Pool table", "Communal kitchen", "Outdoor courtyard", "Secure bike parking", "CCTV", "Accessible accommodation options"],
    "inclusions": ["Utility bills included", "Broadband up to 100 Mbps", "Contents insurance included, subject to policy terms"],
    "roomFeatures": ["En-suite rooms in shared flats", "Self-contained studios"],
    "universities": ["University of Exeter"],
    "transportConnections": ["Streatham Campus is about 15 minutes away by bus, according to Homes for Students."],
    "landmarks": ["University of Exeter St Luke’s Campus", "Waitrose Heavitree", "Exeter city centre"],
    "locationInfo": ["St Luke’s Campus is across Heavitree Road. The building has 75 beds and a published EPC rating of B."],
    "policies": ["Homes for Students offers No Visa, No Pay and No Place, No Pay, subject to its cancellation terms."],
    "contractTerms": ["Tenancy dates and lengths vary by room and academic year. See individual room listings for contract details.", "Homes for Students advertises a £49 deposit. Confirm the amount for your chosen tenancy."],
    "depositNote": "Homes for Students advertises a £49 deposit. Confirm the amount for your chosen tenancy."
  }
  $details$::jsonb;
begin
  new.payload := new.payload || details;
  new.card_payload := coalesce(new.card_payload, new.payload) || details;
  if jsonb_array_length(new.payload->'buildings') = 1 then
    new.payload := jsonb_set(new.payload, '{buildings,0,address}', '"79 Heavitree Road"');
    new.card_payload := jsonb_set(new.card_payload, '{buildings,0,address}', '"79 Heavitree Road"', false);
  end if;
  return new;
end
$$;

create trigger apply_atlas_house_details
before insert or update of payload, card_payload
on public.ha_catalogue_properties
for each row when (
  new.provider = 'homes-for-students' and new.slug = 'homes-for-students-atlas-house-exeter'
)
execute function catalogue.apply_atlas_house_details();

update public.ha_catalogue_properties
set payload = payload
where provider = 'homes-for-students' and slug = 'homes-for-students-atlas-house-exeter';
