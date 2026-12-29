# Other Brain

Sitio estático en español para [Other Brain](https://otherbrain.tech/), desarrollado con Astro y Tailwind CSS.

## Desarrollo

Con Node.js 22 o 24 y npm instalados, ejecuta los siguientes comandos.

```sh
npm ci
npm run dev
```

Para comprobar los tipos, generar el sitio en `dist/` y revisar la versión de producción, usa estos comandos.

```sh
npm run build
npm run preview
```

## Contenido y configuración

- La portada se compone en `src/pages/index.astro`. Comparte secciones con `/features/`, `/faq/` y `/contact/`.
- Los datos de contacto y los metadatos se configuran en `src/config/config.ts`. La navegación y las redes están en `src/config/navigationBar.ts` y `src/config/socialLinks.ts`.
- El formulario abre WhatsApp con un borrador. La persona revisa y envía el mensaje en WhatsApp. El sitio no almacena consultas.
- El símbolo original está en `public/otherbrain.png`. La versión transparente blanca usada en la marca y el favicon está en `public/otherbrain-mark.png`. La ilustración de portada usa `public/neural.webp` y `public/neural-sm.webp`. La vista previa para redes sociales usa `public/other-brain.jpg`.
- El componente `NeuralEmblem.astro` coloca los anillos y el código binario sobre la ilustración. Las trayectorias de luz en `illumination.ts` usan las coordenadas de la imagen de 1536 × 1024. Si cambia la forma del cerebro hay que volver a alinear esas rutas.
- Los estilos compartidos están en `src/styles/global.css`. Cada componente contiene sus propios ajustes de diseño.
- Las páginas de ejemplo de la plantilla se conservan con prefijo `_` en `src/pages/`. Astro las excluye del sitio publicado. Revisa el contenido de ejemplo antes de habilitarlas.
