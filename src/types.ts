// ─── Client Configuration ─────────────────────────────────────────────────────

export interface SlimFileClientOptions {
  /**
   * Your SlimFile API key (sf_b2b_…).
   * Falls back to process.env.SLIMFILE_API_KEY if not provided.
   * No key yet? `await SlimFileClient.getFreeKey('you@example.com')`
   */
  apiKey?: string

  /**
   * Override the API base URL.
   * @default "https://service.slim-file.com"
   */
  baseUrl?: string

  /**
   * Request timeout in milliseconds.
   * @default 120000
   */
  timeout?: number
}

// ─── Compression ──────────────────────────────────────────────────────────────

export interface CompressOptions {
  /**
   * Fast mode: quicker, slightly larger files. PDFs always use one fast pass.
   * @default false
   */
  fast?: boolean

  /**
   * @deprecated Ignored since 2.0: SlimFile picks the quality itself so files
   * stay visually the same. Kept so 1.x code still compiles.
   */
  quality?: number

  /**
   * Write the compressed file to this path.
   * If omitted, only the buffer is returned via CompressResult.data.
   */
  output?: string

  /**
   * Original file name — required when input is a Buffer.
   * Used to determine the MIME type and output file name.
   */
  fileName?: string
}

export interface CompressResult {
  /** The compressed file as a Node.js Buffer */
  data: Buffer
  /** File name of the compressed output */
  fileName: string
  /** MIME type of the compressed file */
  mimeType: string
  /** Original file size in bytes */
  originalSize: number
  /** Compressed file size in bytes */
  compressedSize: number
  /** Bytes saved by compression */
  spaceSaved: number
  /** Compression ratio as a percentage (0–100) */
  compressionRatio: number
  /** Absolute path the file was written to, if the output option was provided */
  outputPath?: string
}

export interface BatchCompressOptions extends Omit<CompressOptions, 'output' | 'fileName'> {
  /**
   * Directory to write compressed files to.
   */
  outputDir?: string

  /**
   * Maximum number of files to compress in parallel.
   * @default 3
   */
  concurrency?: number
}

export interface BatchCompressResult {
  /** Individual result for each successfully compressed file */
  files: CompressResult[]
  /** Total original size of all files in bytes */
  totalOriginalSize: number
  /** Total compressed size of all files in bytes */
  totalCompressedSize: number
  /** Total bytes saved across all files */
  totalSpaceSaved: number
  /** Average compression ratio across all files */
  avgCompressionRatio: number
  /** Number of files that failed to compress */
  failedCount: number
  /** The files that failed and why */
  failures: { input: string; error: string }[]
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export interface FreeKeyOptions {
  /** Your name (optional) */
  name?: string
  /** @default "https://service.slim-file.com" */
  baseUrl?: string
  /** @internal Where the key was asked for. The CLI sends "cli". */
  via?: 'sdk' | 'cli'
}

export interface FreeKey {
  /** Your API key. Store it in SLIMFILE_API_KEY; it is shown only once. */
  apiKey: string
  plan: 'free-dev'
  /** Free keys still available to other developers */
  remaining: number
}

export interface KeyStatus {
  /** 'free-dev' for free developer keys, 'business' for business keys */
  plan: 'free-dev' | 'business'
  /** Requests made with this key so far (compressions and status checks) */
  usageCount: number
  name: string
  email: string
}
