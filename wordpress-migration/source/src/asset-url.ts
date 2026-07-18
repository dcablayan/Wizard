export function assetUrl(filename: string) {
  return new URL(filename.replace(/^\/+/, ""), document.baseURI).toString();
}

