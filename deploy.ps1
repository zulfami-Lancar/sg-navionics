$ErrorActionPreference = "Stop"

Write-Host "=== 1/4: Installing dependencies ===" -ForegroundColor Cyan
npm install

Write-Host "`n=== 2/4: Building SG-Navionics PWA ===" -ForegroundColor Cyan
npm run build

Write-Host "`n=== 3/4: Creating & pushing GitHub repo under zulfami-lancar ===" -ForegroundColor Cyan
gh auth switch -u zulfami-lancar
$repoExists = gh repo view zulfami-lancar/sg-navionics 2>$null
if ($LASTEXITCODE -ne 0) {
    gh repo create zulfami-lancar/sg-navionics --public --source=. --remote=origin --push
} else {
    git push -u origin main
}

Write-Host "`n=== 4/4: Deploying SG-Navionics PWA to Cloudflare Pages ===" -ForegroundColor Cyan
npx wrangler pages deploy apps/web-pwa/dist --project-name sg-navionics

Write-Host "`nDone! Your SG-Navionics PWA is live on Cloudflare Pages." -ForegroundColor Green
