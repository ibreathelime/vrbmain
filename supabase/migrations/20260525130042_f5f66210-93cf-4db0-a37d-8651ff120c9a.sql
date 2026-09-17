
-- Lock down SECURITY DEFINER functions: only callable from policies (postgres) not exposed roles
revoke execute on function public.has_role(uuid, app_role) from public, anon, authenticated;
revoke execute on function public.owns_brand(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Restrict storage SELECT policies so only authed users can LIST; public CDN reads still work
drop policy if exists "Public read product images" on storage.objects;
drop policy if exists "Public read brand assets" on storage.objects;
create policy "Auth list product images" on storage.objects for select
  to authenticated using (bucket_id = 'product-images');
create policy "Auth list brand assets" on storage.objects for select
  to authenticated using (bucket_id = 'brand-assets');
