// When a browser test fails, record how many network connections the machine holds and how much memory is free, so that
// a failure such as net::ERR_NO_BUFFER_SPACE (docs/release/flaky-tests.md, 30 Nov 2026) shows what the machine was doing.
// Counts only: no address, port or process is written. It changes no result and retries nothing.

import { execFileSync } from 'node:child_process'
import { freemem, totalmem } from 'node:os'
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'

const STATES: Record<string, string> = {
  ESTABLISHED: 'ESTABLISHED', ESTAB: 'ESTABLISHED',
  TIME_WAIT: 'TIME_WAIT', 'TIME-WAIT': 'TIME_WAIT',
  CLOSE_WAIT: 'CLOSE_WAIT', 'CLOSE-WAIT': 'CLOSE_WAIT',
  FIN_WAIT_1: 'FIN_WAIT', FIN_WAIT_2: 'FIN_WAIT', 'FIN-WAIT-1': 'FIN_WAIT', 'FIN-WAIT-2': 'FIN_WAIT',
  SYN_SENT: 'SYN_SENT', 'SYN-SENT': 'SYN_SENT',
  LISTENING: 'LISTENING', LISTEN: 'LISTENING',
}

export function connectionCounts(output: string): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const line of output.split('\n')) {
    const state = line.trim().split(/\s+/).map((word) => STATES[word]).find(Boolean)
    if (state) counts[state] = (counts[state] ?? 0) + 1
  }
  return counts
}

const mb = (bytes: number) => Math.round(bytes / (1024 * 1024))

export function diagnosticsLine(title: string, output: string, free: number, total: number): string {
  const counts = Object.entries(connectionCounts(output)).map(([state, n]) => `${state} ${n}`).join(', ') || 'none read'
  return `[failure diagnostics] ${title}: TCP connections: ${counts}; free memory ${mb(free)} MB of ${mb(total)} MB`
}

function connections(): string {
  try {
    const [command, args] = process.platform === 'win32' ? ['netstat', ['-ano', '-p', 'tcp']] : ['ss', ['-tan']]
    return execFileSync(command as string, args as string[], { encoding: 'utf8', timeout: 15_000, maxBuffer: 16 * 1024 * 1024 })
  } catch {
    return ''
  }
}

export default class FailureDiagnosticsReporter implements Reporter {
  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status !== 'failed' && result.status !== 'timedOut') return
    console.log(diagnosticsLine(test.title, connections(), freemem(), totalmem()))
  }
}
