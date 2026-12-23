-- Prueba de tecla.lua con un Mac simulado (no toca nada). Uso: lua probar-tecla.lua <ruta/tecla.lua>
local RUTA = arg and arg[1] or "../scripts/mac/tecla.lua"
local mal, total = 0, 0
local function ok(n, c) total = total + 1; if not c then mal = mal + 1 end; print((c and "OK  " or "MAL ") .. n) end
-- El registro de Handy, inventado y en memoria
local LOG, registro = "registro-simulado", ""
local function handy(x) registro = "tray apply: icon=resources/tray_" .. x .. ".png\n" end
io.open = function() return { seek = function() return #registro end, read = function() return registro end, close = function() end } end
local function nodo(t) t.attributeValue = function(s, k) return s[k] end; t.setAttributeValue = function() end; return t end
local teclas, avisos = {}, 0
local apps, front = {}, nil
local function app(id, conMicro)
  local boton = nodo{ AXRole = "AXCheckBox", AXDescription = "Dictar", AXValue = 0, pulsado = 0 }
  boton.performAction = function(s)
    s.pulsado = s.pulsado + 1
    if s.AXRole == "AXCheckBox" then s.AXRole, s.AXDescription = "AXButton", "Detener dictado"
    else s.AXRole, s.AXDescription = "AXCheckBox", "Dictar" end
  end
  local voz = nodo{ AXRole = "AXButton", AXDescription = "Iniciar chat de voz", performAction = function() error("pulso la voz") end }
  local ajustes = nodo{ AXRole = "AXButton", AXDescription = "Ajustes de dictado", performAction = function() error("pulso ajustes") end }
  local win = nodo{ AXRole = "AXWindow", AXChildren = { voz, ajustes, conMicro and boton or nil } }
  local a = { id = id, ax = nodo{ AXFocusedWindow = win, AXWindows = { win } }, boton = boton, bundleID = function() return id end }
  apps[id] = a
  return a
end
local claude, gpt, notas = app("com.anthropic.claudefordesktop", true), app("com.openai.codex", true), app("com.apple.Notes", false)
hs = {
  axuielement = { applicationElement = function(a) return a.ax end },
  alert = { show = function() avisos = avisos + 1 end },
  application = { get = function(id) if id == "com.pais.handy" then return true end return apps[id] end,
    frontmostApplication = function() return front end },
  timer = { usleep = function() end, secondsSinceEpoch = function() return 0 end },
  eventtap = { event = { newKeyEvent = function(_, _, b) return { post = function() teclas[#teclas + 1] = b and "abajo" or "arriba" end } end } },
}
local function cargar(modo)
  package.loaded.tecla_config = nil
  package.preload.tecla_config = function() return { tecla = "command", modo = modo } end
  local M = assert(loadfile(RUTA))()
  M.handyLog = LOG
  return M
end
handy("idle")
local M = cargar("app")
front = claude
ok("Claude delante: enciende su micro", M.toque() == "micro" and claude.boton.pulsado == 1)
ok("segundo toque: lo para", M.toque() == "parar-micro" and claude.boton.pulsado == 2)
ok("ni una tecla a Handy dentro de Claude", #teclas == 0)
front = gpt
ok("ChatGPT delante: su micro", M.toque() == "micro" and gpt.boton.pulsado == 1 and #teclas == 0)
front = notas
ok("empezado en ChatGPT, parado desde Notas, sin encender Handy", M.toque() == "parar-micro" and gpt.boton.pulsado == 2 and #teclas == 0)
ok("en Notas: dicta Handy", M.toque() == "handy" and #teclas == 2)
handy("recording"); front = claude; teclas = {}
local antes = claude.boton.pulsado
ok("Handy grabando: la tecla para Handy aunque Claude este delante", M.toque() == "parar-handy" and #teclas == 2 and claude.boton.pulsado == antes)
handy("idle"); teclas = {}
local sin = app("com.anthropic.claudefordesktop", false); M = cargar("app"); front = sin
ok("Claude sin boton: avisa y no abre Handy", M.toque() == "sin-boton" and #teclas == 0 and avisos == 1)
M = cargar("handy"); front = gpt
ok("modo todo con Handy: en ChatGPT tambien dicta Handy", M.toque() == "handy" and #teclas == 2)
print(string.format("%d de %d bien", total - mal, total))
