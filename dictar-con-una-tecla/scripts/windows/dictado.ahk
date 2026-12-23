#Requires AutoHotkey v2.0
#SingleInstance Force

; Una tecla para dictar (Windows). Por defecto, Ctrl derecho:
;   - pulsas, hablas y vuelves a pulsar: cuenta el toque (pulsar y soltar enseguida)
;   - la tecla usada en un atajo (con otra tecla a la vez) no cuenta
;   - con la app de Claude o la de ChatGPT delante, y su boton del micro a la vista: el micro de esa app
;   - en cualquier otro sitio: Handy (que escucha F23, una tecla que casi ningún teclado tiene)
;   - con Claude o ChatGPT delante NUNCA se abre Handy: si no aparece su boton, avisa y no hace nada
;   Si ya hay un micro grabando, la tecla para ESE, este delante la ventana que este.
;
; Ajustes (los cambia instalar.ps1 en config.ini, al lado de este archivo):
;   tecla = RCtrl | copilot        modo = app | handy

global uia := ComObject("{ff48dba4-60ef-4201-aa87-54103eef594e}", "{30cbe57d-d9d0-452a-ab13-7ac5ac4825ee}")
global INI := A_ScriptDir "\config.ini"
global TECLA := IniRead(INI, "dictado", "tecla", "RCtrl")
global MODO := IniRead(INI, "dictado", "modo", "app")
global APPS := ["claude.exe", "ChatGPT.exe"]
global pulsada := false
global inicio := 0
global parar := ["Detener dictado", "Stop dictation"]
global ambos := ["Dictar", "Dictate", "Detener dictado", "Stop dictation"]

if (A_Args.Length && A_Args[1] = "probar") {   ; mira sin pulsar y sale
    for exe in APPS
        for id in WinGetList("ahk_exe " exe) {
            titulo := WinGetTitle("ahk_id " id)
            if (titulo != "")
                Apuntar("prueba app=" exe " boton=" PulsarBoton(id, ambos, false))
        }
    ExitApp
}

fisica := (TECLA = "copilot") ? "F23" : "RCtrl"
abajo := (TECLA = "copilot") ? "*<+<#F23" : "*RCtrl"
Hotkey abajo, TeclaAbajo
Hotkey "*" fisica " up", TeclaArriba

DelanteDeChat() {
    for exe in APPS
        if (v := WinActive("ahk_exe " exe))
            return v
    return 0
}

TeclaAbajo(*) {
    global pulsada, inicio
    if pulsada                      ; repeticion automatica de la tecla
        return
    pulsada := true
    inicio := A_TickCount
}

TeclaArriba(*) {
    global pulsada
    previa := A_PriorKey            ; antes que nada: si es otra tecla, era un atajo
    if !pulsada
        return
    pulsada := false
    propia := (TECLA = "copilot") ? "F23" : "RControl"
    if (previa != propia || A_TickCount - inicio >= 600)
        return
    Critical
    delante := ""
    try delante := WinGetProcessName("A")
    Apuntar("toque " Toque() " delante=" delante)
}

; Un toque de la tecla. Devuelve lo que ha hecho (para el registro).
Toque() {
    if WinExist("Recording ahk_exe handy.exe") {    ; si Handy esta grabando, el toque es suyo
        TocarHandy()
        return "parar-handy"
    }
    if (MODO = "app") {
        for exe in APPS             ; si graba el micro de Claude o de ChatGPT, se para ese
            for id in WinGetList("ahk_exe " exe)
                if (WinGetTitle("ahk_id " id) != "" && PulsarBoton(id, ambos, true, true) = "cerrado")
                    return "parar-micro"
        if (ventana := DelanteDeChat()) {
            hecho := ""
            Loop 6 {                ; la primera consulta solo despierta la accesibilidad: se reintenta
                hecho := PulsarBoton(ventana, ambos)
                if (hecho != "")
                    break
                Sleep 250
            }
            if (hecho = "") {       ; con Claude o ChatGPT delante nunca se abre Handy
                Avisar("No encuentro el micro de esta app. Abre un chat.")
                return "sin-boton"
            }
            return "micro " hecho
        }
    }
    TocarHandy()
    return "handy"
}

; Handy empieza con un toque y para con otro
TocarHandy() {
    if (TECLA = "copilot") {        ; la tecla Copilot lleva Mayus y Windows: se espera a que suelten
        KeyWait "LShift", "T0.5"
        KeyWait "LWin", "T0.5"
    }
    Send "{F23 down}"
    Sleep 50
    Send "{F23 up}"
}

Avisar(texto) {
    ToolTip texto
    SetTimer(() => ToolTip(), -2500)
}

; Busca el boton del micro por su nombre exacto y lo pulsa. Devuelve "cerrado" si estaba
; grabando, "abierto" si estaba parado y "" si no hay boton. soloActivo: solo si esta grabando.
PulsarBoton(hwnd, nombres, pulsar := true, soloActivo := false) {
    try SendMessage(0x3D, 0, 1, "Chrome_RenderWidgetHostHWND1", "ahk_id " hwnd, , , , 500)  ; despierta la accesibilidad
    elemento := 0, todo := 0, lista := 0, cuantos := 0, hecho := ""
    try {
        ComCall(6, uia, "ptr", hwnd, "ptr*", &elemento)
        ComCall(21, uia, "ptr*", &todo)                        ; condicion: todo
        ComCall(6, elemento, "int", 4, "ptr", todo, "ptr*", &lista)
        ComCall(3, lista, "int*", &cuantos)
        indice := cuantos
        encontrado := false
        while (indice > 0 && !encontrado) {                    ; de abajo arriba: el micro esta al final
            indice -= 1
            uno := 0, texto := 0, patron := 0
            ComCall(4, lista, "int", indice, "ptr*", &uno)
            ComCall(23, uno, "ptr*", &texto)
            nombre := texto ? StrGet(texto, "UTF-16") : ""
            if texto
                DllCall("oleaut32\SysFreeString", "ptr", texto)
            for buscado in nombres {
                if (nombre != buscado)
                    continue
                grabando := false
                ComCall(16, uno, "int", 10015, "ptr*", &patron)      ; interruptor (el micro lo es)
                if patron {
                    estado := 0
                    ComCall(4, patron, "int*", &estado)
                    grabando := estado = 1                           ; manda el estado, no el nombre
                } else {
                    ComCall(16, uno, "int", 10000, "ptr*", &patron)  ; boton normal
                    for nombreParar in parar
                        if (nombre = nombreParar)
                            grabando := true
                }
                if patron {
                    encontrado := true
                    if (!soloActivo || grabando) {
                        if pulsar
                            ComCall(3, patron)
                        hecho := grabando ? "cerrado" : "abierto"
                    }
                    ObjRelease(patron)
                }
                break
            }
            ObjRelease(uno)
        }
    } catch as fallo {
        Apuntar("error: " fallo.Message)
    }
    for cosa in [lista, todo, elemento]
        if cosa
            ObjRelease(cosa)
    return hecho
}

Apuntar(linea) {
    ruta := A_ScriptDir "\tecla.log"
    try {
        if (FileExist(ruta) && FileGetSize(ruta) > 500000)   ; que no crezca sin limite
            FileDelete(ruta)
        FileAppend(FormatTime(, "yyyy-MM-dd HH:mm:ss") " " linea "`n", ruta)
    }
}
