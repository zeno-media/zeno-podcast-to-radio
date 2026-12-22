# Zeno Retro Radio

Turn a podcast into a 24/7 radio station that plays its episodes on shuffle.

- **Sources:** one of your shows on [Zeno Retro Podcasts](https://github.com/zeno-media/zeno-retro-podcasts), or any podcast RSS feed.
- **How it plays:** each station is a Zeno radio station whose AutoDJ holds the episodes, shuffle on.
- **Backend:** shared with Zeno Retro Podcasts. Same Supabase project (logins, `radio_stations` and
  `radio_tracks` tables) and the same `zeno-worker` Edge Function, which uploads tracks to the AutoDJ,
  refreshes RSS stations every 30 minutes, and removes unpublished episodes. Migrations and the worker live
  in that repo's [`supabase`](https://github.com/zeno-media/zeno-retro-podcasts/tree/main/supabase) folder.

## Build with the Zeno MCP

This app was built with the [Zeno MCP](https://podcast-mcp.zenomedia.com/), which lets an AI assistant create and manage radio stations and podcasts. While running, the app calls the Zeno REST API with a server-side key.

To connect the MCP in Claude Code, then sign in with `/mcp`:

```bash
claude mcp add --transport http zeno https://podcast-mcp.zenomedia.com/mcp
```

For other assistants, add `https://podcast-mcp.zenomedia.com/mcp` as a remote MCP server. You can start in a free sandbox project, which has usage limits.

## Run it

You need Node.js 22, a [Supabase](https://supabase.com) project and a [Zeno API key](https://podcast-mcp.zenomedia.com/api-key).

**1. Set up the shared backend.** This app has no database of its own. Follow the [Zeno Retro Podcasts setup](https://github.com/zeno-media/zeno-retro-podcasts#setup) first: it creates the tables and deploys the worker that both apps use. You don't have to keep the podcast app running.

**2. Allow this app's sign-in links.** In Supabase, under Auth → URL configuration, add `http://localhost:3001/auth/callback`, plus your site's address when you deploy.

**3. Start the app.**

```bash
git clone https://github.com/zeno-media/zeno-retro-radio.git
cd zeno-retro-radio
cp .env.example .env.local   # same values as the podcast app's .env.local, site URL :3001
npm install
npm run dev                  # http://localhost:3001
```

`lib/zeno-client.ts` and `lib/feed.ts` are copies of `supabase/functions/_shared/` in the podcast repo.
Change them there first, redeploy the worker, then copy them here.

> **Before going live:** sign-up creates accounts without confirming the email address, which keeps the demo
> simple. Add email confirmation in `app/api/auth/signup/route.ts` for a real site.

## Demo data

```bash
npm run seed         # 7 fake stations built from the podcast app's seed shows
npm run seed:clean   # remove them
```

Run `npm run seed` in the podcast app first: each demo station uses one of its
seed podcasts and their published episodes. Demo stations are marked `is_demo`
and exist only in Supabase, never in Zeno. They have no stream, their
"now playing" is simulated, and a database trigger keeps their tracks out of
the zeno-worker's queue. Real stations are never touched.

## License

[MIT](LICENSE). Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
