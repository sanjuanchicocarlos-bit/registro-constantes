# Registro de constantes

App web instalable (PWA) para anotar constantes vitales desde el móvil. Guarda los datos en el OneDrive de quien la usa, mediante Microsoft Graph. Este repositorio solo contiene el programa: **no contiene datos**.

- `index.html`, `app.js`: interfaz y lógica.
- `store.js`: copia local, sincronización con OneDrive (mezcla por registro y escritura con If-Match), Excel y copia diaria.
- `config.js`: Id. de aplicación de Microsoft (no es secreto).
- `redirect.html`: página de retorno del inicio de sesión (MSAL v5 redirect bridge).
- `vendor/`: MSAL.js (MIT) y SheetJS Community Edition (Apache 2.0).

Guía de uso: [GUIA.md](GUIA.md).
