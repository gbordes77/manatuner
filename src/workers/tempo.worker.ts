import { simulateTempo } from '../services/tempoSimulation'
self.onmessage = ({ data }: MessageEvent<Parameters<typeof simulateTempo>>) => {
  self.postMessage(simulateTempo(...data))
}
