# Zeno Podcast to Radio

[![CI](https://github.com/zeno-media/zeno-podcast-to-radio/actions/workflows/ci.yml/badge.svg)](https://github.com/zeno-media/zeno-podcast-to-radio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Built with Zeno MCP](https://img.shields.io/badge/built%20with-Zeno%20MCP-1d4ed8.svg)](https://podcast-mcp.zenomedia.com/developers/?utm_source=github&utm_medium=readme&utm_campaign=zeno-podcast-to-radio)

**Turn any podcast into a 24/7 radio station.** Paste an RSS feed, and its episodes play on shuffle around the clock.

**[Try it live](https://zeno-retro-radio.netlify.app)** · [Run it yourself](#run-it) · [Build your own on Zeno](https://podcast-mcp.zenomedia.com/developers/quickstart/?utm_source=github&utm_medium=readme&utm_campaign=zeno-podcast-to-radio)

[![Zeno Podcast to Radio home page](docs/images/home.png)](https://zeno-retro-radio.netlify.app)

Zeno handles the streaming, the AutoDJ and the listener stats. This app adds the experience on top: accounts, station pages and feeds that keep themselves up to date.

- **Start from any podcast:** paste an RSS feed you have the rights to.
- **How it plays:** each station is a Zeno radio station whose AutoDJ holds the episodes, shuffle on.
- **Stays up to date:** feeds are checked every 30 minutes, and new episodes join while the playlist has room.
- **Standalone:** its own Supabase project holds logins, stations and tracks. No other app is needed.

![A station page built from demo data](docs/images/station.png)

## Do it with the Zeno MCP

This app was built with the [Zeno MCP](https://podcast-mcp.zenomedia.com/developers/?utm_source=github&utm_medium=readme&utm_campaign=zeno-podcast-to-radio), which lets an AI assistant run real radio stations for you. You can do the main steps of this app just by asking, with no code:

| Ask your assistant | Zeno MCP tools it can use |
| --- | --- |
| "Create a talk station called Late Night Static." | `createStation` |
| "Give me a link to upload my episodes, then play them on shuffle." | `createUploadLink`, `setStationAutoDjShuffle` |
| "What's playing right now?" | `getStationAutoDjCurrentTrack` |
| "Give me the stream URL and a player for my website." | `getStreamEndpoint`, `getEmbedCode` |
| "Where were my listeners this week?" | `getStationCountryStats` |

### Connect it

**Claude Code:** this repo includes the MCP config ([`.mcp.json`](.mcp.json)). Open the folder in Claude Code, approve the `zeno` server, then run `/mcp` to sign in. To add it to another project:

```bash
claude mcp add --transport http --callback-port 39152 zeno https://podcast-mcp.zenomedia.com/mcp
```

Keep the `--callback-port` value: sign-in only accepts that port.

**Other assistants:** add `https://podcast-mcp.zenomedia.com/mcp` as a remote MCP server and sign in when asked.

You can start in a free sandbox project, which has usage limits. Deleting, publishing and buying need an extra confirmation step, so check what your assistant is about to do before you agree.

### Then build on it

Open this repo in your assistant and try:

> Using the Zeno MCP, look at my stations, then add a page to this app that shows listeners by country.

The app itself calls the Zeno REST API with a server-side key. See [`lib/stations.ts`](lib/stations.ts) for how a station is created, and [`lib/zeno-client.ts`](lib/zeno-client.ts) for the API client.

## Run it

You need Node.js 22, a new [Supabase](https://supabase.com) project, the [Supabase CLI](https://supabase.com/docs/guides/cli) and a [Zeno API key](https://podcast-mcp.zenomedia.com/api-key?utm_source=github&utm_medium=readme&utm_campaign=zeno-podcast-to-radio).

**1. Get the code.**

```bash
git clone https://github.com/zeno-media/zeno-podcast-to-radio.git
cd zeno-podcast-to-radio
npm install
```

**2. Create the database.** Use a Supabase project just for this app.

```bash
supabase login
supabase link --project-ref <your-project-ref>
supabase db push
```

**3. Add your settings.** Copy the example file, then fill in your Supabase URL and keys, a full-access Zeno key, and a random `WORKER_SECRET` (`openssl rand -hex 32`).

```bash
cp .env.example .env.local
```

**4. Deploy the worker** and share its settings with it.

```bash
supabase functions deploy radio-worker --no-verify-jwt
npm run sync:secrets
```

**5. Start the app** at <http://localhost:3001>.

```bash
npm run dev
```

**To deploy it,** set the same variables on your host, with `NEXT_PUBLIC_SITE_URL` set to your site's address. A `netlify.toml` is included.

> **Before going live:** sign-up creates accounts without confirming the email address, which keeps the demo
> simple. Add email confirmation in `app/api/auth/signup/route.ts` for a real site.

## How it fits together

```
Browser ──► Next.js route handlers ──► Zeno REST API   (creates the station; ZENO_API_KEY, server only)
                     └──────────────► Supabase Postgres (service role, after an ownership check)

Next.js / pg_cron ──► Edge Function `radio-worker`
                        uploads each episode to the station's AutoDJ, follows it until it is on the air,
                        and checks the RSS feeds for new episodes
```

| Path | What |
| --- | --- |
| `supabase/migrations/` | Tables, access rules and the every-minute job |
| `supabase/functions/radio-worker/` | The upload and feed worker |
| `supabase/functions/_shared/` | Zeno client and feed reader, shared by Next.js and the worker |
| `app/`, `components/`, `lib/` | The Next.js app |

## Demo data

Set `SEED_PASSWORD` in `.env.local` (12+ characters), then:

```bash
npm run seed         # 7 fake stations, owned by seed-dj@example.com
npm run seed:clean   # remove them
```

Demo stations exist only in Supabase, never in Zeno. They have no stream, and their "now playing" is simulated.
Real stations are never touched.

## See also

[Zeno Retro Podcasts](https://github.com/zeno-media/zeno-retro-podcasts) hosts podcasts on Zeno. It is a separate app with its own Supabase project. To put one of its shows on the radio, paste the show's RSS feed here.

## License

[MIT](LICENSE). Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems [privately](SECURITY.md).
