/*
# Create DEPTEL297 auth user

1. Creates the initial operator account for NightShield system access.
- Email: deptel297@nightshield.ops
- Password: DEPTEL297
- Agent ID: DEPTEL297
2. Email confirmation is set to true so login works immediately.
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'deptel297@nightshield.ops') THEN
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'deptel297@nightshield.ops',
      crypt('DEPTEL297', gen_salt('bf')),
      now(),
      now(),
      now(),
      jsonb_build_object('agent_id', 'DEPTEL297', 'role', 'OPERATOR'),
      jsonb_build_object('agent_id', 'DEPTEL297')
    );
  END IF;
END $$;
