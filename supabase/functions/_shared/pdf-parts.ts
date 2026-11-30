// A customer's PDF cut into smaller files for reading (requirements 9.2). Banks often protect statements with a PDF
// that opens with no password; the library given here removes that protection before the cut (13, C-1). A file that
// needs a real password is refused by the library, and the person is told it could not be read.
//
// The library is passed in, so the Edge Function names its exact version and the tests use the same one.

// deno-lint-ignore no-explicit-any
export async function cutPdf(library: { load: (...args: any[]) => Promise<any>; create: () => Promise<any> }, bytes: Uint8Array, rangesFor: (pageCount: number) => number[][]) {
  const source = await library.load(bytes, { password: "" });
  const pageCount: number = source.getPageCount();
  const parts: Array<{ pages: number; bytes: Uint8Array }> = [];
  for (const pages of rangesFor(pageCount)) {
    const part = await library.create();
    for (const page of await part.copyPages(source, pages)) part.addPage(page);
    parts.push({ pages: pages.length, bytes: await part.save() });
  }
  return { pageCount, parts };
}
