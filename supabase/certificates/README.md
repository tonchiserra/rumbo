# Supabase certificate

`prod-ca-2021.crt` is Supabase's **public** root CA. The database scripts
(`scripts/lib/connection.mjs`) use it to verify the server certificate
(equivalent to `sslmode=verify-full`). It is committed because CI needs it too.

Download: project dashboard → Database → Settings → SSL Configuration → Download certificate.
