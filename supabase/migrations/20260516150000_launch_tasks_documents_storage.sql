-- Launch: tasks write policies, document insert, storage bucket + policies

-- Tasks: UK admin creates; assignees update status
create policy tasks_insert_uk on public.tasks
  for insert to authenticated
  with check (auth_user_role() = 'uk_admin' and created_by = auth.uid());

create policy tasks_update_uk on public.tasks
  for update to authenticated
  using (auth_user_role() = 'uk_admin')
  with check (auth_user_role() = 'uk_admin');

create policy tasks_update_site on public.tasks
  for update to authenticated
  using (
    auth_user_role() = 'site_manager'
    and centre_id is not distinct from auth_user_centre_id()
  )
  with check (
    auth_user_role() = 'site_manager'
    and centre_id is not distinct from auth_user_centre_id()
  );

create policy tasks_update_region on public.tasks
  for update to authenticated
  using (
    auth_user_role() = 'region_manager'
    and (
      region_id is not distinct from auth_user_region_id()
      or centre_id in (select id from centres where region_id = auth_user_region_id())
    )
  )
  with check (
    auth_user_role() = 'region_manager'
    and (
      region_id is not distinct from auth_user_region_id()
      or centre_id in (select id from centres where region_id = auth_user_region_id())
    )
  );

-- Documents: insert metadata (files via storage policies)
create policy documents_insert_scoped on public.documents
  for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and (
      auth_user_role() = 'uk_admin'
      or (
        auth_user_role() = 'site_manager'
        and centre_id is not distinct from auth_user_centre_id()
        and region_id is null
      )
    )
  );

-- Storage bucket (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hs-documents',
  'hs-documents',
  false,
  52428800,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Path layout: centre/{centre_id}/{document_id}/{filename}
create policy hs_documents_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'hs-documents'
    and (
      auth_user_role() = 'uk_admin'
      or (
        auth_user_role() = 'region_manager'
        and (storage.foldername(name))[1] = 'centre'
        and (storage.foldername(name))[2]::uuid in (
          select id from centres where region_id = auth_user_region_id()
        )
      )
      or (
        auth_user_role() = 'site_manager'
        and (storage.foldername(name))[1] = 'centre'
        and (storage.foldername(name))[2]::uuid = auth_user_centre_id()
      )
    )
  );

create policy hs_documents_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'hs-documents'
    and (
      auth_user_role() = 'uk_admin'
      or (
        auth_user_role() = 'site_manager'
        and (storage.foldername(name))[1] = 'centre'
        and (storage.foldername(name))[2]::uuid = auth_user_centre_id()
      )
    )
  );

create policy hs_documents_delete_uk on storage.objects
  for delete to authenticated
  using (bucket_id = 'hs-documents' and auth_user_role() = 'uk_admin');

-- Concerns: ensure managers can update (WITH CHECK required for UPDATE)
drop policy if exists concerns_update_managers on public.concerns;
create policy concerns_update_managers on public.concerns
  for update to authenticated
  using (
    auth_user_role() = 'uk_admin'
    or (
      auth_user_role() = 'region_manager'
      and exists (
        select 1 from centres c
        where c.id = concerns.centre_id
          and c.region_id = auth_user_region_id()
      )
    )
  )
  with check (
    auth_user_role() = 'uk_admin'
    or (
      auth_user_role() = 'region_manager'
      and exists (
        select 1 from centres c
        where c.id = concerns.centre_id
          and c.region_id = auth_user_region_id()
      )
    )
  );
