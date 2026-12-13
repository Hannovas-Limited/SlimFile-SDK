/**
 * Basic example — compress a single file.
 *
 * Setup:
 *   1. Get a free key: npx tsx examples/free-key.ts you@example.com
 *   2. Add it to your .env file:  SLIMFILE_API_KEY=sf_b2b_...
 *   3. Run: npx tsx examples/basic.ts
 */

import { SlimFileClient } from '../src/index.js'

// ⚠️  Never hardcode your API key — always use an environment variable
const client = new SlimFileClient({ apiKey: process.env.SLIMFILE_API_KEY })

const result = await client.compress('./photo.jpg', {
  output: './photo_compressed.jpg',
})

console.log('Compression complete')
console.log(`  Original:   ${result.originalSize.toLocaleString()} bytes`)
console.log(`  Compressed: ${result.compressedSize.toLocaleString()} bytes`)
console.log(`  Saved:      ${result.spaceSaved.toLocaleString()} bytes (${result.compressionRatio}% reduction)`)
if (result.outputPath) {
  console.log(`  Written to: ${result.outputPath}`)
}
