// Cuts the empty space at the foot of question pictures (Cambridge leaves room there for handwriting). macOS only.
//   swiftc -O trim-figures.swift -o /tmp/trim && /tmp/trim ../../public/figures/physics/*.jpg
import AppKit
for path in CommandLine.arguments.dropFirst() {
    guard let data = FileManager.default.contents(atPath: path), let src = NSBitmapImageRep(data: data), let cg = src.cgImage else { continue }
    let w = cg.width, h = cg.height
    var px = [UInt8](repeating: 255, count: w * h)
    let ctx = CGContext(data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
    var last = h - 1
    while last > 0, !px[(last * w)..<(last * w + w)].contains(where: { $0 < 170 }) { last -= 1 }
    let keep = min(h, last + 18)
    if h - keep < 24 { continue }
    let out = NSBitmapImageRep(cgImage: cg.cropping(to: CGRect(x: 0, y: 0, width: w, height: keep))!)
    try! out.representation(using: .jpeg, properties: [.compressionFactor: 0.72])!.write(to: URL(fileURLWithPath: path))
}
