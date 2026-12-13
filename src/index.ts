export { SlimFileClient, DEFAULT_BASE_URL } from './client.js'

export type {
  SlimFileClientOptions,
  CompressOptions,
  CompressResult,
  BatchCompressOptions,
  BatchCompressResult,
  FreeKey,
  FreeKeyOptions,
  KeyStatus,
} from './types.js'

export {
  SlimFileError,
  AuthenticationError,
  RateLimitError,
  ValidationError,
  NetworkError,
  CompressionError,
} from './errors.js'
