# Image Optimization Script: AI Setup Prompt

*Copy and paste the prompt below to your AI assistant when you want to add an automated image optimization script to your Node.js project.*

---

**Prompt for AI:**

I want you to write a Node.js script that will automatically scan my project's asset directories, compress large images, and convert them to the WebP format.

### Requirements:
1. Use the `sharp` library for image processing.
2. Create the script at `scripts/optimize-images.mjs`.
3. The script should scan the `public` and `src/assets` directories recursively.
4. It should look for `.jpg`, `.jpeg`, `.png`, and `.gif` files, as well as any existing `.webp` files that are larger than 1MB.
5. Compress the found images and convert them to `.webp` format using `sharp({ quality: 80, effort: 6 })`.
6. Only save the new image if the file size is actually reduced.
7. Delete the original non-webp file after a successful conversion.
8. Add `sharp` as a dev dependency (`npm install -D sharp`).
9. Add `"optimize-images": "node scripts/optimize-images.mjs"` to the `scripts` block in my `package.json`.

Please confirm once you've created the script and updated the `package.json`!
