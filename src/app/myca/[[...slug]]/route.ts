import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MYCA_DIR = path.resolve(process.cwd(), "..", "myca");

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

/**
 * Serves the sibling `../myca` folder directly so MYCA and MYCA Thread stay linked live.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ slug?: string[] }> }
) {
  const { slug } = await context.params;
  const segments = slug && slug.length > 0 ? slug : ["index.html"];
  const requestedPath = path.resolve(MYCA_DIR, ...segments);

  if (
    requestedPath !== MYCA_DIR &&
    !requestedPath.startsWith(`${MYCA_DIR}${path.sep}`)
  ) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  let filePath = requestedPath;
  if (
    fs.existsSync(/*turbopackIgnore: true*/ filePath) &&
    fs.statSync(/*turbopackIgnore: true*/ filePath).isDirectory()
  ) {
    filePath = path.join(filePath, "index.html");
  }

  if (
    !fs.existsSync(/*turbopackIgnore: true*/ filePath) ||
    !fs.statSync(/*turbopackIgnore: true*/ filePath).isFile()
  ) {
    return new NextResponse("Not found", { status: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

  if (ext === ".html") {
    let html = fs.readFileSync(/*turbopackIgnore: true*/ filePath, "utf-8");
    // Ensure relative assets (./styles.css, ./assets/*) resolve under /myca/
    if (!html.includes("<base ")) {
      html = html.replace("<head>", '<head>\n  <base href="/myca/" />');
    }
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
      },
    });
  }

  const buffer = fs.readFileSync(/*turbopackIgnore: true*/ filePath);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    },
  });
}
