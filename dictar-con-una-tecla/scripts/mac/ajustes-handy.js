// Deja los ajustes de Handy como hacen falta. Uso:
//   osascript -l JavaScript ajustes-handy.js <settings_store.json> [idioma]
// Cambia solo las claves de abajo; el resto del archivo queda igual. Antes, copia de seguridad.
ObjC.import('Foundation');
function leer(r) {
  const s = $.NSString.stringWithContentsOfFileEncodingError($(r), $.NSUTF8StringEncoding, null);
  if (s.isNil()) throw new Error('no puedo leer ' + r);
  return ObjC.unwrap(s);
}
function escribir(r, t) {
  if (!$(t).writeToFileAtomicallyEncodingError($(r), true, $.NSUTF8StringEncoding, null)) throw new Error('no puedo escribir ' + r);
}
function run(argv) {
  const ruta = argv[0];
  const idioma = argv[1] || 'es';
  const antes = leer(ruta);
  const j = JSON.parse(antes);
  if (!j.settings || !j.settings.bindings || !j.settings.bindings.transcribe) {
    throw new Error('este archivo no tiene la forma esperada: abre Handy unos segundos, ciérralo y repite');
  }
  const copia = ruta + '.antes-del-dictado';
  const fm = $.NSFileManager.defaultManager;
  if (!fm.fileExistsAtPath($(copia))) escribir(copia, antes);   // la copia es la de ANTES de la primera vez
  const s = j.settings;
  s.onboarding_completed = true;
  s.selected_model = 'handy-computer/parakeet-ultra-gguf/parakeet-ultra-Q8_0.gguf';
  s.spoken_languages = [idioma];
  s.reliable_paste = true;
  s.clipboard_handling = 'copy_to_clipboard';
  s.autostart_enabled = true;
  s.paste_method = 'ctrl_v';
  s.shortcut_activation = 'toggle';
  s.bindings.transcribe.current_binding = 'f18';
  escribir(ruta, JSON.stringify(j, null, 2));
  JSON.parse(leer(ruta));
  return 'Ajustes de Handy puestos (copia en ' + copia + ')';
}
