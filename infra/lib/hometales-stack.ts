import { join } from 'node:path'
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib'
import {
  CorsHttpMethod,
  HttpApi,
  HttpMethod,
  WebSocketApi,
  WebSocketStage,
} from 'aws-cdk-lib/aws-apigatewayv2'
import {
  HttpLambdaIntegration,
  WebSocketLambdaIntegration,
} from 'aws-cdk-lib/aws-apigatewayv2-integrations'
import { AttributeType, BillingMode, Table } from 'aws-cdk-lib/aws-dynamodb'
import { Architecture, Code, Function, Runtime } from 'aws-cdk-lib/aws-lambda'
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs'
import { BlockPublicAccess, Bucket, BucketEncryption, HttpMethods } from 'aws-cdk-lib/aws-s3'
import type { Construct } from 'constructs'

export interface HomeTalesStackProps extends StackProps {
  /** Sites allowed to call the HTTP API and upload to the bucket. */
  webOrigins: string[]
  /** Folder with one bundled Lambda per subfolder (`services/dist`). */
  lambdaDir: string
}

export class HomeTalesStack extends Stack {
  constructor(scope: Construct, id: string, props: HomeTalesStackProps) {
    super(scope, id, props)
    const { webOrigins, lambdaDir } = props

    // Deleting the stack deletes all family data with it, on purpose.
    const table = new Table(this, 'Table', {
      partitionKey: { name: 'PK', type: AttributeType.STRING },
      sortKey: { name: 'SK', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      removalPolicy: RemovalPolicy.DESTROY,
    })

    const bucket = new Bucket(this, 'Media', {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      cors: [
        {
          allowedOrigins: webOrigins,
          // POST is for presigned uploads: only a POST policy can limit the file size.
          allowedMethods: [HttpMethods.GET, HttpMethods.POST],
          allowedHeaders: ['*'],
          maxAge: 3600,
        },
      ],
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    })

    const lambda = (name: string) =>
      new Function(this, name, {
        runtime: Runtime.NODEJS_22_X,
        architecture: Architecture.ARM_64,
        handler: 'index.handler',
        code: Code.fromAsset(join(lambdaDir, name)),
        memorySize: 256,
        timeout: Duration.seconds(10),
        environment: { TABLE_NAME: table.tableName, BUCKET_NAME: bucket.bucketName },
        logGroup: new LogGroup(this, `${name}-logs`, {
          retention: RetentionDays.ONE_WEEK,
          removalPolicy: RemovalPolicy.DESTROY,
        }),
      })

    const httpApi = new HttpApi(this, 'HttpApi', {
      corsPreflight: {
        allowOrigins: webOrigins,
        allowMethods: [CorsHttpMethod.GET, CorsHttpMethod.POST, CorsHttpMethod.DELETE],
        allowHeaders: ['authorization', 'content-type'],
        maxAge: Duration.hours(1),
      },
    })
    httpApi.addRoutes({
      path: '/health',
      methods: [HttpMethod.GET],
      integration: new HttpLambdaIntegration('Health', lambda('http-health')),
    })

    const wsHello = lambda('ws-hello')
    const wsRoute = (name: string) => ({
      integration: new WebSocketLambdaIntegration(name, wsHello),
    })
    const wsApi = new WebSocketApi(this, 'WsApi', {
      connectRouteOptions: wsRoute('Connect'),
      disconnectRouteOptions: wsRoute('Disconnect'),
      defaultRouteOptions: wsRoute('Message'),
    })
    const wsStage = new WebSocketStage(this, 'WsStage', {
      webSocketApi: wsApi,
      stageName: 'live',
      autoDeploy: true,
    })

    new CfnOutput(this, 'HttpUrl', { value: httpApi.apiEndpoint })
    new CfnOutput(this, 'WsUrl', { value: wsStage.url })
    new CfnOutput(this, 'TableName', { value: table.tableName })
    new CfnOutput(this, 'BucketName', { value: bucket.bucketName })
  }
}
