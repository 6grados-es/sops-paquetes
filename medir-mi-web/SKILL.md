---
name: medir-mi-web
description: Pone en la web del usuario una medición de visitas sin cookies (cuántas visitas, de dónde llegan y cuántas veces pulsan para escribirle) y le da cada lunes las tres cifras; si quiere Google Analytics, pone además un aviso de cookies con Aceptar y Rechazar que no carga nada antes del sí. Úsala siempre que digan «mide mi web», «cuánta gente entra en mi web», «quiero medir mi web», «ponme estadísticas», «de dónde vienen mis clientes de la web», «necesito aviso de cookies», «pon Google Analytics», «cómo fue mi web la semana pasada» o «las cifras del lunes», aunque no digan la palabra analítica.
---

# Medir mi web

La persona no sabe nada de informática. Háblale corto, en palabras de 11 años, y haz tú lo técnico. Instala, escribe y maneja tú su ordenador y su Chrome (pide una vez que apruebe el control). Lo que de verdad es suyo (iniciar sesión, la contraseña del ordenador, aceptar condiciones, pagar, decidir, sus datos, lo del móvil y decir «publica») se lo pides y esperas. Si la persona trae el encargo del SOP de medir visitas y dice algo distinto, manda el encargo.

Nada de esto es asesoría legal. Si tiene datos delicados (salud, menores) o hace publicidad, dile que lo consulte y enséñale las guías de la AEPD: https://www.aepd.es/guias/guia-cookies.pdf y https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf

## Las cifras de cada lunes
Si pide «las cifras de hoy», lanza el mismo guion con `--hoy`. Si solo pide las cifras: busca la carpeta de la web (la que tiene `.medir-llave`) y lanza
`node <esta skill>/scripts/informe.mjs "<carpeta>" https://<su web>`
Cuéntale las tres cifras y propón UNA cosa para esta semana:
- Pocas visitas: enseñar la web en más sitios (perfil de Instagram, ficha de Google, firma del correo).
- Un origen gana claramente: repetir lo que se hizo allí.
- Muchas visitas y casi nadie pulsa para escribir: cambiar lo primero que se ve y el botón.
Con menos de unas 30 visitas en la semana no saques conclusiones: dilo.
«Pulsaron» no es «escribieron»: los mensajes de verdad se miran en su WhatsApp o correo.

## Ponerlo por primera vez

1. **Mira la carpeta.** Tiene que ser la de su web y publicarse en Vercel. Páginas `.html`: sigue. Next.js: ver abajo. WordPress, Wix, Shopify u otra plataforma: esto no vale; dile que mire las estadísticas que trae la suya, no toques nada.
2. **Pregunta las tres cosas juntas**, cada una con su respuesta por defecto:
   - «¿La web es de un negocio?» (por defecto, sí). Si lo es, Vercel gratis (Hobby) no vale: sus condiciones lo limitan a uso personal. El plan Pro cuesta 20 US$ al mes por persona: si no lo tiene, abre tú la página del plan, lo paga él, y no sigas sin que lo sepa.
   - «¿Haces anuncios y necesitas saber cuál trae clientes?» (por defecto, no: sin cookies). Si dice que sí, busca tú el identificador (empieza por `G-`) en analytics.google.com, en su Chrome; la sesión la inicia él.
   - «¿Qué nombre y correo pongo en la página de privacidad?» (por defecto, los que ya salgan en la web).
3. **Programas, instálalos tú:** `node --version` (22 o más). Si falta: en Mac con brew si lo tiene y, si no, con el instalador LTS de nodejs.org; en Windows, `winget install -e --id OpenJS.NodeJS.LTS --source winget`. Git, solo si la carpeta lo usa (en Windows, `winget install -e --id Git.Git --source winget`). En Windows usa `curl.exe` y `npx.cmd` en lugar de `curl` y `npx`, y recarga el PATH tras instalar. La herramienta de Vercel se usa sin instalarla, con `npx vercel@latest`. Luego `npx vercel@latest login` y `npx vercel@latest link` en la carpeta de la web: el inicio de sesión lo hace él en el navegador.
4. **Pon la medición:**
   `node <esta skill>/scripts/poner.mjs "<carpeta>"` (añade `--ga G-XXXX` solo si lo pidió; `--privacidad /ruta` es la página donde lo explica).
5. **Pruébala aquí:** `node <esta skill>/scripts/probar.mjs "<carpeta>"`. Todo tiene que salir BIEN. Después copia `scripts/informe.mjs` a `material/informe.mjs` de su web: `material/` no se publica.
6. **El almacén de los contadores** (gratis para este uso; si el proyecto ya tiene uno, úsalo y salta este paso): en la carpeta de la web,
   `npx vercel@latest integration add upstash/upstash-kv --plan free -m primaryRegion=fra1 --no-env-pull`
   La primera vez se para y da una dirección para aceptar las condiciones: ábrela tú en su Chrome; las lee y las acepta él, no tú. Luego repite la orden.
7. **La llave del informe** a Vercel, sin enseñarla. Mac: `npx vercel@latest env add LLAVE_INFORME production < .medir-llave`. Windows (PowerShell): `Get-Content .medir-llave | npx vercel@latest env add LLAVE_INFORME production`.
8. **El texto de privacidad.** Añade a su página de privacidad el texto de `referencias/privacidad.md` (créala si no existe y enlázala al pie). Enséñaselo antes. La guía de la AEPD pide informar aunque no haya que pedir permiso.
9. **Publica solo con su sí:** `npx vercel@latest --prod`. Antes comprueba que existe `.vercelignore` con `.env*`, `material/`, `.medir-llave`, `CLAUDE.md`, `AGENTS.md` y `.claude/` (`poner.mjs` los apunta). Después, `https://<su web>/.env.local`, `/.medir-llave`, `/material/informe.mjs` y `/CLAUDE.md` tienen que dar 404.
10. **Comprueba de verdad:** que abra la web desde el móvil con datos (no desde un navegador en el que abrió `?no-contar`) y pulse el botón de WhatsApp. Lanza `informe.mjs ... --hoy`: tiene que salir 1 visita y 1 pulsación.
11. **Deja lo del lunes:** abre tú en su ordenador `su web/?no-contar` y pídele que la abra también en el móvil. Añade a su `CLAUDE.md`, sin borrar nada, que ante «las cifras de hoy» o «las cifras de mi web» se lance `node material/informe.mjs . https://<su web>` (con `--hoy` para las de hoy), con las reglas de «Las cifras de cada lunes». Apunta tú en su calendario «cifras de la web», cada lunes y sin invitados (si no llegas a su calendario, dilo). Para saber qué enlace funciona, que ponga `?utm_source=instagram` (o `whatsapp`, `tarjeta`) al final de la dirección que comparte.

## Si la web es de Next.js
`poner.mjs` no la toca. Copia `scripts/web/api-medir.mjs` a `app/api/medir/medir.mjs` y `scripts/web/api-informe.mjs` a `app/api/informe/informe.mjs` (corrige su `import`), crea en cada carpeta un `route.js` que exporte `export const POST = (p) => m.fetch(p)` (o `GET` en informe), copia `medir.js` a `public/` y carga el script en el layout. Con navegación sin recargar solo se cuenta la primera página. Esta vía no está probada: dilo y compruébalo con el paso 10.

## Lo que no hace
- No cuenta personas, cuenta visitas: quien entra dos veces cuenta dos.
- No sabe de dónde venía quien escribe desde la segunda página.
- Alguien con malas intenciones puede inflar las cifras.
- Un botón que no es un enlace a WhatsApp, teléfono o correo se cuenta añadiendo `data-contar="whatsapp"` (o `reserva`).
