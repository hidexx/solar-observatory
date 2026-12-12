import {createHash} from 'node:crypto'

function hash(text) {
  return "'sha256-" + createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64') + "'"
}

// Only process the fixed HTML template after bundling, never user input.
export function protect(html, offline = false) {
  const marker = '<meta charset="utf-8">'
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)]
  const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)]
  if (!html.includes(marker) || styles.length !== (offline ? 2 : 1) ||
      scripts.length !== (offline ? 1 : 0)) {
    throw Error('Unexpected bundle layout. Check the CSP and standalone exporter.')
  }
  const policy = [
    "default-src 'none'",
    'script-src ' + (offline ? hash(scripts[0][1]) : "'self'"),
    'style-src ' + (offline ? '' : "'self' ") + styles.map(s => hash(s[1])).join(' '),
    "img-src 'self' data:", "connect-src 'none'", "base-uri 'none'",
    "form-action 'none'", "object-src 'none'"
  ].join('; ')
  return html.replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/g, '')
    .replace(marker, marker + '<meta http-equiv="Content-Security-Policy" content="' + policy + '">')
}
