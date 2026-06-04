import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure directories to scan (usually 'public' or 'src/assets' in Astro)
const DIRECTORIES_TO_SCAN = [
  path.join(__dirname, 'public'),
  path.join(__dirname, 'src', 'assets')
];

// Configuration
const MAX_FILE_SIZE_BYTES = 1024 * 1024; // 1MB
const SUPPORTED_FORMATS = ['.jpg', '.jpeg', '.png', '.gif'];

async function getFiles(dir) {
  let results = [];
  try {
    const list = await fs.readdir(dir);
    for (let file of list) {
      file = path.join(dir, file);
      const stat = await fs.stat(file);
      if (stat && stat.isDirectory()) {
        results = results.concat(await getFiles(file));
      } else {
        results.push({ path: file, stat });
      }
    }
  } catch (err) {
    // Directory might not exist, ignore
  }
  return results;
}

async function optimizeImages() {
  console.log('🔍 Scanning for images to optimize...');
  let totalSaved = 0;

  for (const dir of DIRECTORIES_TO_SCAN) {
    const files = await getFiles(dir);

    for (const { path: filePath, stat } of files) {
      const ext = path.extname(filePath).toLowerCase();
      const isSupported = SUPPORTED_FORMATS.includes(ext);
      const isOversizedWebp = ext === '.webp' && stat.size > MAX_FILE_SIZE_BYTES;

      if (isSupported || isOversizedWebp) {
        const parsedPath = path.parse(filePath);
        const webpPath = path.join(parsedPath.dir, `${parsedPath.name}.webp`);

        console.log(`\n⚙️ Processing: ${path.basename(filePath)} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);

        try {
          const image = sharp(filePath);
          
          // Compress and convert to WebP
          const info = await image
            .webp({ quality: 80, effort: 6 }) // effort 6 is max compression for WebP in sharp
            .toFile(webpPath + '.tmp'); // Write to temp file first

          const newSize = info.size;
          const savedBytes = stat.size - newSize;

          if (savedBytes > 0) {
            totalSaved += savedBytes;
            // Replace old file with temp file if it was a webp, otherwise keep the new webp and delete old
            await fs.rename(webpPath + '.tmp', webpPath);
            
            if (filePath !== webpPath) {
              await fs.unlink(filePath); // Delete original non-webp file
              console.log(`✅ Converted to WebP and optimized! Saved ${(savedBytes / 1024 / 1024).toFixed(2)} MB`);
            } else {
              console.log(`✅ Optimized WebP! Saved ${(savedBytes / 1024 / 1024).toFixed(2)} MB`);
            }
          } else {
            // New file is bigger (rare but possible), discard it
            await fs.unlink(webpPath + '.tmp');
            console.log(`⏭️ Skipped: Optimization didn't reduce file size.`);
          }

        } catch (err) {
          console.error(`❌ Error processing ${filePath}:`, err.message);
        }
      }
    }
  }

  console.log(`\n🎉 Optimization complete! Total space saved: ${(totalSaved / 1024 / 1024).toFixed(2)} MB`);
}

optimizeImages();
