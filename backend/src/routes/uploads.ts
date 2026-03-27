import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import sharp from 'sharp';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { env } from '../config.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_IMAGE_MB * 1024 * 1024 }
});

export function uploadsRouter(_deps: AppDeps) {
  const router = Router();

  router.post(
    '/images',
    requireAuth,
    upload.array('images', 10),
    asyncHandler(async (req: AuthedRequest, res) => {
      const files = (req.files as Express.Multer.File[]) ?? [];
      const folder = z.string().optional().parse(req.query.folder) ?? 'general';

      const safeFolder = folder.replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 64) || 'general';
      const outDir = path.resolve(process.cwd(), env.UPLOAD_DIR, safeFolder);
      await fs.mkdir(outDir, { recursive: true });

      const uploaded: Array<{ url: string; smallUrl: string }> = [];

      for (const file of files) {
        if (!file.mimetype.startsWith('image/')) continue;

        const base = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const ext = '.jpg';

        const fullName = `${base}${ext}`;
        const smallName = `${base}-sm${ext}`;

        await sharp(file.buffer)
          .rotate()
          .resize({ width: 1600, withoutEnlargement: true })
          .jpeg({ quality: 82 })
          .toFile(path.join(outDir, fullName));

        await sharp(file.buffer)
          .rotate()
          .resize({ width: 600, withoutEnlargement: true })
          .jpeg({ quality: 75 })
          .toFile(path.join(outDir, smallName));

        uploaded.push({
          url: `/uploads/${safeFolder}/${fullName}`,
          smallUrl: `/uploads/${safeFolder}/${smallName}`
        });
      }

      res.status(201).json({ images: uploaded });
    })
  );

  return router;
}
