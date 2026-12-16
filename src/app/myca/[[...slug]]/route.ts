import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { ROOT_SITE_URL } from "@/lib/urls";

export const dynamic = "force-dynamic";

function resolveLocalRootDir(): string | null {
  if (process.env.VERCEL) {
    return null;
  }
  for (const folder of ["root", "myca"]) {
    const candidate = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "..", folder);
    if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
      return candidate;
    }
  }
  return null;
}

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
 * Serves the sibling `../root` folder locally and redirects to ROOT_SITE_URL when deployed separately.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ slug?: string[] }> }
) {
  const { slug } = await context.params;
  const localRootDir = resolveLocalRootDir();

  if (!localRootDir) {
    const targetPath = slug && slug.length > 0 ? `/${slug.join("/")}` : "/";
    const destination = new URL(targetPath, ROOT_SITE_URL);
    return NextResponse.redirect(destination, 308);
  }

  const segments = slug && slug.length > 0 ? slug : ["index.html"];
  const requestedPath = path.resolve(/*turbopackIgnore: true*/ localRootDir, ...segments);

  if (
    requestedPath !== localRootDir &&
    !requestedPath.startsWith(`${localRootDir}${path.sep}`)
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
