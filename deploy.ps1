$ErrorActionPreference = "Continue"

Write-Host "=== 1/4: Installing dependencies ===" -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { Write-Error "npm install failed"; exit 1 }

Write-Host "`n=== 2/4: Building SG-Navionics PWA ===" -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Error "Build failed"; exit 1 }

Write-Host "`n=== 3/4: Creating & pushing GitHub repo under zulfami-lancar ===" -ForegroundColor Cyan
gh auth switch -u zulfami-Lancar 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Account 'zulfami-lancar' not found in gh CLI. Checking active GitHub login..." -ForegroundColor Yellow
    gh auth status
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Please log in to GitHub (zulfami-lancar):" -ForegroundColor Yellow
        gh auth login
    }
}

gh repo view zulfami-lancar/sg-navionics >$null 2>&1
if ($LASTEXITCODE -ne 0) {
    gh repo create zulfami-lancar/sg-navionics --public --source=. --remote=origin --push
} else {
    git push -u origin main
}
if ($LASTEXITCODE -ne 0) {
    Write-Host "Note: If zulfami-lancar is a different GitHub account, run 'gh auth login' to add it, then re-run .\deploy.ps1" -ForegroundColor Yellow
    exit 1
}

Write-Host "`n=== 4/4: Deploying SG-Navionics PWA to Cloudflare Pages ===" -ForegroundColor Cyan
$env:CLOUDFLARE_ACCOUNT_ID = "daa5890878ad8bf9a2148249b14e8dc3"
npx wrangler pages deploy apps/web-pwa/dist --project-name sg-navionics --branch main --commit-dirty=true
if ($LASTEXITCODE -ne 0) { Write-Error "Cloudflare Pages deploy failed"; exit 1 }

Write-Host "`nDone! Your SG-Navionics PWA is live on Cloudflare Pages." -ForegroundColor Green
