import type { Page } from '@playwright/test'

// A microphone and recorder made up for the browser tests.
export async function installMockRecorder(page: Page) {
  await page.addInitScript(() => {
    const track = { stop() {} }
    const stream = { getTracks: () => [track] }

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: async () => stream },
    })

    class MockMediaRecorder {
      state = 'inactive'
      stream = stream
      ondataavailable: ((event: { data: Blob }) => void) | null = null
      onstop: (() => void) | null = null

      start() {
        this.state = 'recording'
      }

      pause() {
        this.state = 'paused'
      }

      resume() {
        this.state = 'recording'
      }

      stop() {
        this.state = 'inactive'
        this.ondataavailable?.({ data: new Blob(['harbor voice sample'], { type: 'audio/webm' }) })
        this.onstop?.()
      }
    }

    Object.defineProperty(window, 'MediaRecorder', { configurable: true, value: MockMediaRecorder })
  })
}
