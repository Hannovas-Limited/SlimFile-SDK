/**
 * Get a free developer key (one per email, shown only once).
 *
 * Run: npx tsx examples/free-key.ts you@example.com
 * Then add it to your .env file:  SLIMFILE_API_KEY=sf_b2b_...
 */

import { SlimFileClient } from '../src/index.js'

const email = process.argv[2]
if (!email) throw new Error('Usage: npx tsx examples/free-key.ts you@example.com')

const { apiKey } = await SlimFileClient.getFreeKey(email)
console.log('Your free SlimFile key (save it now, it is shown only once):')
console.log(`  SLIMFILE_API_KEY=${apiKey}`)
