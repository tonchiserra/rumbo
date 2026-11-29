# Certificado de Supabase

`prod-ca-2021.crt` es la CA raíz **pública** de Supabase. Los scripts de base de datos
(`scripts/lib/conexion.mjs`) la usan para verificar el certificado del servidor
(equivale a `sslmode=verify-full`). Se commitea porque CI también la necesita.

Descarga: dashboard del proyecto → Database → Settings → SSL Configuration → Download certificate.
