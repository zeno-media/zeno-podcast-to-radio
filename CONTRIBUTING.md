# Contributing

Bug fixes and clearer docs are welcome. For a bigger change, open an issue first.

Before opening a pull request, run:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

- Never commit `.env.local` or real keys. If a key leaks, revoke it straight away.
- `lib/zeno-client.ts` and `lib/feed.ts` are copied from [zeno-retro-podcasts](https://github.com/zeno-media/zeno-retro-podcasts/tree/main/supabase/functions/_shared). Change them there first, then copy them here, keeping the comment at the top.
