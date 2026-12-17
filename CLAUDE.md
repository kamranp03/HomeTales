# HomeTales

A 3D family game night: the TV shows a living room, phones are the controllers.

**Read PLAN.md section 0 before any work.** One phase at a time. Tick boxes only for things you ran.

## Commands
- `npm run dev`: web app on http://localhost:5173, also on the local network for phones
- `npm run check`: type check and unit tests
- `npm run build`: bundle the Lambdas and the web app
- `npm run synth`: check the CDK stack without deploying
- `npm run deploy`: deploy to AWS (costs money; ask first)
- `npm run smoke:bedrock`, `npm run smoke:transcribe -- <file> <language>`: real AWS calls

## Folders
- `apps/web`: React app (`routes`, `tv`, `phone`, `game`, `lib/depth`)
- `packages/shared`: all types, messages, scoring and the sample family
- `services`: Lambdas (`http`, `ws`, `pipeline`, `lib`); list new ones in `services/build.ts`
- `infra`: CDK stack
- `scripts`: smoke tests and seeding

## Conventions
- Node runs the `.ts` files directly: import with the `.ts` extension, no enums or parameter properties.
- Public state uses Zod `strictObject`, so a leaked answer fails to parse. Keep it that way.
- Commits: small, clear messages, no Claude co-author.
- Never commit `.env`, real photos or voice notes. Use `private-media/` (git-ignored).
