import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { App } from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { afterAll, beforeAll, describe, it } from 'vitest'
import { HomeTalesStack } from './hometales-stack.ts'

const origin = 'https://tv.example.com'
let lambdaDir: string
let template: Template

beforeAll(() => {
  lambdaDir = mkdtempSync(join(tmpdir(), 'hometales-'))
  for (const name of ['http-health', 'ws-hello']) {
    mkdirSync(join(lambdaDir, name))
    writeFileSync(join(lambdaDir, name, 'index.mjs'), 'export const handler = async () => {}')
  }
  template = Template.fromStack(
    new HomeTalesStack(new App(), 'Test', { webOrigins: [origin], lambdaDir }),
  )
}, 60_000)

afterAll(() => rmSync(lambdaDir, { recursive: true, force: true }))

describe('HomeTalesStack', () => {
  it('has one table with PK, SK and TTL', () => {
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      KeySchema: [
        { AttributeName: 'PK', KeyType: 'HASH' },
        { AttributeName: 'SK', KeyType: 'RANGE' },
      ],
      TimeToLiveSpecification: { AttributeName: 'ttl', Enabled: true },
    })
  })

  it('keeps the bucket private and limits CORS to the web app', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      CorsConfiguration: { CorsRules: [Match.objectLike({ AllowedOrigins: [origin] })] },
    })
  })

  it('has an HTTP API and a WebSocket API with all three routes', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'GET /health' })
    for (const RouteKey of ['$connect', '$disconnect', '$default']) {
      template.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey })
    }
  })
})
