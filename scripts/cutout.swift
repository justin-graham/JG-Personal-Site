// Cuts the object out of a picture and saves it with a transparent background, trimmed to the object.
// By default the Vision framework (macOS 14 or later) finds the object. For a picture on plain white, such as an
// AI render, --white clears the white that touches the edges instead, since Vision can drop pale parts of the object.
// Saves AVIF (small, for the site) or PNG, going by the output's extension.
// Usage: swift scripts/cutout.swift [--white] <picture> <output.avif> [longest side in px, default 800]
import CoreImage
import Foundation
import ImageIO
import Vision

var args = Array(CommandLine.arguments.dropFirst())
let onWhite = args.first == "--white"
if onWhite { args.removeFirst() }
guard args.count >= 2 else {
  print("Usage: swift scripts/cutout.swift [--white] <picture> <output.avif> [longest side in px, default 800]")
  exit(1)
}
let input = URL(fileURLWithPath: args[0])
let output = URL(fileURLWithPath: args[1])
let longestSide = args.count > 2 ? Double(args[2])! : 800
let format = ["avif": "public.avif", "png": "public.png"][output.pathExtension.lowercased()]
guard let format else { fatalError("Output must end in .avif or .png") }

guard let picture = CIImage(contentsOf: input, options: [.applyOrientationProperty: true]) else {
  fatalError("Can't read \(input.path)")
}
let context = CIContext()

func visionCutout(_ picture: CIImage) throws -> CIImage {
  let handler = VNImageRequestHandler(ciImage: picture)
  let request = VNGenerateForegroundInstanceMaskRequest()
  try handler.perform([request])
  guard let found = request.results?.first else { fatalError("No object found in \(input.path)") }
  let masked = try found.generateMaskedImage(
    ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: true)
  return CIImage(cvPixelBuffer: masked)
}

// Clears near-white pixels reachable from the picture's edges, softens the edge, and trims.
func whiteCutout(_ picture: CIImage) -> CIImage {
  guard let source = context.createCGImage(picture, from: picture.extent) else { fatalError("Can't read pixels") }
  let w = source.width
  let h = source.height
  var px = [UInt8](repeating: 0, count: w * h * 4)
  let bitmap = CGContext(
    data: &px, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  bitmap.draw(source, in: CGRect(x: 0, y: 0, width: w, height: h))

  let darkest = { (i: Int) in min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) }
  // Background is near-white, or already transparent (which reads as black once premultiplied).
  let isBackground = { (i: Int) in px[i * 4 + 3] == 0 || darkest(i) >= 236 }
  var background = [Bool](repeating: false, count: w * h)
  var queue = (0..<w).flatMap { [$0, (h - 1) * w + $0] } + (0..<h).flatMap { [$0 * w, $0 * w + w - 1] }
  while let i = queue.popLast() {
    guard !background[i], isBackground(i) else { continue }
    background[i] = true
    let x = i % w
    if x > 0 { queue.append(i - 1) }
    if x < w - 1 { queue.append(i + 1) }
    if i >= w { queue.append(i - w) }
    if i < w * (h - 1) { queue.append(i + w) }
  }

  var (x0, y0, x1, y1) = (w, h, 0, 0)
  for i in 0..<(w * h) {
    let x = i % w
    let y = i / w
    var alpha = 255
    if background[i] {
      alpha = 0
    } else if (x > 0 && background[i - 1]) || (x < w - 1 && background[i + 1])
      || (y > 0 && background[i - w]) || (y < h - 1 && background[i + w])
    {
      // A pixel on the object's edge: the whiter it is, the more it's background showing through.
      alpha = min(255, (255 - Int(darkest(i))) * 255 / 60)
    }
    for c in 0..<3 { px[i * 4 + c] = UInt8(Int(px[i * 4 + c]) * alpha / 255) }
    px[i * 4 + 3] = UInt8(alpha)
    if alpha > 0 { (x0, y0, x1, y1) = (min(x0, x), min(y0, y), max(x1, x), max(y1, y)) }
  }
  guard x1 >= x0, let cut = bitmap.makeImage()?.cropping(to: CGRect(x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1))
  else { fatalError("Nothing but white in \(input.path)") }
  return CIImage(cgImage: cut)
}

var object = onWhite ? whiteCutout(picture) : try visionCutout(picture)
let scale = min(1, longestSide / max(object.extent.width, object.extent.height))
object = object.transformed(by: CGAffineTransform(scaleX: scale, y: scale))

guard let image = context.createCGImage(object, from: object.extent.integral),
  let file = CGImageDestinationCreateWithURL(output as CFURL, format as CFString, 1, nil)
else { fatalError("Can't write \(output.path)") }
CGImageDestinationAddImage(file, image, [kCGImageDestinationLossyCompressionQuality: 0.75] as CFDictionary)
guard CGImageDestinationFinalize(file) else { fatalError("Can't write \(output.path)") }
print("\(output.path): \(image.width)x\(image.height)")
