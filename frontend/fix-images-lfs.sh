#!/bin/bash
# Fix images in Git LFS - migrate to regular Git

echo "Removing images from Git LFS and adding them to regular Git..."

cd "$(dirname "$0")"

# Untrack images from LFS
git lfs untrack "public/*.webp"
git lfs untrack "public/favicon.png"

# Update .gitattributes to exclude these specific files from LFS
echo "" >> public/.gitattributes
echo "# Exclude deployment images from LFS" >> public/.gitattributes
echo "mwu-seal.webp -filter -diff -merge -text" >> public/.gitattributes
echo "mwu-campus.webp -filter -diff -merge -text" >> public/.gitattributes
echo "mwu-gate.webp -filter -diff -merge -text" >> public/.gitattributes

# Remove from Git cache and re-add as regular files
git rm --cached public/mwu-seal.webp
git rm --cached public/mwu-campus.webp
git rm --cached public/mwu-gate.webp
git rm --cached public/favicon.png

# Add files back as regular Git files
git add public/mwu-seal.webp
git add public/mwu-campus.webp
git add public/mwu-gate.webp
git add public/favicon.png
git add public/.gitattributes

echo "Done! Now commit and push:"
echo "git commit -m 'Fix: Move images from LFS to regular Git for Vercel'"
echo "git push"
