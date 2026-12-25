# Cómo aprenden las dos skills

Cada vuelta del juez y cada corrección del dueño tienen que dejar la skill que crea mejor. Mejorar no es añadir: una regla por fallo hincha `reglas.md` hasta que nadie la cumple. Se hace **una vez, cuando el manual se cierra** (ENTREGAR o PARAR), y en el momento con lo que dice el dueño.

1. `python3 scripts/aprender.py pendiente <carpeta>` da lo que bloqueó y no se ha aprendido.
2. **Júntalos por causa.** «Falta instalar ImageMagick en la 9» es el síntoma; «una orden usa un programa que la guía no pide» es la causa. Diez fallos suelen ser dos o tres causas.
3. Con cada causa, pregúntate qué tendría que haber pasado para que el manual saliera bien a la primera, y elige **una de cuatro salidas**:
   - **editada**: ya hay una regla, casilla, pieza o comprobación que habla de eso. Se reescribe más clara, sin alargarla. Es lo normal.
   - **quitada**: lo que estorba o se contradice es una regla tuya. Fuera.
   - **nueva**: nada la cubre. Entra solo si sale otra (`sale`) o si la cumple una máquina: una comprobación en `medir.js` u `ordenes.py`, o una pieza ya resuelta en `manual-crear/assets/piezas/`.
   - **descartada**: el juez se equivocó, pasó una sola vez o ya estaba escrito y bien. Se apunta el `porque` y no se toca nada. No vale para lo que dice el dueño.
4. Guárdalas con `python3 scripts/aprender.py aprender <ese.json>`, que comprueba los cambios, los guarda en tu copia y se niega si algo pasa de su tope (`aprender.py peso`):

```json
[{"manual": "instalar-el-datafono", "origen": "juez", "fallos": ["V1-F2", "V1-F5"], "causa": "Una orden usa un programa que la guía no pide antes",
  "salida": "editada", "donde": ["R02"], "sale": "", "porque": ""}]
```

- Lo del dueño (`"origen": "dueno"`, con su `P1`) cambia siempre algo que lo vea la próxima vez: en `donde` va una casilla, una comprobación o una pieza, porque el juez tenía que haberlo cazado.
- Vale para los manuales siguientes. Los aprobados y el que se está juzgando conservan su vara: reabrirlos con reglas nuevas devuelve a ARREGLAR manuales que ya pasaban.
- Cuando cambie el modelo de Claude, repasa las reglas de una en una: si sin ella el manual sale igual, sobra.
- Nunca entran nombres de clientes, claves ni el caso suelto.
