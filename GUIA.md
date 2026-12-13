# Registro de constantes: puesta en marcha

Dirección de la app: **https://sanjuanchicocarlos-bit.github.io/registro-constantes/**

Los datos se guardan en tu OneDrive, en `JASF › Registro de constantes`:
- `datos.json`: los datos de la app. No lo edites a mano.
- `Registro de constantes.xlsx`: Excel que se rehace solo después de cada cambio, para abrirlo o imprimirlo. Si lo cambias, tus cambios se perderán en la siguiente actualización.
- `copias/`: una copia automática al día.
- `Informes/`: los informes que guardes desde la pestaña «Informe».

## Paso 1. Registrar la app en Microsoft (una sola vez, unos 10 minutos, desde el ordenador)

Sirve para que Microsoft deje entrar a la app en tu OneDrive. Nadie más tiene acceso: cada persona entra con su propia cuenta.

1. Entra en https://portal.azure.com con tu cuenta de Microsoft (la del OneDrive con JASF).
2. Si te dice que necesitas una suscripción o un directorio, pulsa en el enlace para registrarte en Azure (cuenta gratuita). Puede pedir un teléfono y una tarjeta para verificar tu identidad. No se cobra nada mientras no actives servicios de pago, y esta app no usa ninguno.
3. Arriba, en el buscador, escribe **Registros de aplicaciones** (App registrations) y ábrelo.
4. Pulsa **Nuevo registro** (New registration):
   - Nombre: `Registro de constantes`
   - Tipos de cuenta admitidos: **Solo cuentas personales de Microsoft** (Personal Microsoft accounts only)
   - URI de redirección: elige la plataforma **Aplicación de página única (SPA)** y escribe
     `https://sanjuanchicocarlos-bit.github.io/registro-constantes/redirect.html`
   - Pulsa **Registrar**.
5. En la página que se abre, copia el **Id. de aplicación (cliente)** (Application (client) ID). Es algo así: `1a2b3c4d-....`
6. Pégalo en el hilo de Claude. Yo lo pongo en la app. No es una contraseña: no pasa nada si se ve.

No hace falta añadir permisos: la app los pide al entrar la primera vez (“leer y escribir tus archivos”). Acepta.

## Paso 2. Instalar la app en cada móvil

**Android (Chrome):** abre la dirección de la app, pulsa los tres puntos ⋮ › **Añadir a pantalla de inicio** › **Instalar**.

**iPhone (Safari):** abre la dirección en Safari, pulsa el botón Compartir (cuadrado con flecha) › **Añadir a pantalla de inicio** › **Añadir**.

Después ábrela siempre desde el icono, no desde el navegador.

## Paso 3. Primera vez en cada móvil

1. Pulsa **Entrar con Microsoft** y entra con la cuenta. Marca «Mantener la sesión iniciada».
2. Elige la carpeta:
   - En tus móviles y en el de tu padre (si usa tu cuenta): **Carpeta de mi OneDrive: JASF**.
   - Si tu hermano entra con **su** cuenta: comparte con él la carpeta JASF con permiso de edición, copia el enlace y él lo pega en **Carpeta que otra persona ha compartido conmigo**.

## Paso 4. Pasar los datos de la app anterior (cuando lo decidas)

1. En la app anterior (la de Claude), pestaña «Informe», pulsa **Copia de seguridad**. Se descarga un `.json` con todo (tomas, ingresos, pauta e historial).
2. En la app nueva, pestaña «Informe» › **Importar copia de la app anterior (.json)** y elige ese archivo.
3. No se borra nada: solo se añade lo que falte. Puedes importar más de una vez sin duplicar.

## Uso diario

- Cada día, la primera vez que la abras, puede ir un momento a Microsoft y volver sola. Si aparece **Entrar** arriba, púlsalo.
- Sin cobertura se puede anotar igual: se guarda en el móvil y se sube cuando vuelve la conexión. El punto de arriba se pone verde cuando está todo en OneDrive.
- Micrófono: en Android suele funcionar el de cada casilla. En iPhone, si no responde, usa el micrófono del teclado.

## Límites que conviene conocer

- Microsoft caduca la sesión de las apps web cada 24 horas: por eso a veces hay que pulsar «Entrar».
- Si dos personas cambian **el mismo** registro casi a la vez, se queda el último cambio. Registros distintos nunca se pisan.
- «Cerrar sesión en este móvil» borra los datos del móvil, no los de OneDrive.
