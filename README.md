# Personal Template Project

This is a personal template repository containing essential scripts and AI prompts for quickly bootstrapping new web projects. Instead of manually configuring complex features, you can pass these prompt files to an AI assistant to automatically generate the necessary code and configuration.

## Structure

The repository consists of markdown files containing AI prompts and standalone script files that can be copied directly into your projects. 

```text
personal-template/
├── astro-firebase-ai-prompt.md
├── image-optimization-ai-prompt.md
├── tools/
│   └── optimize-images.mjs
└── README.md
```

## Summary of Files

- **`astro-firebase-ai-prompt.md`**: An AI prompt instruction set to generate a new Astro project fully equipped with Firebase Hosting and GitHub Actions for automated production deployments and PR preview channels.
- **`image-optimization-ai-prompt.md`**: An AI prompt instruction set to generate a Node.js script that automatically scans your project's asset directories, compresses large images, and converts them to the WebP format using `sharp`.
- **`tools/optimize-images.mjs`**: The actual Node.js script produced by the `image-optimization-ai-prompt.md`. You can drop this directly into your project's `scripts/` folder if you prefer not to use the AI prompt. It compresses `.jpg`, `.jpeg`, `.png`, and `.gif` files into `.webp` and deletes the original files to save space.
