# HomeTales

A 3D family game night made from your family's own voice notes and photos.
The TV shows a cosy living room. Phones are the controllers.

Built for the WeMakeDevs × AWS Winter Hacks, December 2026. Work in progress: see [PLAN.md](PLAN.md).

## Run it on your computer

You need Node 22.18 or newer.

```sh
npm ci
npm run check
npm run dev
```

## Deploy the AWS parts

1. Sign in to AWS so that the CDK can find your credentials (for example with the AWS CLI).
2. Copy `.env.example` to `.env` and set `AWS_REGION`.
3. Once per account and region: `npx cdk bootstrap aws://<account id>/<region>`
4. `npm run deploy`
5. Copy the printed `TableName`, `BucketName`, `HttpUrl` and `WsUrl` into `.env`.

Check it: `curl <HttpUrl>/health`

## Deploy the web app on Amplify

1. In the Amplify console, create an app from this GitHub repository. It reads `amplify.yml`.
2. Set `VITE_HTTP_URL` and `VITE_WS_URL` under environment variables.
3. Under "Rewrites and redirects", add this rule so that links such as `/play` work:

   | Source | Target | Type |
   |---|---|---|
   | `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|jpeg\|js\|json\|map\|png\|svg\|webp\|woff\|woff2\|glb\|mp3\|wasm\|onnx)$)([^.]+$)/>` | `/index.html` | 200 (Rewrite) |

   In the JSON editor, write `|` without the backslash.
4. Add the Amplify URL to `WEB_ORIGINS` in `.env` and run `npm run deploy` again.

## Check AWS access

```sh
npm run smoke:bedrock
npm run smoke:transcribe -- private-media/clip.m4a mr-IN
```

`private-media/` is git-ignored. Never commit real family photos or voice notes.
