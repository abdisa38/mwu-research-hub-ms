# Vercel Deployment Guide

## Prerequisites
- A Vercel account (sign up at [vercel.com](https://vercel.com))
- Git repository (GitHub, GitLab, or Bitbucket)

## Deployment Steps

### Method 1: Deploy via Vercel Dashboard (Recommended)

1. **Push your code to Git**
   ```bash
   git add .
   git commit -m "Prepare for Vercel deployment"
   git push origin main
   ```

2. **Import to Vercel**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Click "Import Project"
   - Select your Git provider and repository
   - Select the `frontend` folder as the root directory

3. **Configure Build Settings**
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

4. **Deploy**
   - Click "Deploy"
   - Wait for the build to complete (usually 1-2 minutes)
   - Your site will be live at `https://your-project-name.vercel.app`

### Method 2: Deploy via Vercel CLI

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy from frontend directory**
   ```bash
   cd frontend
   vercel
   ```

4. **Follow the prompts:**
   - Set up and deploy? **Y**
   - Which scope? Select your account
   - Link to existing project? **N** (first time)
   - Project name? Enter your desired name
   - Directory? `./` (already in frontend)
   - Override settings? **N**

5. **Deploy to production**
   ```bash
   vercel --prod
   ```

## Image Handling

All images are stored in the `public/` directory and will be automatically served by Vercel:

- `/mwu-seal.webp` - University seal (used in header and favicon)
- `/mwu-campus.webp` - Campus image (used in home page)
- `/mwu-gate.webp` - Gate image (used in about section)
- `/favicon.png` - Fallback favicon

These images are referenced with absolute paths (e.g., `/mwu-seal.webp`) and will work correctly on Vercel without any modifications.

## Configuration Files

- **vercel.json**: Configures routing (SPA support) and caching headers
- **.vercelignore**: Excludes unnecessary files from deployment
- **vite.config.ts**: Updated to work with Vercel's static hosting

## Troubleshooting

### Images not showing
- Check browser console for 404 errors
- Verify images exist in `public/` directory
- Clear browser cache and hard refresh (Ctrl+Shift+R)

### 404 on page refresh
- Vercel.json includes rewrites to handle React Router
- If issues persist, check that vercel.json is in the frontend directory

### Build fails
- Check that all dependencies are in package.json
- Verify Node version compatibility (v18+ recommended)
- Check build logs in Vercel dashboard for specific errors

## Environment Variables (if needed)

If you need to add API URLs or other environment variables:

1. Go to your project settings on Vercel
2. Navigate to "Environment Variables"
3. Add variables for all environments (Production, Preview, Development)
4. Redeploy for changes to take effect

Example:
```
VITE_API_URL=https://your-api.com
```

## Custom Domain (Optional)

1. Go to your project settings on Vercel
2. Click "Domains"
3. Add your custom domain
4. Follow DNS configuration instructions
5. Wait for DNS propagation (up to 24 hours)

## Automatic Deployments

Once connected to Git:
- **Push to main branch** → Automatic production deployment
- **Push to other branches** → Preview deployments
- **Pull requests** → Preview deployments with unique URLs

## Support

- Vercel Documentation: [vercel.com/docs](https://vercel.com/docs)
- Vite Documentation: [vitejs.dev](https://vitejs.dev)
