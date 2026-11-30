import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx"

import { paymentColumns } from "@/lib/facts"
import { EDITABLE_COPY_NOTICE } from "@/lib/legal/automated-output-notice"
import type { PackDocument } from "@/lib/server/pack-document"

// The paid packs as a Word file. Fonts are the reader's own, so names in any script print as written.

/** A line break inside one piece of text stays a line break. */
const runs = (text: string, bold = false) =>
  text.split("\n").map((line, i) => new TextRun({ text: line, bold, ...(i ? { break: 1 } : {}) }))

export class DocxBuilder implements PackDocument {
  private readonly children: Array<Paragraph | Table> = []

  async addHeading(text: string) {
    this.children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: runs(text) }))
  }

  async addSubHeading(text: string, size = 14) {
    this.children.push(new Paragraph({ heading: size < 14 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_2, children: runs(text) }))
  }

  async addParagraph(text: string) {
    this.children.push(new Paragraph({ children: runs(text), spacing: { after: 120 } }))
  }

  async addBullet(text: string) {
    this.children.push(new Paragraph({ children: runs(text), bullet: { level: 0 } }))
  }

  async addTable(rows: ReadonlyArray<Record<string, string>>) {
    if (!rows.length) return
    const columns = paymentColumns(rows[0])
    const row = (cells: string[], header: boolean) =>
      new TableRow({ tableHeader: header, children: cells.map((cell) => new TableCell({ children: [new Paragraph({ children: runs(cell, header) })] })) })
    this.children.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [row(columns, true), ...rows.map((r) => row(columns.map((column) => String(r[column] ?? "")), false))],
    }))
  }

  async addFormatNotice() {
    await this.addParagraph(EDITABLE_COPY_NOTICE)
  }

  async bytes(): Promise<Uint8Array> {
    // A4, as the packs are read in Singapore.
    const document = new Document({ sections: [{ properties: { page: { size: { width: 11906, height: 16838 } } }, children: this.children }] })
    return new Uint8Array(await Packer.toBuffer(document))
  }
}
