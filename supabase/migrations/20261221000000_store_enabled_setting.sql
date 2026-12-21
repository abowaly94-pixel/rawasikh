-- Store visibility switch in admin dashboard.
-- 'true' (default) or 'false'. Missing value is treated as enabled.
INSERT INTO public.site_settings (setting_key, setting_value)
VALUES ('store_enabled', 'true')
ON CONFLICT (setting_key) DO NOTHING;
