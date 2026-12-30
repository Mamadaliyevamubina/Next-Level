// pdfcrop file.pdf jobs.json  → jobs: [[page,x,y,w,h,outfile]] in points from the top left; writes JPEG at 2x
// A seventh value (true) cuts the white space off the bottom and writes nothing when the cut-out is empty.
import Foundation
import PDFKit
import ImageIO
import UniformTypeIdentifiers
let a = CommandLine.arguments
let d = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let jobs = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: a[2]))) as! [[Any]]
for j in jobs { autoreleasepool {
  let n = { (k: Int) -> CGFloat in CGFloat((j[k] as! NSNumber).doubleValue) }
  let p = d.page(at: Int(n(0)))!; let b = p.bounds(for: .cropBox); let z: CGFloat = 2
  let W = Int(n(3) * z), H = Int(n(4) * z)
  let c = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  c.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: W, height: H))
  c.scaleBy(x: z, y: z); c.translateBy(x: -n(1) - b.minX, y: -(b.maxY - n(2) - n(4)))
  p.draw(with: .mediaBox, to: c)
  var pic = c.makeImage()!
  if j.count > 6 {
    let px = c.data!.assumingMemoryBound(to: UInt8.self); let row = c.bytesPerRow; var last = -1
    for y in 0..<H where (0..<W).contains(where: { px[y * row + $0 * 4 + 1] < 170 }) { last = y }
    if last < 0 { return }
    pic = pic.cropping(to: CGRect(x: 0, y: 0, width: W, height: min(H, last + 14)))!
  }
  let u = URL(fileURLWithPath: j[5] as! String)
  let o = CGImageDestinationCreateWithURL(u as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(o, pic, [kCGImageDestinationLossyCompressionQuality: 0.72] as CFDictionary); CGImageDestinationFinalize(o)
} }
