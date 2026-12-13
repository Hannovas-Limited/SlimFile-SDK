# @slimfile/sdk

Official JavaScript/TypeScript SDK for [SlimFile](https://www.slim-file.com): compress images, PDFs and Office documents from your code.

> **2.0 uses the new SlimFile API.** Versions 1.x talked to the old API, which has been retired, and no longer work. See [Upgrading from 1.x](#upgrading-from-1x).

## Install

```bash
npm install @slimfile/sdk
```

Node.js 20 or newer.

## Get a free key

Free developer keys are self-serve: one per email, shown only once.

```ts
import { SlimFileClient } from '@slimfile/sdk'

const { apiKey } = await SlimFileClient.getFreeKey('you@example.com')
// Save it: SLIMFILE_API_KEY=sf_b2b_...
```

Or with the CLI: `npx @slimfile/cli setup`.

## Quick start

```ts
import { SlimFileClient } from '@slimfile/sdk'

const client = new SlimFileClient() // reads SLIMFILE_API_KEY

const result = await client.compress('./photo.jpg', { output: './photo.min.jpg' })
console.log(`${result.compressionRatio}% smaller`)
```

## Supported formats

JPG, PNG, WebP, PDF, DOCX, XLSX, PPTX.

## API

### `new SlimFileClient(options?)`

| Option | Default | |
|---|---|---|
| `apiKey` | `process.env.SLIMFILE_API_KEY` | Your key (`sf_b2b_…`) |
| `baseUrl` | `https://service.slim-file.com` | API address |
| `timeout` | `120000` | Milliseconds per request |

### `SlimFileClient.getFreeKey(email, { name? })`

Returns `{ apiKey, plan: 'free-dev', remaining }`. One key per email. If the email already has a key you get an error instead of the key; email hello@slim-file.com from that address if you lost it.

### `client.compress(input, options?)`

`input` is a file path or a `Buffer` (then pass `fileName`).

| Option | |
|---|---|
| `output` | Write the result to this path |
| `fileName` | Required when `input` is a Buffer |
| `fast` | Quicker, slightly larger files (PDFs are always fast) |

Returns `{ data, fileName, mimeType, originalSize, compressedSize, spaceSaved, compressionRatio, outputPath? }`.

### `client.compressBatch(paths, options?)`

| Option | Default | |
|---|---|---|
| `outputDir` | | Write results into this folder |
| `concurrency` | `3` | Files at a time |
| `fast` | `false` | As above |

Returns totals plus `files`, `failedCount` and `failures` (`{ input, error }`).

### `client.status()`

Returns `{ plan, usageCount, name, email }`: checks the key and shows how many requests it has made.

## Examples

Compress an upload in Express:

```ts
import express from 'express'
import multer from 'multer'
import { SlimFileClient } from '@slimfile/sdk'

const app = express()
const upload = multer({ storage: multer.memoryStorage() })
const slimfile = new SlimFileClient()

app.post('/upload', upload.single('file'), async (req, res) => {
  const result = await slimfile.compress(req.file!.buffer, { fileName: req.file!.originalname })
  res.type(result.mimeType).send(result.data)
})
```

Compress a folder of images:

```ts
import { readdir } from 'node:fs/promises'

const files = (await readdir('public/images'))
  .filter(f => /\.(jpe?g|png)$/i.test(f))
  .map(f => `public/images/${f}`)
const result = await client.compressBatch(files, { outputDir: 'public/images-min' })
console.log(`Saved ${result.totalSpaceSaved} bytes`)
```

## Errors

All errors extend `SlimFileError` (with `statusCode`): `AuthenticationError` (401, missing or invalid key), `ValidationError` (400), `RateLimitError` (429), `NetworkError`.

```ts
import { SlimFileClient, AuthenticationError } from '@slimfile/sdk'

try {
  await client.compress('./photo.jpg')
} catch (err) {
  if (err instanceof AuthenticationError) console.error('Check SLIMFILE_API_KEY')
  else throw err
}
```

## Upgrading from 1.x

- Old `sk_…` keys don't work. Get a free key with `getFreeKey()`.
- `login()`, `signup()`, `createApiKey()` and `getStats()` are gone; use `getFreeKey()` and `status()`.
- `quality` is ignored: SlimFile picks the quality so files look the same.
- `compressBatch()` results now include `failures`.

## Privacy

Files are processed and then deleted; SlimFile does not store them. For a free key we keep the email you give us.

## License

MIT
