export function isInsidePhonePreview(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('phonePreview');
}
