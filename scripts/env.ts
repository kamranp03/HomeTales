/** Reads a required setting, or stops with a message that says how to fix it. */
export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    console.error(`${name} is not set. Copy .env.example to .env and fill it in.`)
    process.exit(1)
  }
  return value
}
