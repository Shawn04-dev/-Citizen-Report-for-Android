import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hvajxyhwwdaclhydaccr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_C_Lc5QYL00WthwVrrFqXNw_s1mwqS5n';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    detectSessionInUrl: false,
  },
});
