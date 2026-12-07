-- Server-only projection used by the Shinrabansho importer.
create view public.erp_student_activity as
select 'profile'::text as kind, p.id as source_id, p.id as account_id,
       p.updated_at as updated_at,
       jsonb_build_object('first_name',p.first_name,'last_name',p.last_name,'email',u.email,
         'phone',p.phone,'country',p.country,'city',p.city,'university',p.university,
         'study_level',p.study_level,'move_in_window',p.move_in_window,'budget_range',p.budget_range,
         'accommodation_preference',p.accommodation_preference,'created_at',p.created_at) as details
from public.profiles p join auth.users u on u.id=p.id
union all
select 'enquiry', e.id, e.student_id, e.updated_at,
       jsonb_build_object('first_name',e.first_name,'last_name',e.last_name,'email',e.contact_email,
         'phone',e.phone,'country',e.country,'city',e.city,'university',e.university,
         'move_in_window',e.move_in_window,'stay_duration',e.stay_duration,'budget_range',e.budget_range,
         'accommodation_preference',e.accommodation_preference,'priorities',e.priorities,'message',e.message,
         'room_slug',e.room_slug,'status',e.status,'enquiry_type',e.enquiry_type,'created_at',e.created_at)
from public.enquiries e
union all
select 'booking', b.id, b.student_id, b.updated_at,
       jsonb_build_object('room_slug',b.room_slug,'status',b.status,'message',b.message,'created_at',b.created_at)
from public.booking_requests b;

revoke all on public.erp_student_activity from public, anon, authenticated;
grant select on public.erp_student_activity to service_role;
