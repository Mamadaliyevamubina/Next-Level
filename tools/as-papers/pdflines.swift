// pdflines file.pdf out.json from to  → [[page, [[text,x,y,w,h]...]]...]  (y from the top of the page, in points)
import Foundation
import PDFKit
let a = CommandLine.arguments
let d = PDFDocument(url: URL(fileURLWithPath: a[1]))!
var out: [[Any]] = []
for i in stride(from: Int(a[3])!, to: min(Int(a[4])!, d.pageCount), by: 1) { autoreleasepool {
  let p = d.page(at: i)!; let b = p.bounds(for: .cropBox)
  var ls: [[Any]] = []
  let turn = ((p.rotation % 360) + 360) % 360
  // Mark schemes with a fourth column, Guidance for examiners: read only what stands left of it.
  var area = b; let all = (p.string ?? "") as NSString; let head = all.range(of: "Marks\\s+Guidance", options: .regularExpression)
  if a.count > 5, head.location != NSNotFound, let m = p.selection(for: NSRange(location: head.location, length: 5))?.bounds(for: p) {
    if turn == 90 { area.size.height = m.maxY + 3 - b.minY }
    else if turn == 270 { area = NSRect(x: b.minX, y: m.minY - 3, width: b.width, height: b.maxY - m.minY + 3) }
    else { area.size.width = m.maxX + 3 - b.minX }
  }
  if let s = p.selection(for: area) { for l in s.selectionsByLine() {
    let r = l.bounds(for: p); var t = l.string ?? ""
    // Some 2026 PDFs have no spaces in their text: put one back wherever there is a gap between two letters.
    if t.count > 11, l.numberOfTextRanges(on: p) == 1, !t.contains("     "), t.filter({ $0 == " " }).count * 14 < t.count {
      let g = l.range(at: 0, on: p); let cs = (p.string! as NSString); var u = ""; var last: CGRect? = nil
      for k in g.location..<(g.location + g.length) {
        let c = cs.substring(with: NSRange(location: k, length: 1)); let q = p.characterBounds(at: k)
        if let z = last, c != " ", !u.hasSuffix(" "), q.minX - z.maxX > 1.3 { u += " " }
        u += c; if q.width > 0 { last = q }
      }
      t = u
    }
    // Pages printed sideways: give positions as the reader sees them.
    if turn == 90 { ls.append([t, r.minY - b.minY, r.minX - b.minX, r.height, r.width]) }
    else if turn == 270 { ls.append([t, b.maxY - r.maxY, b.maxX - r.maxX, r.height, r.width]) }
    else { ls.append([t, r.minX - b.minX, b.maxY - r.maxY, r.width, r.height]) }
  } }
  out.append([i, turn % 180 == 0 ? b.width : b.height, turn % 180 == 0 ? b.height : b.width, ls])
} }
try! JSONSerialization.data(withJSONObject: out).write(to: URL(fileURLWithPath: a[2]))
