import { HttpClient } from './http.js'
import { CompressionService } from './compression.js'
import { AuthenticationError } from './errors.js'
import type {
  SlimFileClientOptions,
  CompressOptions,
  CompressResult,
  BatchCompressOptions,
  BatchCompressResult,
  FreeKey,
  FreeKeyOptions,
  KeyStatus,
} from './types.js'

export const DEFAULT_BASE_URL = 'https://service.slim-file.com'
const DEFAULT_TIMEOUT = 120_000

/**
 * The official SlimFile SDK client.
 *
 * @example
 * ```ts
 * import { SlimFileClient } from '@slimfile/sdk'
 *
 * // No key yet? Get a free one (shown once, keep it in SLIMFILE_API_KEY):
 * // const { apiKey } = await SlimFileClient.getFreeKey('you@example.com')
 *
 * const client = new SlimFileClient() // reads process.env.SLIMFILE_API_KEY
 * const result = await client.compress('./photo.jpg', { output: './photo.min.jpg' })
 * console.log(`Saved ${result.compressionRatio}%`)
 * ```
 */
export class SlimFileClient {
  private readonly http: HttpClient
  private readonly compressionService: CompressionService

  constructor(options: SlimFileClientOptions = {}) {
    const apiKey = options.apiKey ?? process.env['SLIMFILE_API_KEY']
    this.http = new HttpClient({
      baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
      timeout: options.timeout ?? DEFAULT_TIMEOUT,
    })
    if (apiKey) this.http.apiKey = apiKey
    this.compressionService = new CompressionService(this.http)
  }

  /**
   * Get a free developer API key. One per email; the key is shown only once,
   * so save it (for example in SLIMFILE_API_KEY).
   */
  static async getFreeKey(email: string, options: FreeKeyOptions = {}): Promise<FreeKey> {
    const http = new HttpClient({ baseUrl: options.baseUrl ?? DEFAULT_BASE_URL, timeout: 30_000 })
    const result = await http.post<FreeKey & { success: boolean }>('/api/b2b/free-key', {
      email,
      name: options.name,
      via: options.via ?? 'sdk',
    })
    return { apiKey: result.apiKey, plan: result.plan, remaining: result.remaining }
  }

  /**
   * Compress a single file.
   *
   * @param input - File path (string) or raw file data (Buffer)
   * @param options - Compression options
   */
  compress(input: string | Buffer, options?: CompressOptions): Promise<CompressResult> {
    this.assertApiKey()
    return this.compressionService.compress(input, options)
  }

  /**
   * Compress multiple files, a few at a time.
   *
   * @param inputs - Array of file paths
   * @param options - Batch compression options
   */
  compressBatch(inputs: string[], options?: BatchCompressOptions): Promise<BatchCompressResult> {
    this.assertApiKey()
    return this.compressionService.compressBatch(inputs, options)
  }

  /** Check the key works and see how many requests it has made. */
  async status(): Promise<KeyStatus> {
    this.assertApiKey()
    const s = await this.http.get<{
      plan?: 'free-dev' | 'business'
      usageCount?: number
      customer: { name: string; email: string }
    }>('/api/b2b/status')
    return {
      plan: s.plan ?? 'business',
      usageCount: s.usageCount ?? 0,
      name: s.customer?.name ?? '',
      email: s.customer?.email ?? '',
    }
  }

  private assertApiKey(): void {
    if (!this.http.apiKey) throw new AuthenticationError()
  }
}
