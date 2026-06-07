# OpenLM — Frontend

Interfaz en React + Vite + TypeScript para el portal de notebooks OpenLM. Consulta el
[README raíz](../../README.md) para la visión completa y las capturas.

## Ejecutar

```bash
npm install
npm run dev      # Vite → http://localhost:5173
```

Requiere el backend corriendo en `http://localhost:4000` (se puede sobrescribir con `VITE_API_URL`).

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo de Vite (HMR). |
| `npm run build` | Verifica tipos + build de producción. |
| `npm run preview` | Previsualiza el build de producción. |
| `npm run lint` | ESLint. |

## Estructura

```text
src/
  main.tsx · App.tsx        entrada + rutas
  pages/
    Login.tsx               inicio de sesión demo (carga el nombre guardado del perfil)
    Dashboard.tsx           resumen + tarjetas de notebooks
    AllNotebooks.tsx        /notebooks
    Recent.tsx              /recent  (preguntas entre notebooks)
    Files.tsx               /files   (todos los documentos)
    Teams.tsx               /teams
    Account.tsx             /settings (editar nombre visible)
    Workspace.tsx           un notebook (Sources + Chat)
  components/
    PortalShell.tsx         barra lateral + layout
    SourcesPanel.tsx        subir, listar, renombrar, eliminar fuentes
    ChatPanel.tsx           chat fundamentado + chips de cita + salto a página
    ...
  api/client.ts             cliente tipado del backend
  data/                     localStorage (chat, meta) + agregaciones entre notebooks
  ui/ theme/ context/       primitivos, tokens, proveedores de tema/sesión
```

## Notas

- Las rutas requieren sesión; una visita sin autenticar redirige a `/login`.
- El historial de chat (con los pasajes citados de las **últimas 3 respuestas**) se cachea en
  `localStorage`, así que revisar una cita no cuesta llamadas extra a la IA.
- El nombre visible se persiste en el backend (`/api/profile`), no solo en local.
