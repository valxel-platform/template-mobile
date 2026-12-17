This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep route files thin: they render a screen from `src/screens/`, which tests can render without the router. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Valxel rules for this app

- Changes to data go through the outbox (`outbox.enqueue(...)`), never a direct write call: they must survive no signal and be retried with the same idempotency key.
- Tokens only through `Session`; never store them or anything about a person outside the Keychain/Keystore and the outbox. No PHI in logs, push notifications or crash reports.
- Screens use the components and tokens from `@valxel/ui/native` (the valxel-ui repo, pinned by tag; change them there); give every control an accessible label and a 48-point touch target.
- An API change this app needs is added (expand) before the app uses it, and kept until no supported version needs it.
- `npm test` keeps coverage above 90%; `npm run test:contract` updates the pact when a call changes.

## The example

The template's greetings screen (`GreetingsScreen`, `saveGreeting`) isn't in a product's repo: it
starts with a signed-in `HomeScreen` (`.valxel/examples.yaml`). Read the API with `api.get<T>(path)`;
change records through the outbox.

## Don't edit

- `src/flags.ts`, `src/cohorts.ts`, `src/events.ts`, `src/errors.ts`: platform code; change it in the template.
- `.github/workflows/security.yml` and `.github/scripts/`: managed by the platform.
