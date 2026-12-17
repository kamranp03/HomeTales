// Proves that a short Hindi, Marathi or English clip becomes text.
//   npm run smoke:transcribe -- private-media/clip.m4a mr-IN
// The clip and the transcript are deleted from S3 afterwards.
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import {
  DeleteTranscriptionJobCommand,
  GetTranscriptionJobCommand,
  StartTranscriptionJobCommand,
  TranscribeClient,
} from '@aws-sdk/client-transcribe'
import { Language } from '../packages/shared/src/index.ts'
import { requireEnv } from './env.ts'

const [file, languageArg] = process.argv.slice(2)
const language = Language.safeParse(languageArg)
if (!file || !language.success) {
  console.error('Usage: npm run smoke:transcribe -- <audio file> <hi-IN | mr-IN | en-IN>')
  process.exit(1)
}

const region = requireEnv('AWS_REGION')
const Bucket = requireEnv('BUCKET_NAME')
const s3 = new S3Client({ region })
const transcribe = new TranscribeClient({ region })

const jobName = `smoke-${randomUUID()}`
const audioKey = `smoke/${jobName}/audio${extname(file)}`
const transcriptKey = `smoke/${jobName}/transcript.json`

try {
  await s3.send(new PutObjectCommand({ Bucket, Key: audioKey, Body: await readFile(file) }))
  await transcribe.send(
    new StartTranscriptionJobCommand({
      TranscriptionJobName: jobName,
      LanguageCode: language.data,
      Media: { MediaFileUri: `s3://${Bucket}/${audioKey}` },
      OutputBucketName: Bucket,
      OutputKey: transcriptKey,
    }),
  )
  console.log('Job started, waiting…')

  const giveUpAt = Date.now() + 5 * 60_000
  for (;;) {
    await sleep(3000)
    const { TranscriptionJob: job } = await transcribe.send(
      new GetTranscriptionJobCommand({ TranscriptionJobName: jobName }),
    )
    if (job?.TranscriptionJobStatus === 'COMPLETED') break
    if (job?.TranscriptionJobStatus === 'FAILED') {
      throw new Error(`Transcribe failed: ${job.FailureReason}`)
    }
    if (Date.now() > giveUpAt) throw new Error('Transcribe took more than 5 minutes')
  }

  const output = await s3.send(new GetObjectCommand({ Bucket, Key: transcriptKey }))
  const { results } = JSON.parse(await output.Body!.transformToString())
  const text: string = results.transcripts[0]?.transcript ?? ''
  if (!text) throw new Error('Transcribe returned no words. Try a clearer clip.')
  console.log(text)
} finally {
  await Promise.allSettled([
    s3.send(
      new DeleteObjectsCommand({
        Bucket,
        Delete: { Objects: [{ Key: audioKey }, { Key: transcriptKey }] },
      }),
    ),
    transcribe.send(new DeleteTranscriptionJobCommand({ TranscriptionJobName: jobName })),
  ])
}
