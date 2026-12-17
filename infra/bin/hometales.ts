import { fileURLToPath } from 'node:url'
import { App } from 'aws-cdk-lib'
import { HomeTalesStack } from '../lib/hometales-stack.ts'

const webOrigins = (process.env.WEB_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

new HomeTalesStack(new App(), 'HomeTales', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.AWS_REGION || process.env.CDK_DEFAULT_REGION,
  },
  webOrigins,
  lambdaDir: fileURLToPath(new URL('../../services/dist', import.meta.url)),
})
