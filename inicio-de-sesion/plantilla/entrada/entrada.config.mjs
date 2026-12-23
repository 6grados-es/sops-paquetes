// El ÚNICO archivo que se toca para elegir cómo se entra. Aquí no va ninguna clave.
export default {
  // El nombre que sale en la pantalla de entrada.
  nombre: "Mi app",
  // La dirección con la que se abre la app (con https:// y sin barra al final).
  url: "https://mi-app.example",
  // Pon true en las que quieras. Las que estén en false no salen y el servidor las rechaza.
  formas: {
    equipo: false,   // 1. una contraseña para todo el equipo
    usuario: false,  // 2. correo y contraseña de cada persona
    google: false,   // 3. entrar con Google
    huella: false,   // 4. huella o cara (passkey)
  },
  // Tu correo (formas 2, 3 y 4): invitas y quitas a los demás.
  dueno: "",
  // Quién más puede entrar (formas 2, 3 y 4). Quien no esté aquí no entra.
  personas: [],
  // Cuántos días dura la sesión antes de volver a pedir la entrada.
  dias: 7,
  // Rutas que se ven sin entrar, escritas enteras. Ejemplo: "/favicon.ico", "/robots.txt".
  publico: ["/favicon.ico"],
};
