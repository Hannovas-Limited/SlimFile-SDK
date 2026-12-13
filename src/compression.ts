import fs from 'node:fs/promises'
import path from 'node:path'
import type { HttpClient } from './http.js'
import type {
  CompressOptions,
  CompressResult,
  BatchCompressOptions,
  BatchCompressResult,
} from './types.js'
import { ValidationError } from './errors.js'
import { getMimeType, validateExtension } from './utils.js'

/** filename="photo.jpg" from a Content-Disposition header */
function fileNameFrom(disposition: string | null, fallback: string): string {
  const match = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)
  return match ? path.basename(decodeURIComponent(match[1])) : fallback
}

export class CompressionService {
  constructor(private readonly http: HttpClient) {}

  async compress(input: string | Buffer, options: CompressOptions = {}): Promise<CompressResult> {
    let fileBuffer: Buffer
    let fileName: string

    if (typeof input === 'string') {
      fileName = path.basename(input)
      validateExtension(fileName)
      fileBuffer = await fs.readFile(input)
    } else {
      if (!options.fileName) {
        throw new ValidationError(
          'The fileName option is required when input is a Buffer (e.g. { fileName: "photo.jpg" })',
        )
      }
      fileName = options.fileName
      validateExtension(fileName)
      fileBuffer = input
    }

    const form = new FormData()
    form.append('file', new File([fileBuffer], fileName, { type: getMimeType(fileName) }))
    if (options.fast) form.append('fast', 'true')

    const { data, headers } = await this.http.upload('/api/b2b/compress', form)

    const originalSize = fileBuffer.byteLength
    const compressedSize = data.byteLength
    const spaceSaved = originalSize - compressedSize
    const compressionRatio =
      originalSize > 0 ? Number(((spaceSaved / originalSize) * 100).toFixed(1)) : 0
    const outputFileName = fileNameFrom(headers.get('content-disposition'), fileName)

    let outputPath: string | undefined
    if (options.output) {
      outputPath = path.resolve(options.output)
      await fs.mkdir(path.dirname(outputPath), { recursive: true })
      await fs.writeFile(outputPath, data)
    }

    return {
      data,
      fileName: outputFileName,
      mimeType: headers.get('content-type')?.split(';')[0] ?? getMimeType(outputFileName),
      originalSize,
      compressedSize,
      spaceSaved,
      compressionRatio,
      outputPath,
    }
  }

  async compressBatch(
    inputs: string[],
    options: BatchCompressOptions = {},
  ): Promise<BatchCompressResult> {
    const concurrency = Math.max(1, options.concurrency ?? 3)
    const results: CompressResult[] = []
    const failures: { input: string; error: string }[] = []

    for (let i = 0; i < inputs.length; i += concurrency) {
      const chunk = inputs.slice(i, i + concurrency)
      const settled = await Promise.allSettled(
        chunk.map(async (input) => {
          const result = await this.compress(input, { fast: options.fast })
          if (options.outputDir) {
            const outputPath = path.resolve(options.outputDir, result.fileName)
            await fs.mkdir(path.dirname(outputPath), { recursive: true })
            await fs.writeFile(outputPath, result.data)
            result.outputPath = outputPath
          }
          return result
        }),
      )

      settled.forEach((r, j) => {
        if (r.status === 'fulfilled') results.push(r.value)
        else failures.push({ input: chunk[j], error: (r.reason as Error)?.message ?? String(r.reason) })
      })
    }

    const totalOriginalSize = results.reduce((sum, r) => sum + r.originalSize, 0)
    const totalCompressedSize = results.reduce((sum, r) => sum + r.compressedSize, 0)
    const avgCompressionRatio =
      results.length > 0
        ? Number((results.reduce((sum, r) => sum + r.compressionRatio, 0) / results.length).toFixed(1))
        : 0

    return {
      files: results,
      totalOriginalSize,
      totalCompressedSize,
      totalSpaceSaved: totalOriginalSize - totalCompressedSize,
      avgCompressionRatio,
      failedCount: failures.length,
      failures,
    }
  }
}
