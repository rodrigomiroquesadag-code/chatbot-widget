const KEYFRAMES = `
  @keyframes cw-bounce {
    0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
    30% { transform: translateY(-7px); opacity: 1; }
  }
  @keyframes cw-fade-in {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
`

export function injectStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById('cw-styles')) return
  const s = document.createElement('style')
  s.id = 'cw-styles'
  s.textContent = KEYFRAMES
  document.head.appendChild(s)
}
