import { createClient } from '@supabase/supabase-js';

// Singleton Supabase client, shared across the whole app.
// The anon key identifies the app; the user's session (JWT) identifies the person.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
