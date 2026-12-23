Pégalo en la pestaña Code de la app de Claude.

Monta la pestaña «Conectores» de mi plataforma de 6 Grados.

1. Mira si ya tengo la carpeta «Plataforma» (al lado de mi carpeta «Cerebro», o en Documentos). Si no existe, instálala con: curl -fsSL https://raw.githubusercontent.com/6grados-es/plataforma/main/instalar.sh | bash . Si existe, no la pises.
2. Lee INSTRUCCIONES.md de esa carpeta y síguelo.
3. Revisa uno a uno TODOS los servicios a los que Claude entra por mí, de cualquier tipo (conectores oficiales, logins, tokens, el navegador y las APIs con clave: de mis ficheros de claves y .env mira solo los NOMBRES de las variables, nunca los valores, y no me preguntes si mirarlos) y pruébalos con una llamada real de solo lectura, que no abra el navegador ni pida iniciar sesión: en los programas de terminal (Vercel, GitHub, Supabase…) mira antes si hay sesión guardada y, si no la hay, no lances ninguna orden suya; el que no puedas probar va igualmente, como pendiente. Una tarjeta por servicio, con sus cuentas dentro (si tengo dos Gmail, una tarjeta de Gmail con dos cuentas), cada una con su tipo y si funciona. Ponle a cada servicio su logo.
4. Escríbelo en datos.js (solo «conectores», cambiando solo esa parte y sin borrar los comentarios que tiene el archivo), pon mi nombre en «cliente», desbloquea la pestaña y pon la fecha de hoy. No toques las demás.
5. Nunca escribas contraseñas, claves ni tokens. Si algo falla, márcalo y dime qué hacer.
6. Ábremela con el puente (http://localhost:4700) y dime en dos líneas qué has puesto.