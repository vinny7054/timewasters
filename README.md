# Timewasters

Card and board games for two, as an installable web app (PWA). Play against bots or online between two phones.

Games live in `src/games/<id>/` (logic.ts + View.tsx) and are registered in `src/games/index.ts`.

- `npm run dev` — local dev server
- `npx vitest run` — bot-vs-bot playthrough tests
- Pushing to `main` deploys to GitHub Pages.

Online play uses the `timewasters` Supabase project: a `rooms` table reachable only through the `create_room`, `join_room`, `get_room` and `submit_state` functions, plus Realtime broadcast to tell the other phone a move was made.
