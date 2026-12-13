/* Configuración de la app. Solo hay que rellenar clientId con el
   "Id. de aplicación (cliente)" que da Azure al registrar la app.
   Mientras esté vacío, la app funciona en MODO PRUEBA (guarda solo en el móvil). */
window.APP_CONFIG = {
  clientId: "",
  /* consumers = cuentas personales de Microsoft (Outlook, Hotmail, Live) */
  authority: "https://login.microsoftonline.com/consumers",
  /* Carpeta de OneDrive por defecto (desde la raíz) */
  carpeta: "JASF",
  subcarpeta: "Registro de constantes"
};
