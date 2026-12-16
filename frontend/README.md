# Alcovia frontend

Alcovia is a React 19 + Vite + TypeScript frontend for the zero-touch student onboarding and engagement application. Integrated pages use the backend API through the shared Axios/SWR layer for authentication, role guards, students, parents, CROs, payments/trials, onboarding, notifications, automation, adaptive questions and engagement.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the backend API (the example defaults to `http://localhost:4000/api/v1`). Start the backend and its MongoDB/Redis dependencies before using authenticated pages.

## Verification

```bash
npx tsc -p tsconfig.app.json --noEmit
npm run lint
npm run build
```

## Architecture

- `src/features`: feature-based pages, components, types, and data
- `src/components/ui`: shared shadcn components
- `src/store/demo-store.tsx`: persisted cross-feature demo state
- `src/app/router.tsx`: public and admin routes

## Current limitations

Razorpay remains behind the backend's simulated provider adapter until real provider credentials and signed webhooks are configured. Email, SMS and WhatsApp adapters are mock/demo providers unless deployment-specific providers are configured. The simulation-clock screen is an administrative development tool; it does not replace a production scheduler. Never place secrets in frontend variables; only `VITE_*` values are exposed to the browser.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
