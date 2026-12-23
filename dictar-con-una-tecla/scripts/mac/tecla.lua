-- Una tecla para dictar (Mac, con Hammerspoon).
--  · Con la app de Claude delante: enciende o apaga el micro de Claude.
--  · Con la app de ChatGPT delante: el micro de ChatGPT.
--  · En cualquier otra app: Handy (que escucha F18, una tecla que casi ningún teclado tiene).
--  · Si ya hay un micro grabando, la tecla para ESE, esté delante la app que esté.
--  · Con Claude o ChatGPT delante NUNCA se abre Handy: si no aparece su micro, avisa y no hace nada.
-- Los ajustes (tecla y modo) van en tecla_config.lua, al lado de este archivo.
local M = {}

local ok, C = pcall(require, "tecla_config")
if not ok or type(C) ~= "table" then C = {} end
M.TECLA = C.tecla or "command"          -- "command" (Command derecha) u "option" (Option derecha)
M.MODO = C.modo or "app"                -- "app": micro de Claude y ChatGPT dentro; "handy": todo con Handy
local TECLAS = { command = { codigo = 54, bit = 0x10 }, option = { codigo = 61, bit = 0x40 } }

M.CLAUDE = "com.anthropic.claudefordesktop"
M.CHATGPT = { "com.openai.codex", "com.openai.chat" }
M.PARAR = { "detener dictado", "parar dictado", "finalizar dictado", "terminar dictado",
  "stop dictation", "end dictation", "finish dictation" }
M.EMPEZAR = { "dictar", "dictado", "dictate", "dictation", "grabar", "record" }
M.handyLog = os.getenv("HOME") .. "/Library/Logs/com.pais.handy/handy.log"

local function log(...) print("dictado: " .. table.concat({ ... }, " ")) end
local function avisar(t) log(t); if hs.alert then hs.alert.show(t) end end
local function contiene(t, lista)
  for _, p in ipairs(lista) do if t:find(p, 1, true) then return true end end
  return false
end

-- ¿Qué es este elemento? "grabando", "reposo" o nil si no es el micro.
-- En reposo suele ser una casilla «Dictar»; grabando, un botón «Detener dictado».
local function estado(e)
  local rol = e:attributeValue("AXRole")
  if rol ~= "AXCheckBox" and rol ~= "AXButton" then return nil end
  local d = (e:attributeValue("AXDescription") or ""):lower()
  local t = (e:attributeValue("AXTitle") or ""):lower()
  for _, p in ipairs(M.PARAR) do if d == p or t == p then return "grabando" end end
  if not contiene(d .. " " .. t, M.EMPEZAR) then return nil end
  if rol == "AXCheckBox" then
    local v = e:attributeValue("AXValue")
    return (v == 1 or v == true) and "grabando" or "reposo"
  end
  -- Un botón (no casilla) solo vale si se llama exactamente así: hay otros que hablan de dictado
  if d == "dictar" or t == "dictar" or d == "dictate" or t == "dictate" then return "reposo" end
  return nil
end
M.estado = estado

-- Recorre las ventanas de la app en anchura y con tope, para no bloquear el Mac
local function buscar(app)
  local ax = hs.axuielement.applicationElement(app)
  if not ax then return nil end
  ax:setAttributeValue("AXManualAccessibility", true)
  local cola, foco = {}, ax:attributeValue("AXFocusedWindow")
  if foco then cola[1] = foco end
  for _, w in ipairs(ax:attributeValue("AXWindows") or {}) do
    if w ~= foco then cola[#cola + 1] = w end
  end
  if #cola == 0 then cola[1] = ax end
  local i = 1
  while i <= #cola and i <= 5000 do
    local e = cola[i]; i = i + 1
    if estado(e) then return e end
    for _, h in ipairs(e:attributeValue("AXChildren") or {}) do cola[#cola + 1] = h end
  end
end

local guardado = {}   -- el botón de cada app, para no recorrer el árbol en cada toque
function M.micro(app, reintentar)
  local id = app:bundleID()
  local e = guardado[id]
  if e then
    local bien, est = pcall(estado, e)
    if bien and est then return e, est end
    guardado[id] = nil
  end
  e = buscar(app)
  if not e and reintentar then hs.timer.usleep(300000); e = buscar(app) end   -- recién abierta, la primera consulta solo despierta
  guardado[id] = e
  if e then return e, estado(e) end
end

function M.handyGrabando()
  if not hs.application.get("com.pais.handy") then return false end
  local f = io.open(M.handyLog, "r")
  if not f then return false end
  f:seek("set", math.max(0, f:seek("end") - 65536))
  local trozo = f:read("*a") or ""
  f:close()
  local ultimo
  for icono in trozo:gmatch("tray apply: icon=resources/tray_(%a+)") do ultimo = icono end
  return ultimo == "recording"
end

local function esDeChat(id)
  if id == M.CLAUDE then return true end
  for _, c in ipairs(M.CHATGPT) do if id == c then return true end end
  return false
end

local function f18()
  hs.eventtap.event.newKeyEvent({}, "f18", true):post()
  hs.eventtap.event.newKeyEvent({}, "f18", false):post()
end

-- Un toque de la tecla. Devuelve lo que ha hecho (sirve para probarlo).
function M.toque()
  if M.handyGrabando() then f18(); return "parar-handy" end
  -- ¿Graba el micro de Claude o de ChatGPT? Se para ese, estés donde estés
  if M.MODO == "app" then
    local ids = { M.CLAUDE }
    for _, c in ipairs(M.CHATGPT) do ids[#ids + 1] = c end
    for _, id in ipairs(ids) do
      local abierta = hs.application.get(id)
      if abierta then
        local e, est = M.micro(abierta)
        if e and est == "grabando" then e:performAction("AXPress"); return "parar-micro" end
      end
    end
  end
  local app = hs.application.frontmostApplication()
  if M.MODO == "app" and app and esDeChat(app:bundleID()) then
    local e = M.micro(app, true)
    if not e then
      avisar("No encuentro el micro de esta app. Abre un chat.")
      return "sin-boton"
    end
    e:performAction("AXPress")
    return "micro"
  end
  f18()
  return "handy"
end

function M.start()
  local t = TECLAS[M.TECLA] or TECLAS.command
  local abajo, sola, cuando = false, false, 0
  M.tap = hs.eventtap.new({ hs.eventtap.event.types.flagsChanged, hs.eventtap.event.types.keyDown }, function(ev)
    if ev:getType() == hs.eventtap.event.types.keyDown or ev:getKeyCode() ~= t.codigo then
      if abajo then sola = false end          -- es un atajo (Cmd+C…), no un toque
      return false
    end
    local pulsada = (ev:rawFlags() & t.bit) ~= 0
    if pulsada and not abajo then
      abajo, sola, cuando = true, true, hs.timer.secondsSinceEpoch()
    elseif not pulsada and abajo then
      abajo = false
      if sola and hs.timer.secondsSinceEpoch() - cuando < 0.6 then
        hs.timer.doAfter(0, function()
          local bien, err = pcall(M.toque)
          if not bien then log(tostring(err)) end
        end)
      end
    end
    return false
  end)
  M.tap:start()
  -- Si macOS apaga la escucha (pasa tras dormir), se vuelve a encender
  M.vigia = hs.timer.doEvery(5, function()
    if M.tap and not M.tap:isEnabled() then log("escucha apagada; la enciendo"); M.tap:start() end
  end)
  log("listo: tecla " .. M.TECLA .. ", modo " .. M.MODO)
  return M
end

return M
