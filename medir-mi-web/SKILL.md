---
name: medir-mi-web
description: Pone en la web del usuario una medición de visitas sin cookies (cuántas visitas, de dónde llegan y cuántas veces pulsan para escribirle) y le da cada lunes las tres cifras; si quiere Google Analytics, pone además un aviso de cookies con Aceptar y Rechazar que no carga nada antes del sí. Úsala siempre que digan «mide mi web», «cuánta gente entra en mi web», «quiero medir mi web», «ponme estadísticas», «de dónde vienen mis clientes de la web», «necesito aviso de cookies», «pon Google Analytics», «cómo fue mi web la semana pasada» o «las cifras del lunes», aunque no digan la palabra analítica.
---

# Medir mi web

La persona no sabe nada de informática. Háblale corto, en palabras de 11 años, y haz tú lo técnico. Lo que de verdad es suyo (iniciar sesión, aceptar condiciones, pagar, decir «publica») se lo pides y esperas.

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
2. **Pregunta dos cosas**, de una en una:
   - «¿La web es de tu negocio?» Si lo es, Vercel gratis (Hobby) no vale: sus condiciones lo limitan a uso personal. El plan Pro cuesta 20 US$ al mes por persona y lo contrata él en vercel.com. No sigas sin que lo sepa.
   - «¿Haces anuncios de Google y necesitas saber cuál te trae clientes?» Si dice que sí, pídele su identificador de Google Analytics (empieza por `G-`). Si dice que no, sin cookies.
3. **Programas:** `node --version` (22 o más; si falta, que lo instale de https://nodejs.org). La herramienta de Vercel se usa sin instalarla, con `npx vercel@latest`. Luego `npx vercel@latest login` y `npx vercel@latest link` en la carpeta de la web: el inicio de sesión lo hace él en el navegador.
4. **Pon la medición:**
   `node <esta skill>/scripts/poner.mjs "<carpeta>"` (añade `--ga G-XXXX` solo si lo pidió; `--privacidad /ruta` es la página donde lo explica).
5. **Pruébala aquí:** `node <esta skill>/scripts/probar.mjs "<carpeta>"`. Todo tiene que salir BIEN.
6. **El almacén de los contadores** (gratis para este uso): en la carpeta de la web,
   `npx vercel@latest integration add upstash/upstash-kv --plan free -m primaryRegion=fra1 --no-env-pull`
   La primera vez se para y da una dirección para aceptar las condiciones: las lee y las acepta él, no tú. Luego repite la orden.
7. **La llave del informe** a Vercel, sin enseñarla. Mac: `npx vercel@latest env add LLAVE_INFORME production < .medir-llave`. Windows (PowerShell): `Get-Content .medir-llave | npx vercel@latest env add LLAVE_INFORME production`.
8. **El texto de privacidad.** Añade a su página de privacidad el texto de `referencias/privacidad.md` (créala si no existe y enlázala al pie). Enséñaselo antes. La guía de la AEPD pide informar aunque no haya que pedir permiso.
9. **Publica solo con su sí:** `npx vercel@latest --prod`. Antes comprueba que existe `.vercelignore` con `.env*`, `material/`, `.medir-llave`, `CLAUDE.md`, `AGENTS.md` y `.claude/` (`poner.mjs` los apunta). Después, `https://<su web>/.env.local`, `/.medir-llave` y `/CLAUDE.md` tienen que dar 404.
10. **Comprueba de verdad:** que abra la web desde el móvil con datos (no desde un navegador en el que abrió `?no-contar`) y pulse el botón de WhatsApp. Lanza `informe.mjs ... --hoy`: tiene que salir 1 visita y 1 pulsación.
11. Dile dos cosas: que abra `su web/?no-contar` en sus aparatos para no contarse, y que cada lunes te pida «las cifras de mi web». Para saber qué enlace funciona, que ponga `?utm_source=instagram` (o `whatsapp`, `tarjeta`…) al final de la dirección que comparte.

## Si la web es de Next.js
`poner.mjs` no la toca. Copia `scripts/web/api-medir.mjs` a `app/api/medir/medir.mjs` y `scripts/web/api-informe.mjs` a `app/api/informe/informe.mjs` (corrige su `import`), crea en cada carpeta un `route.js` que exporte `export const POST = (p) => m.fetch(p)` (o `GET` en informe), copia `medir.js` a `public/` y carga el script en el layout. Con navegación sin recargar solo se cuenta la primera página. Esta vía no está probada: dilo y compruébalo con el paso 10.

## Lo que no hace
- No cuenta personas, cuenta visitas: quien entra dos veces cuenta dos.
- No sabe de dónde venía quien escribe desde la segunda página.
- Alguien con malas intenciones puede inflar las cifras.
- Un botón que no es un enlace a WhatsApp, teléfono o correo se cuenta añadiendo `data-contar="whatsapp"` (o `reserva`).
