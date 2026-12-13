import {
  SlimFileError,
  AuthenticationError,
  RateLimitError,
  ValidationError,
  NetworkError,
} from './errors.js'

interface HttpClientConfig {
  baseUrl: string
  timeout: number
}

interface ErrorBody {
  message?: string
  error?: string
}

export interface UploadResponse {
  data: Buffer
  headers: Headers
}

export class HttpClient {
  private readonly config: HttpClientConfig
  apiKey?: string

  constructor(config: HttpClientConfig) {
    this.config = { ...config, baseUrl: config.baseUrl.replace(/\/+$/, '') }
  }

  private buildHeaders(extra?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {}
    if (this.apiKey) headers['x-api-key'] = this.apiKey
    return { ...headers, ...extra }
  }

  private async handleErrorResponse(response: Response): Promise<never> {
    const body = (await response
      .json()
      .catch((): ErrorBody => ({ message: response.statusText }))) as ErrorBody

    const message = body.error ?? body.message ?? response.statusText

    switch (response.status) {
      case 401:
        throw new AuthenticationError(message)
      case 429:
        throw new RateLimitError(message)
      case 400:
        throw new ValidationError(message)
      default:
        throw new SlimFileError(message, response.status)
    }
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), this.config.timeout)
    try {
      const response = await fetch(`${this.config.baseUrl}${path}`, { ...init, signal: controller.signal })
      if (!response.ok) await this.handleErrorResponse(response)
      return response
    } catch (error) {
      if (error instanceof SlimFileError) throw error
      throw new NetworkError(`Request failed: ${(error as Error).message}`)
    } finally {
      clearTimeout(timer)
    }
  }

  async get<T>(path: string): Promise<T> {
    const response = await this.request(path, { method: 'GET', headers: this.buildHeaders() })
    return (await response.json()) as T
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const response = await this.request(path, {
      method: 'POST',
      headers: this.buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    })
    return (await response.json()) as T
  }

  async upload(path: string, formData: FormData): Promise<UploadResponse> {
    const response = await this.request(path, { method: 'POST', headers: this.buildHeaders(), body: formData })
    return { data: Buffer.from(await response.arrayBuffer()), headers: response.headers }
  }
}
