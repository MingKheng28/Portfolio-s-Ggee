# Cherry Portfolio

A personal portfolio built with Next.js App Router, React and TypeScript. The visual direction follows the editorial invitation layout at [Velvet Promise](https://velvetpromise.framer.website/), reworked for a creative portfolio in a deep cherry palette anchored by `#8F1730`.

## Start

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. For a production check, run `pnpm typecheck` and `pnpm build`.

## Personalize

- Edit `content/site.ts` for your name, role, introduction, projects, services, questions and email address. The included names and project entries are illustrative.
- Replace `public/images/hero-velvet.png` with your own visual if desired.
- Adjust the color tokens and section styles in `app/globals.css`.
- Set `NEXT_PUBLIC_SITE_URL` to your deployed URL for canonical metadata.

## Structure

```text
app/            App Router pages, layout and styles
components/     Reusable header, project card and footer
content/        Editable portfolio content
lib/            Reserved for future data or utility modules
public/images/  Local visual assets
docs/           Project notes
scripts/        Optional future build scripts
```

The structure follows the relevant frontend directories of the supplied `landing-page-book-release` sample. Book sales, database, payment and account code have been omitted because they do not belong in a personal portfolio. The legacy sample folder and source brief remain local and are ignored by Git.

