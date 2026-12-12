import { physicalManaProbability } from '../services/castability/physicalManaEngine'
import type { PhysicalWorkerRequest } from '../services/castability/physicalWorkerClient'
import { compareTempoImpact } from '../services/manaCalculator'

self.onmessage = ({ data }: MessageEvent<PhysicalWorkerRequest>) => {
  if (data.kind === 'physical') {
    self.postMessage({ kind: data.kind, result: physicalManaProbability(...data.args) })
  } else {
    self.postMessage({ kind: data.kind, result: compareTempoImpact(...data.args) })
  }
}
