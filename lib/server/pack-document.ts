// What a paid pack is written with. Each pack is written once against this, and the PDF and the Word file are two
// implementations of it, so the two formats cannot hold different content (Elena, 30 Nov 2026).

export interface PackDocument {
  /** The pack's title. */
  addHeading(text: string): Promise<void>
  /** A section's heading; a smaller size is a heading inside a section. */
  addSubHeading(text: string, size?: number): Promise<void>
  /** Text; a line break in it is kept. */
  addParagraph(text: string): Promise<void>
  addBullet(text: string): Promise<void>
  /** Rows under their column names. */
  addTable(rows: ReadonlyArray<Record<string, string>>): Promise<void>
  /** What the file itself needs to say after the automated-output notice. The PDF says nothing. */
  addFormatNotice(): Promise<void>
  bytes(): Promise<Uint8Array>
}
