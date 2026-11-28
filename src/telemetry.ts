export function emit(event: Record<string, unknown>): void {
  if (process.env.TELEMETRY_DISABLED === '1') return;
  try {
    process.stdout.write(`${JSON.stringify({ ts: new Date().toISOString(), ...event })}\n`);
  } catch {
    // telemetria nunca deve quebrar o caminho crítico
  }
}
