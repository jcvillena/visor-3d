# Visor 3D de pobles

Porta d'entrada a un visor de pobles en 3D que encara està **en desenvolupament**. De moment és privat: només s'obre amb una clau.

Adreça: https://jcvillena.github.io/visor-3d/

## Què hi ha aquí

Només la pantalla que demana la clau. El visor, les dades i les imatges no són en aquest repositori.

| Fitxer | Què fa |
| --- | --- |
| `index.html`, `404.html` | La pantalla de la clau (són iguals) |
| `porta.js` | Comprova la clau amb GitHub |
| `sw.js` | Quan la clau és bona, baixa el visor i el desa al navegador |
| `clau.js` | Torna a tancar la porta quan la clau es treu |
| `app.webmanifest`, `icona-*.png` | Nom i icona de l'aplicació instal·lada |

La clau no s'escriu mai en cap fitxer d'aquest repositori: es queda al navegador de qui entra i només s'envia a GitHub.
