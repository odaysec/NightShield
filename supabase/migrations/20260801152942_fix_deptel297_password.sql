/*
# Fix DEPTEL297 password hash

The previous migration created the user with a bcrypt cost factor of 6 (pgcrypto default).
Supabase GoTrue expects bcrypt cost 10. This updates the hash to use cost 10.
*/

UPDATE auth.users
SET encrypted_password = crypt('DEPTEL297', gen_salt('bf', 10)),
    updated_at = now()
WHERE email = 'deptel297@nightshield.ops';
