const fetched = new Map<string, Promise<string>>();

// A picture made from SVG loads nothing from outside, so what it shows from elsewhere has to travel with it as a data address.
export function embeddedAddress(address: string): Promise<string> {
  let known = fetched.get(address);
  if (!known) {
    known = fetch(address)
      .then(response => {
        if (!response.ok) {
          throw new Error(`${address}: ${response.status}`);
        }
        return response.blob();
      })
      .then(
        blob =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          }),
      );
    fetched.set(address, known);
  }
  return known;
}

export async function embedImages(root: Element): Promise<void> {
  await Promise.all(
    [...root.querySelectorAll('image')].map(async image => {
      const href = image.getAttribute('href');
      if (href && !href.startsWith('data:')) {
        image.setAttribute('href', await embeddedAddress(new URL(href, root.ownerDocument.baseURI).href));
      }
    }),
  );
}
