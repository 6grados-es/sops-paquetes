---
name: elegir-forma-clientes
description: Elige por cuál de las cuatro formas de conseguir clientes empezar (boca a boca, contacto frío, contenido o anuncios) según tu tiempo, tu dinero y tu objetivo, y escribe lo que vas a decir, palabra por palabra. Úsala siempre que digan «necesito clientes», «cómo consigo clientes», «¿hago anuncios?», «¿me pongo con los vídeos?», «a quién escribo», «qué le digo a la gente» o «/elegir-forma-clientes».
---

# Elegir la forma de conseguir clientes

El método entero está en `referencias/encargo.md`: síguelo. Su paso 1 (instalar esta skill) ya está hecho si estás leyendo esto: sáltalo. El guion se lanza desde la carpeta de trabajo de la persona, con su ruta completa dentro de esta skill (abajo va corta). Da antes de pedir: primero algo que le sirva a la otra persona, después la pregunta y al final la venta.

**A. Pregunta todo junto, en un solo mensaje, cada cosa con su respuesta por defecto** (las siete del encargo; lo que no conteste va por defecto y lo que ya sepas de la persona, propónselo). El objetivo, para el guion: clientes cuanto antes (`clientes`), que otros negocios le abran la puerta (`negocios`), que le encuentren (`que-me-encuentren`) o llegar a más gente (`mas-gente`).

**B. Elige la forma.** Lanza el guion y explica el resultado en una línea:

`node scripts/elegir.mjs --horas 4 --dinero 0 --conocidos 60 --objetivo clientes --gusta-sin-pagar no --politica no`

Con `--hechas 1` si ya la tiene en marcha. Va por orden (1, 2, 3, 4) y solo se salta una forma si algo la descarta. Lo que descarta: no conocer a nadie (la 1); no llegar a 25 € o no tener nada que ya guste sin pagar (la 4). Si la persona tiene un motivo que el guion no ve, dilo y decidid juntos. El objetivo no cambia el orden: dice hacia dónde va. El tiempo tampoco (la guía no pone horas mínimas): sin ningún rato no arranca ninguna, y con pocas horas se hace una sola forma, en tandas más pequeñas.

**C. Monta esa forma con su paquete**, solo el de la elegida (hazlo tú):

| Forma | Paquete |
|---|---|
| 1. Boca a boca | https://github.com/6grados-es/sops-paquetes/raw/main/zip/boca-a-boca.zip |
| 2. Contacto frío | https://github.com/6grados-es/sops-paquetes/raw/main/zip/contacto-frio.zip |
| 3. Contenido | https://github.com/6grados-es/sops-paquetes/raw/main/zip/ideas-para-redes.zip |
| 4. Anuncios | https://github.com/6grados-es/sops-paquetes/raw/main/zip/primer-anuncio.zip |

Bájalo a una carpeta temporal (Mac: `curl -fL -o`; Windows: `curl.exe -fL -o`) y descomprímelo. Si trae `instalar.mjs`, ejecútalo con node; si no, copia la carpeta que tiene el `SKILL.md` a la carpeta `.claude/skills` de la persona. Lee ese `SKILL.md` y síguelo en este chat, sin volver a preguntar lo que ya te ha contestado. Acaba con el texto entero, hablado, como lo diría la persona.

**D.** No inventes nombres, precios ni datos. No envíes nada: la persona lo revisa y lo manda.

Acaba con el informe del final del encargo: empiezo por, por qué, lo que digo, a cuántas personas y qué días, si no contestan.
