# Inicio de sesión

Una pantalla de entrada para tu web, con las formas que elijas: contraseña del equipo, correo y contraseña, Google y huella o cara. Lo que apagas se rechaza también en el servidor.

## Para instalarlo, pega esto en Claude

> Instala la skill inicio-de-sesion: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/inicio-de-sesion.zip en una carpeta temporal, descomprímelo y ejecuta dentro `node inicio-de-sesion/instalar.mjs`.

Después abre un chat nuevo en la carpeta de tu web y di: «Ponle un inicio de sesión a mi web».

## Qué necesitas

- Claude con la pestaña Code (plan de pago) y Node 20 o más.
- Tu web publicada en Vercel (gratis solo para uso personal; para un negocio, plan de pago) o en un servidor con Node.
- Con contraseña del equipo, correo y contraseña o huella: un proyecto de Supabase (hay plan gratis).
- Con Google: tu cuenta de Google.

Las claves las pones tú en tu panel. Claude no te las pide por el chat.

## Cómo se comprueba que funciona

Abre tu web en una ventana privada: tiene que salir la pantalla de entrada con tus formas y ninguna más, y no verse nada antes de entrar. En tu ordenador: `node pruebas/probar.mjs` (y `node pruebas/navegador.mjs` si tienes Chrome).

---
6 Grados
