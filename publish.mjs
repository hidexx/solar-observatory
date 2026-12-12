import {readFileSync, writeFileSync} from 'node:fs'
import {protect} from './policy.mjs'

const read = file => readFileSync(file, 'utf8')
const three = read('node_modules/three/LICENSE')
const vite = read('node_modules/vite/LICENSE.md').split('# Licenses of bundled dependencies')[0]
if (![three, vite].every(text => text.includes('Copyright') &&
    text.includes('Permission is hereby granted') && text.includes('SOFTWARE.'))) {
  throw Error('Review the installed license files before publication.')
}
writeFileSync('dist/three-LICENSE.txt', three)
writeFileSync('dist/THIRD_PARTY_NOTICES.txt', 'Three.js\n' + three.trim() + '\n\n' + vite.trim() + '\n')
writeFileSync('dist/index.html', protect(read('dist/index.html')))
