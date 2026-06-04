# Astro + Firebase + GitHub Actions: AI Setup Prompt

*Copy and paste the prompt below to your AI assistant when you want to start a new Astro project with Firebase hosting and GitHub Actions already configured for Production and Preview environments.*

---

**Prompt for AI:**

I want you to initialize a new Astro project and configure it for Firebase Hosting with GitHub Actions for both production deployments and PR previews. 

### Context & Goals
The goal of this setup is to create a blazing-fast, static-first web application using Astro, coupled with a robust, automated CI/CD pipeline using Firebase Hosting and GitHub Actions.
- **Astro**: We use Astro to ship zero JavaScript by default and achieve maximum performance. Astro is highly popular, has a massive ecosystem of built-in themes, integrations (React, Vue, Tailwind, etc.), and excellent developer tooling. Feel free to leverage its modern features like Content Collections, View Transitions, and the `<Image />` component.
- **Firebase Hosting**: Chosen for its fast CDN and excellent GitHub Actions integration.
- **GitHub Actions**: We want a fully automated deployment pipeline. Every push to `main` goes to production. Every Pull Request creates a temporary preview channel so we can review UI changes before merging.

Here is the exact setup and configuration I want you to follow:

### 1. Initialize Astro & Architecture
Create a new Astro project using `npm create astro@latest ./` (non-interactive if possible, or just assume the files are created). Use the standard template with TypeScript.
When generating the initial project structure, keep the following in mind:
- Ensure the build output is routed to the `dist/` directory (Astro's default).
- Create a `src/pages/index.astro` as the landing page.
- Focus on clean, modern, responsive aesthetics using either plain CSS or Tailwind CSS if requested.

### 2. Firebase Configuration
Create a `firebase.json` file in the root with the following content:
```json
{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "headers": [
      {
        "source": "**/*.@(jpg|jpeg|gif|png|webp|svg|ico)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "**/*.@(css|js)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=31536000, immutable"
          }
        ]
      },
      {
        "source": "**/*.html",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public, max-age=0, must-revalidate"
          }
        ]
      }
    ]
  }
}
```

Create a `.firebaserc` file in the root. Replace `<YOUR_FIREBASE_PROJECT_ID>` with the actual Firebase project ID once known.
```json
{
  "projects": {
    "default": "<YOUR_FIREBASE_PROJECT_ID>"
  }
}
```

### 3. GitHub Actions Workflows
Create two GitHub Actions workflows in `.github/workflows/`.

**Production Deploy** (`.github/workflows/deploy.yml`):
```yaml
name: Build and Deploy to Firebase Production

on:
  push:
    branches:
      - main

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build Astro site
        run: npm run build

      - name: Install Firebase CLI
        run: npm install -g firebase-tools

      - name: Deploy to Firebase
        run: firebase deploy --only hosting
        env:
          FIREBASE_TOKEN: ${{ secrets.FIREBASE_TOKEN }}
```

**Preview Deploy for PRs** (`.github/workflows/preview.yml`):
```yaml
name: Deploy Firebase Preview
run-name: "${{ github.event_name == 'pull_request' && format('Preview PR #{0}', github.event.pull_request.number) || format('Preview {0}', github.ref_name) }}"

on:
  pull_request:
    types:
      - opened
      - reopened
      - synchronize
  workflow_dispatch:
    inputs:
      expires:
        description: Preview channel expiration
        required: false
        default: 7d

permissions:
  contents: read
  issues: write
  pull-requests: write

concurrency:
  group: ${{ github.event_name == 'pull_request' && format('firebase-preview-pr-{0}', github.event.pull_request.number) || format('firebase-preview-{0}', github.ref_name) }}
  cancel-in-progress: true

jobs:
  build-and-preview:
    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name == github.repository }}
    runs-on: ubuntu-latest
    env:
      PREVIEW_EXPIRES: ${{ github.event_name == 'workflow_dispatch' && inputs.expires || '7d' }}
    environment:
      name: ${{ github.event_name == 'pull_request' && format('firebase-preview-pr-{0}', github.event.pull_request.number) || format('firebase-preview-{0}', github.ref_name) }}
      url: ${{ steps.deploy.outputs.preview_url }}

    steps:
      - name: Checkout selected ref
        uses: actions/checkout@v4

      - name: Compute preview metadata
        id: channel
        shell: bash
        env:
          EVENT_NAME: ${{ github.event_name }}
          HEAD_REF: ${{ github.head_ref }}
          PR_NUMBER: ${{ github.event.pull_request.number || '' }}
          REF_NAME: ${{ github.ref_name }}
        run: |
          set -euo pipefail

          if [ "$EVENT_NAME" = "pull_request" ]; then
            branch_name="$HEAD_REF"
            target_label="PR #$PR_NUMBER"
          else
            branch_name="$REF_NAME"
            target_label="branch $branch_name"
          fi

          safe_branch_name="$(printf '%s' "$branch_name" \
            | tr '[:upper:]' '[:lower:]' \
            | sed 's/[^a-z0-9]/-/g' \
            | sed 's/--*/-/g' \
            | sed 's/^-//' \
            | sed 's/-$//')"

          safe_branch_name="${safe_branch_name:-preview}"

          if [ "$EVENT_NAME" = "pull_request" ]; then
            preview_channel="$(printf 'preview-pr-%s-%s' "$PR_NUMBER" "$safe_branch_name" | cut -c1-48 | sed 's/-$//')"
          else
            preview_channel="$(printf 'preview-%s' "$safe_branch_name" | cut -c1-48 | sed 's/-$//')"
          fi

          echo "branch_name=$branch_name" >> "$GITHUB_OUTPUT"
          echo "target_label=$target_label" >> "$GITHUB_OUTPUT"
          echo "preview_channel=$preview_channel" >> "$GITHUB_OUTPUT"

          if [ -n "$PR_NUMBER" ]; then
            echo "pr_number=$PR_NUMBER" >> "$GITHUB_OUTPUT"
          fi

          echo "::notice title=Preview Target::$target_label"
          echo "::notice title=Preview Branch::$branch_name"
          echo "::notice title=Preview Channel::$preview_channel"

          {
            echo "## Firebase Preview"
            echo
            echo "- Target: \`$target_label\`"
            echo "- Branch: \`$branch_name\`"
            echo "- Preview channel: \`$preview_channel\`"
            echo "- Expires: \`$PREVIEW_EXPIRES\`"
          } >> "$GITHUB_STEP_SUMMARY"

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build Astro site
        run: npm run build

      - name: Install Firebase CLI
        run: npm install -g firebase-tools

      - name: Deploy preview channel
        id: deploy
        shell: bash
        env:
          FIREBASE_TOKEN: ${{ secrets.FIREBASE_TOKEN }}
          PREVIEW_CHANNEL: ${{ steps.channel.outputs.preview_channel }}
        run: |
          set -euo pipefail

          deploy_log="$(mktemp)"

          firebase hosting:channel:deploy "$PREVIEW_CHANNEL" --expires "$PREVIEW_EXPIRES" | tee "$deploy_log"

          preview_url="$(grep -Eo 'https://[^ ]+' "$deploy_log" | tail -n 1 || true)"

          echo "preview_url=$preview_url" >> "$GITHUB_OUTPUT"

          echo "::notice title=Preview Channel::$PREVIEW_CHANNEL"
          if [ -n "$preview_url" ]; then
            echo "::notice title=Preview URL::$preview_url"
          fi

          {
            echo
            echo "- Preview URL: ${preview_url:-Unavailable in logs}"
          } >> "$GITHUB_STEP_SUMMARY"

      - name: Create or update PR comment
        if: github.event_name == 'pull_request'
        uses: actions/github-script@v7
        env:
          PREVIEW_CHANNEL: ${{ steps.channel.outputs.preview_channel }}
          PREVIEW_URL: ${{ steps.deploy.outputs.preview_url }}
        with:
          script: |
            const marker = '<!-- firebase-preview-comment -->';
            const previewChannel = process.env.PREVIEW_CHANNEL;
            const previewUrl = process.env.PREVIEW_URL;
            const body = [
              marker,
              '## Firebase Preview',
              '',
              previewUrl
                ? `Preview URL: [Open preview](${previewUrl})`
                : 'Preview URL: unavailable in workflow logs.',
              `Preview channel: \`${previewChannel}\``,
              '',
              '_This comment updates automatically when the preview is redeployed._',
            ].join('\n');

            const { owner, repo } = context.repo;
            const issue_number = context.issue.number;
            const comments = await github.paginate(github.rest.issues.listComments, {
              owner,
              repo,
              issue_number,
              per_page: 100,
            });

            const existing = comments.find(
              (comment) =>
                comment.user?.login === 'github-actions[bot]' &&
                comment.body?.includes(marker),
            );

            if (existing) {
              await github.rest.issues.updateComment({
                owner,
                repo,
                comment_id: existing.id,
                body,
              });
              return;
            }

            await github.rest.issues.createComment({
              owner,
              repo,
              issue_number,
              body,
            });
```

### 4. Provide Deployment Instructions
Create a `DEPLOYMENT.md` file summarizing how the CI/CD pipeline works, indicating:
- Pushes to `main` deploy to production automatically.
- Pull requests generate preview channels automatically and comment the link on the PR.
- Required secrets: `FIREBASE_TOKEN` must be added in GitHub Repository Secrets.

Please confirm once you've created these files and initialized the Astro application!
