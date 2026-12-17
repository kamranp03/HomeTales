// Bundles each Lambda into dist/<name>/index.mjs, which the CDK stack uploads.
import { rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const entries = {
  'http-health': 'src/http/health.ts',
  'ws-hello': 'src/ws/hello.ts',
}

const root = fileURLToPath(new URL('.', import.meta.url))
await rm(new URL('dist', import.meta.url), { recursive: true, force: true })

for (const [name, entry] of Object.entries(entries)) {
  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    // The Node 22 Lambda runtime already has AWS SDK v3; everything else goes in the bundle.
    ssr: { noExternal: true },
    build: {
      ssr: entry,
      target: 'node22',
      outDir: `dist/${name}`,
      rolldownOptions: {
        external: [/^@aws-sdk\//],
        output: { entryFileNames: 'index.mjs' },
      },
    },
  })
  console.log(`bundled ${name}`)
}
